# DeudaJusta AI — Plataforma Agéntica Cívica de Protección del Deudor

[![CI & Security Audit](https://github.com/Sabrinakrkoc/deudajusta-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/Sabrinakrkoc/deudajusta-ai/actions)

**UTN FRBA — Centro de e-Learning · IA para Programadores · Trabajo de Fin de Ciclo (Entrega 2, Nivel 2)**

> **Aviso ético y legal:** DeudaJusta AI brinda orientación legal ciudadana gratuita y borradores orientativos basados en la normativa argentina vigente (**Ley 24.240**, **Ley 25.065**, **CCCN**, **Com. BCRA "A" 6909 / 7097 / 7748** y **Ley 25.326**). **NO sustituye patrocinio letrado matriculado.** La demostración pública opera exclusivamente con datos sintéticos y cero almacenamiento de PII.

---

## Accesos Directos (completar tras el deploy)

| Recurso | URL |
| :--- | :--- |
| **Repositorio Público (GitHub)** | `https://github.com/Sabrinakrkoc/deudajusta-ai` |
| **Aplicación en Vivo (Vercel)** | `https://deudajusta-ai.vercel.app` |
| **Documentación OpenAPI / Swagger** | `https://deudajusta-ai-backend.onrender.com/api-docs` |
| **Health Check / Métricas** | `https://deudajusta-ai-backend.onrender.com/health` · `/api/v1/metrics` |

---

## Arquitectura Resumida

- **Frontend (`frontend/`):** React 18 + TypeScript + Vite + Tailwind CSS (PWA accesible **WCAG 2.1 AA**) con **enmascaramiento PII local (Edge)**, cancelación con `AbortController` y flujo de 4 pantallas.
- **Backend (`backend/`):** Node.js + TypeScript + Express + Zod + PDFKit + Pino + Swagger OpenAPI 3.1.
- **Separación estricta:** El cálculo de prescripción (1, 2, 3 y 5 años + trampa de interrupción **Art. 2545 CCCN**) y la compilación de borradores PDF son **100% deterministas**.
- **IA intercambiable con Circuit Breaker:** `AI_PROVIDER=gemini` (default, Google AI Studio free tier), `anthropic` (Claude Haiku), `ollama` (SLM local) o `none` (modo determinista puro). Incluye **fallback automático** ante timeout o HTTP 429.
- **Persistencia:** PostgreSQL 16 + `pgvector` (esquema en [`docs/db_schema.sql`](docs/db_schema.sql), **sin Pinecone**) + Redis con TTL de 15 minutos. Si no se configuran `DATABASE_URL` o `REDIS_URL` en local, funciona automáticamente con store efímero en memoria.

Ver diagramas completos C4 y UML en [`docs/architecture.md`](docs/architecture.md) y matriz de ciberseguridad en [`docs/owasp_audit.md`](docs/owasp_audit.md).

---

## Ejecutar en Local

### 1. Backend
```bash
cd backend
cp ../.env.example .env   # Opcional: agregá GEMINI_API_KEY o dejalo vacío para modo determinista
npm install
npm test                  # Corre pruebas unitarias, OWASP y Supertest
npm run dev               # Inicia en http://localhost:3001 (Swagger en /api-docs)
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev               # Inicia en http://localhost:5173
```

### 3. (Opcional) PostgreSQL 16 + pgvector + Redis con Docker
```bash
docker compose up -d
```

---

## Despliegue en Producción (Gratis)

1. **GitHub:** creá un repositorio público `deudajusta-ai` y hacé push de la rama `main` (preservando todo el historial progresivo de commits).
2. **Backend (Render):** conectá el repo en Render usando [`render.yaml`](render.yaml) (o Web Service con `Root Directory: backend`, `Build: npm install && npm run build`, `Start: npm start`). Configurá en Environment Variables: `GEMINI_API_KEY` (opcional), `CORS_ALLOWED_ORIGINS` (tu URL de Vercel), y opcionalmente `DATABASE_URL` (Supabase) y `REDIS_URL` (Upstash).
3. **Frontend (Vercel):** importá el mismo repo en Vercel con `Root Directory: frontend`, framework `Vite`, y variable `VITE_API_BASE_URL` apuntando a tu URL de Render.

---

## Prueba de IA Local con Ollama (Sección 7 — Entrega 2)

```bash
ollama pull llama3.2:3b
ollama run llama3.2:3b "Según la Ley 25.065 Art. 47 y el Art. 2545 CCCN de Argentina, explicá en 3 líneas qué pasa con una deuda de tarjeta de 4 años si el deudor hace un pago parcial de $1.000."
```

También podés conectar el backend directamente a Ollama poniendo en `backend/.env`:
```env
AI_PROVIDER=ollama
OLLAMA_MODEL=llama3.2:3b
OLLAMA_BASE_URL=http://localhost:11434
```
