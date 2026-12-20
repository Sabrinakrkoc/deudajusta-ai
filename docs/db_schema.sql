-- ============================================================================
-- DeudaJusta AI — PostgreSQL 16 + pgvector Schema (Sovereign ACID + RAG)
-- Aligned with Entrega 1 (N2) & Law 25.326 (Argentina)
-- Note: Zero PII stored. Only anonymized case metadata and verified laws.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "vector";

-- 1. Anonymized debt diagnostic cases (zero names, DNI, CUIT, phones or CBU)
CREATE TABLE IF NOT EXISTS caso_deuda (
    id_caso UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tipo_acreedor VARCHAR(40) NOT NULL CHECK (tipo_acreedor IN (
        'TARJETA_CREDITO_BANCARIA',
        'PRESTAMO_PERSONAL',
        'FINTECH_MICROCREDITO',
        'SERVICIO_PUBLICO',
        'EXPENSAS',
        'PAGARE_CONSUMO',
        'DESCONOCIDO'
    )),
    fecha_mora_declarada DATE NOT NULL,
    fecha_ultimo_pago DATE NULL,
    monto_reclamado_ars NUMERIC(14, 2) NOT NULL DEFAULT 0,
    tiene_demanda_judicial BOOLEAN NOT NULL DEFAULT FALSE,
    estado_prescripcion VARCHAR(40) NOT NULL CHECK (estado_prescripcion IN (
        'JUICIO_EN_TRAMITE',
        'INTERRUPCION_DETECTADA',
        'PRESUNCION_PRESCRIPTO_TOTAL',
        'EJECUTIVA_VENCIDA_ORDINARIA_VIGENTE',
        'DEUDA_VIGENTE',
        'REVISION_MANUAL'
    )),
    interrupcion_detectada BOOLEAN NOT NULL DEFAULT FALSE,
    infraccion_art8bis BOOLEAN NOT NULL DEFAULT FALSE,
    codigo_postal_area VARCHAR(10) NULL,
    modo_inferencia VARCHAR(25) NOT NULL DEFAULT 'DETERMINISTIC_ONLY',
    latencia_ms INTEGER NOT NULL DEFAULT 0,
    tokens_consumidos INTEGER NOT NULL DEFAULT 0,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (NOW() + INTERVAL '15 minutes'),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_caso_deuda_created_at ON caso_deuda (created_at);
CREATE INDEX IF NOT EXISTS idx_caso_deuda_expires_at ON caso_deuda (expires_at);

-- 2. Verified Argentine legal corpus with SHA-256 integrity hash + HNSW index
-- Dimension 768 matches Gemini text-embedding-004 (adjustable to 1536 for OpenAI)
CREATE TABLE IF NOT EXISTS normativa_vector (
    id_chunk UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chunk_code VARCHAR(60) UNIQUE NOT NULL,
    cuerpo_legal VARCHAR(80) NOT NULL,
    articulo VARCHAR(100) NOT NULL,
    titulo VARCHAR(160) NOT NULL,
    contenido_texto TEXT NOT NULL,
    fuente_oficial_url TEXT NOT NULL,
    hash_sha256 CHAR(64) NOT NULL,
    vigente BOOLEAN NOT NULL DEFAULT TRUE,
    embedding vector(768) NULL,
    fecha_actualizacion DATE NOT NULL DEFAULT CURRENT_DATE
);

CREATE INDEX IF NOT EXISTS idx_normativa_vector_hnsw
    ON normativa_vector USING hnsw (embedding vector_cosine_ops);

-- 3. Harassment / Art. 8 bis infraction evidence records (anonymized signals only)
CREATE TABLE IF NOT EXISTS registro_acoso_infraccion (
    id_infraccion UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_caso UUID NOT NULL REFERENCES caso_deuda(id_caso) ON DELETE CASCADE,
    canal_contacto VARCHAR(30) NOT NULL CHECK (canal_contacto IN (
        'WHATSAPP',
        'PHONE_WORKPLACE',
        'THIRD_PARTY',
        'SMS_EMAIL',
        'BANK_DEBIT',
        'FAKE_NOTICE'
    )),
    tipo_violacion VARCHAR(50) NOT NULL,
    evidencia_hash CHAR(64) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_infraccion_caso ON registro_acoso_infraccion (id_caso);

-- 4. Synthetic demo cases (100% fictitious data for public testing & grading)
CREATE TABLE IF NOT EXISTS casos_demo_sinteticos (
    id_demo VARCHAR(50) PRIMARY KEY,
    titulo VARCHAR(140) NOT NULL,
    etiqueta_resultado VARCHAR(40) NOT NULL,
    provincia_ciudad VARCHAR(80) NOT NULL,
    codigo_postal VARCHAR(10) NOT NULL,
    descripcion_corta TEXT NOT NULL,
    payload_json JSONB NOT NULL,
    es_dato_sintetico BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- 5. Automated purge function (Law 25.326 — 15-minute retention policy)
CREATE OR REPLACE FUNCTION purge_expired_cases()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM caso_deuda WHERE expires_at < NOW();
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- 6. Defense-in-depth: enable Row Level Security (blocks public Supabase anon/PostgREST access;
--    our backend connects directly as the database owner role)
ALTER TABLE caso_deuda ENABLE ROW LEVEL SECURITY;
ALTER TABLE normativa_vector ENABLE ROW LEVEL SECURITY;
ALTER TABLE registro_acoso_infraccion ENABLE ROW LEVEL SECURITY;
ALTER TABLE casos_demo_sinteticos ENABLE ROW LEVEL SECURITY;
