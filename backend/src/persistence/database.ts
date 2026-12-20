import pg from 'pg';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { NORMATIVE_CORPUS } from '../domain/normativeCorpus.js';

const { Pool } = pg;

export interface CaseAuditRecord {
  idCaso: string;
  tipoAcreedor: string;
  fechaMoraDeclarada: string;
  fechaUltimoPago: string | null;
  montoReclamadoArs: number;
  tieneDemandaJudicial: boolean;
  estadoPrescripcion: string;
  interrupcionDetectada: boolean;
  infraccionArt8bis: boolean;
  codigoPostalArea: string | null;
  modoInferencia: string;
  latenciaMs: number;
  tokensConsumidos: number;
}

class DatabaseService {
  private pool: pg.Pool | null = null;
  private connected = false;
  private inMemoryCount = 0;

  async init(): Promise<void> {
    if (!env.DATABASE_URL) {
      logger.info('DATABASE_URL not set — running in ephemeral in-memory audit mode (zero disk PII)');
      return;
    }

    try {
      this.pool = new Pool({
        connectionString: env.DATABASE_URL,
        max: 5,
        idleTimeoutMillis: 30_000,
        connectionTimeoutMillis: 4_000,
        ssl: env.DATABASE_URL.includes('localhost') || env.DATABASE_URL.includes('127.0.0.1')
          ? undefined
          : { rejectUnauthorized: false }
      });
      await this.pool.query('SELECT 1');
      this.connected = true;
      logger.info('PostgreSQL connection established');
      await this.seedNormativeCorpusIfReady();
    } catch (err) {
      logger.warn({ err: (err as Error).message }, 'PostgreSQL unavailable — falling back to ephemeral in-memory mode');
      this.connected = false;
      this.pool = null;
    }
  }

  isConnected(): boolean {
    return this.connected && this.pool !== null;
  }

  getPool(): pg.Pool | null {
    return this.connected ? this.pool : null;
  }

  private async seedNormativeCorpusIfReady(): Promise<void> {
    if (!this.pool) return;
    try {
      for (const chunk of NORMATIVE_CORPUS) {
        await this.pool.query(
          `INSERT INTO normativa_vector
            (chunk_code, cuerpo_legal, articulo, titulo, contenido_texto, fuente_oficial_url, hash_sha256, vigente)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (chunk_code) DO UPDATE SET
             contenido_texto = EXCLUDED.contenido_texto,
             hash_sha256 = EXCLUDED.hash_sha256,
             vigente = EXCLUDED.vigente`,
          [
            chunk.chunkCode,
            chunk.cuerpoLegal,
            chunk.articulo,
            chunk.titulo,
            chunk.contenidoTexto,
            chunk.fuenteOficialUrl,
            chunk.hashSha256,
            chunk.vigente
          ]
        );
      }
      logger.info({ count: NORMATIVE_CORPUS.length }, 'Normative corpus SHA-256 synced to PostgreSQL');
    } catch (err) {
      logger.warn({ err: (err as Error).message }, 'Skipping corpus seed (run docs/db_schema.sql first)');
    }
  }

  async saveAnonymizedCase(record: CaseAuditRecord): Promise<void> {
    this.inMemoryCount += 1;
    if (!this.pool || !this.connected) return;

    try {
      await this.pool.query(
        `INSERT INTO caso_deuda
          (id_caso, tipo_acreedor, fecha_mora_declarada, fecha_ultimo_pago, monto_reclamado_ars,
           tiene_demanda_judicial, estado_prescripcion, interrupcion_detectada, infraccion_art8bis,
           codigo_postal_area, modo_inferencia, latencia_ms, tokens_consumidos, expires_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13, NOW() + make_interval(secs => $14))`,
        [
          record.idCaso,
          record.tipoAcreedor,
          record.fechaMoraDeclarada,
          record.fechaUltimoPago,
          record.montoReclamadoArs,
          record.tieneDemandaJudicial,
          record.estadoPrescripcion,
          record.interrupcionDetectada,
          record.infraccionArt8bis,
          record.codigoPostalArea,
          record.modoInferencia,
          record.latenciaMs,
          record.tokensConsumidos,
          env.SESSION_TTL_SECONDS
        ]
      );
    } catch (err) {
      logger.warn({ err: (err as Error).message }, 'Failed to persist anonymized case audit');
    }
  }

  async purgeExpired(): Promise<number> {
    if (!this.pool || !this.connected) return 0;
    try {
      const res = await this.pool.query<{ purged: number }>('SELECT purge_expired_cases() AS purged');
      return Number(res.rows[0]?.purged ?? 0);
    } catch {
      return 0;
    }
  }

  getLocalCaseCount(): number {
    return this.inMemoryCount;
  }

  async close(): Promise<void> {
    if (this.pool) {
      await this.pool.end();
      this.pool = null;
      this.connected = false;
    }
  }
}

export const dbService = new DatabaseService();
