import { NORMATIVE_CORPUS, type NormativeChunk, verifyChunkIntegrity } from '../domain/normativeCorpus.js';
import type { CreditorCategory } from '../domain/prescriptionEngine.js';

export interface RetrievedChunk {
  chunkCode: string;
  cuerpoLegal: string;
  articulo: string;
  titulo: string;
  contenidoTexto: string;
  fuenteOficialUrl: string;
  hashSha256: string;
  score: number;
  integrityVerified: boolean;
}

const CATEGORY_HINTS: Record<CreditorCategory, string[]> = {
  TARJETA_CREDITO_BANCARIA: ['LEY_25065_ART_47', 'CCCN_ART_2545'],
  PRESTAMO_PERSONAL: ['CCCN_ART_2560', 'CCCN_ART_2545'],
  FINTECH_MICROCREDITO: ['CCCN_ART_2560', 'BCRA_COM_A_7097', 'LEY_24240_ART_36'],
  SERVICIO_PUBLICO: ['CCCN_ART_2562', 'LEY_24240_ART_8BIS'],
  EXPENSAS: ['CCCN_ART_2562', 'CCCN_ART_2545'],
  PAGARE_CONSUMO: ['LEY_24240_ART_36', 'CCCN_ART_2560'],
  DESCONOCIDO: ['CCCN_ART_2560', 'LEY_24240_ART_8BIS']
};

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Closed-corpus RAG retriever with mandatory SHA-256 verification (Indirect Prompt Injection defense).
 * Tampered chunks are rejected before reaching any LLM context.
 */
export function retrieveNormativeChunks(params: {
  queryText: string;
  creditorCategory: CreditorCategory;
  hasHarassment: boolean;
  hasUnauthorizedDebit: boolean;
  isHypervulnerable: boolean;
  topK?: number;
}): RetrievedChunk[] {
  const topK = params.topK ?? 4;
  const normQuery = normalize(params.queryText);
  const queryTokens = normQuery.split(/[^a-z0-9]+/).filter((t) => t.length >= 3);
  const hintedCodes = new Set(CATEGORY_HINTS[params.creditorCategory] ?? []);

  const scored: RetrievedChunk[] = [];

  for (const chunk of NORMATIVE_CORPUS as readonly NormativeChunk[]) {
    if (!chunk.vigente) continue;
    const integrityOk = verifyChunkIntegrity(chunk);
    if (!integrityOk) continue; // Reject tampered chunk outright

    let score = 0;

    if (hintedCodes.has(chunk.chunkCode)) score += 3.0;
    if (params.hasHarassment && (chunk.chunkCode === 'LEY_24240_ART_8BIS' || chunk.chunkCode === 'BCRA_COM_A_7097')) {
      score += 3.0;
    }
    if (params.hasUnauthorizedDebit && chunk.chunkCode === 'BCRA_COM_A_6909') {
      score += 4.0;
    }
    if (params.isHypervulnerable && chunk.chunkCode === 'CCCN_ART_1094') {
      score += 3.0;
    }

    const haystack = normalize(`${chunk.titulo} ${chunk.contenidoTexto} ${chunk.keywords.join(' ')}`);
    for (const token of queryTokens) {
      if (haystack.includes(token)) {
        score += 0.6;
      }
    }

    // Avoid cross-contaminating incompatible prescription regimes (e.g. 2-year services chunk on a credit card)
    const isIncompatiblePrescription =
      (params.creditorCategory === 'TARJETA_CREDITO_BANCARIA' &&
        (chunk.chunkCode === 'CCCN_ART_2560' || chunk.chunkCode === 'CCCN_ART_2562')) ||
      ((params.creditorCategory === 'PRESTAMO_PERSONAL' || params.creditorCategory === 'FINTECH_MICROCREDITO') &&
        (chunk.chunkCode === 'LEY_25065_ART_47' || chunk.chunkCode === 'CCCN_ART_2562')) ||
      ((params.creditorCategory === 'SERVICIO_PUBLICO' || params.creditorCategory === 'EXPENSAS') &&
        chunk.chunkCode === 'LEY_25065_ART_47');

    if (isIncompatiblePrescription) continue;

    if (score > 0) {
      scored.push({
        chunkCode: chunk.chunkCode,
        cuerpoLegal: chunk.cuerpoLegal,
        articulo: chunk.articulo,
        titulo: chunk.titulo,
        contenidoTexto: chunk.contenidoTexto,
        fuenteOficialUrl: chunk.fuenteOficialUrl,
        hashSha256: chunk.hashSha256,
        score: Number(score.toFixed(2)),
        integrityVerified: true
      });
    }
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, topK);
}
