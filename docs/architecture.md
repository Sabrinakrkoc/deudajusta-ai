# Arquitectura Técnica Definitiva y Modelado UML — DeudaJusta AI

## 1. Diagrama de Arquitectura Completa (Producción)

```mermaid
flowchart LR
  subgraph Client["Frontend Cívico (Vercel / React PWA · WCAG 2.1 AA)"]
    UI["4 Pantallas: Triage → Intake → Semáforo → Docs"]
    EDGE["Edge PII Masker (Navegador)"]
    UI --> EDGE
  end

  subgraph Gateway["Backend API (Render / Node.js + Express + TS)"]
    SEC["Helmet · CORS estricto · Zod · Rate Limiter"]
    SWAG["OpenAPI 3.1 /api-docs"]
    GRAPH["Orquestador 5 Agentes (State Graph)"]
    RULES["Motor Determinista: Prescripción + Art. 8 bis"]
    PDF["Generador PDFKit (en RAM, sin disco)"]
    LOG["Pino JSON Logger (campos redactados)"]
    SEC --> GRAPH
    GRAPH --> RULES
    GRAPH --> PDF
    SEC --> LOG
  end

  subgraph Data["Persistencia Soberana / Demo Sintética"]
    PG[("PostgreSQL 16 + pgvector (HNSW)")]
    RD[("Redis TTL 15 min + Rate Limit")]
    CORPUS["Corpus Normativo Cerrado (SHA-256)"]
  end

  subgraph AI["Proveedores de IA Intercambiables + Fallback"]
    GEM["Gemini Flash (default, free tier)"]
    ANT["Claude 3.5 Haiku (opcional)"]
    OLL["Ollama SLM Local (Llama 3.2 / Phi-3)"]
    FB["Fallback Determinista Local"]
  end

  EDGE -- "HTTPS TLS 1.3 (JSON sin PII)" --> SEC
  SEC --> RD
  GRAPH --> CORPUS
  GRAPH --> PG
  GRAPH -. "Timeout 2500ms + Circuit Breaker" .-> GEM
  GRAPH -. "AI_PROVIDER=anthropic" .-> ANT
  GRAPH -. "AI_PROVIDER=ollama" .-> OLL
  GEM -. "Error / 429 / Timeout" .-> FB
```

## 2. Diagrama de Secuencia UML (Traza completa + Excepciones)

```mermaid
sequenceDiagram
  autonumber
  actor U as Usuario
  participant FE as React PWA (Edge)
  participant API as Express Gateway
  participant RD as Redis (TTL 15m)
  participant G as State Graph (5 Agentes)
  participant RAG as Corpus SHA-256 / pgvector
  participant LLM as Gemini / Claude / Ollama
  participant DB as PostgreSQL 16

  U->>FE: Completa formulario + mensaje de cobrador
  FE->>FE: maskPiiInBrowser() oculta DNI/CUIT/CBU/teléfono
  FE->>API: POST /api/v1/diagnosis/evaluate (JSON sanitizado)
  API->>RD: Verificar Rate Limit por IP (OWASP API4)
  alt Límite excedido
    RD-->>API: count > 10/hora
    API-->>FE: HTTP 429 TOO_MANY_REQUESTS
  else Permitido
    API->>G: Validar Zod + Agente 1 (PII + Prompt Guard LLM01)
    G->>G: Agente 2: evaluatePrescription() + detectHarassmentSignals()
    G->>RAG: Recuperar chunks vigentes verificando hash SHA-256
    RAG-->>G: Chunks legales íntegros
    alt Texto libre seguro y API key disponible
      G->>LLM: Prompt con <normative_context> + <user_input> (timeout 2500ms)
      alt Respuesta válida (Zod LLM05)
        LLM-->>G: JSON estructurado + usage tokens
      else Timeout / HTTP 429 / Budget Breaker
        LLM--xG: Error controlado
        G->>G: Fallback Determinista Local (sin interrupción)
      end
    else Prompt Injection detectado
      G->>G: Bloquea envío a LLM (status=BLOCKED)
    end
    G->>G: Agente 3 (Guardrail Art. 2545) + Agente 4 (PDF) + Agente 5 (CP)
    G-->>API: DiagnosisResponse + metrics (ms, tokens, mode)
    API->>DB: Persistir metadata anónima (expires_at = NOW() + 15 min)
    API-->>FE: HTTP 200 OK
    FE-->>U: Semáforo Verde/Amarillo/Rojo + fuentes + descarga PDF
  end
```
