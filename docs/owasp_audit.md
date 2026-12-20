# Auditoría de Ciberseguridad OWASP & Ética — DeudaJusta AI

| Riesgo Identificado | Tipo / Estándar | Medida Implementada en Código | Archivo(s) |
| :--- | :--- | :--- | :--- |
| **Inyección de Prompt (Prompt Injection)** | OWASP LLM01 / LLM07 | Delimitadores XML `<user_input>` escapados, patrones de bloqueo en inglés y español, rechazo de ruptura de tags y fallback determinista. | `backend/src/security/promptGuard.ts` |
| **Exposición de Secretos y API Keys** | OWASP API3 | Variables en `.env` ignoradas por `.gitignore`, `.env.example` sanitizado, `.gitleaks.toml` y job `secret-scan` en GitHub Actions. | `.gitignore`, `.gitleaks.toml`, `.github/workflows/ci.yml` |
| **Fuga de Privacidad de Datos (PII)** | OWASP LLM02 / GDPR / Ley 25.326 | Enmascaramiento doble (Edge en navegador + Backend), logs Pino redactados, purga TTL de 15 minutos y generación PDF solo en RAM. | `frontend/src/security/piiMasker.ts`, `backend/src/security/piiMasker.ts`, `backend/src/config/logger.ts` |
| **Denegación de Servicio / Agotamiento de Cuota** | OWASP API4 | Rate limiting por IP con Redis/TTL (10 req/h), tope de tokens por sesión, timeout estricto de 2500 ms y circuit breaker de presupuesto diario USD. | `backend/src/api/middleware.ts`, `backend/src/ai/llmAdapter.ts` |
| **Manejo Inseguro de Salida de IA** | OWASP LLM05 | Extracción JSON estricta + validación Zod (`LlmAuditOutputSchema`); renderizado seguro en React sin `dangerouslySetInnerHTML`. | `backend/src/security/schemas.ts`, `backend/src/ai/llmAdapter.ts` |
| **Alucinación / Manipulación del Corpus Legal** | OWASP LLM09 | Corpus cerrado de normativa argentina con verificación obligatoria de hash criptográfico SHA-256 antes de entrar al contexto del LLM. | `backend/src/domain/normativeCorpus.ts`, `backend/src/ai/ragRetriever.ts` |
| **Configuración Insegura de API** | OWASP API8 | Cabeceras `helmet`, `x-powered-by` deshabilitado, allowlist CORS estricta, límite JSON 100 KB y error handler genérico sin stack traces. | `backend/src/server.ts`, `backend/src/api/middleware.ts` |
