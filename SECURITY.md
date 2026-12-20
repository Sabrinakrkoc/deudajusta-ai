# Security, Privacy & AI Ethics Policy — DeudaJusta AI

DeudaJusta AI is designed as a **civic legal-orientation prototype** built strictly under international security, privacy, and responsible-AI principles, plus Argentine law (**Ley 25.326**, **Ley 24.240**, **Ley 25.065**, **CCCN**, **BCRA Com. "A" 6909 / 7097 / 7748**).

## 1. Non-Negotiable Safety & Ethics Commitments
- **Not legal representation:** Every screen and generated PDF explicitly states that DeudaJusta AI provides free civic legal *orientation* and draft templates — it does **not** constitute legal representation or replace a licensed attorney.
- **Human-in-the-loop:** The system never sends legal notices, files claims, contacts creditors, or commits the user to any payment plan. Users review, verify, and decide every step.
- **Protection of hypervulnerable consumers (Art. 1094 CCCN):** WCAG 2.1 AA accessibility, plain Spanish, zero dark patterns, no private credit bureau integrations (Veraz/Nosis forbidden).
- **Synthetic data policy for public demo:** The live academic deployment operates strictly with synthetic/anonymized data. Zero real personal records are persisted.

## 2. Alignment with International Standards
| Standard | Key Controls Implemented |
| :--- | :--- |
| **OWASP LLM01 (Prompt Injection)** | XML input delimiters (`<user_input>`), Zod schema checks, injection pattern guardrail, deterministic fallback. |
| **OWASP LLM02 (Sensitive Info Disclosure)** | Edge (browser) + backend PII masking (DNI, CUIT, CBU, email, phone, names) before any LLM call; redacted Pino logs. |
| **OWASP LLM05 (Improper Output Handling)** | Strict JSON parsing + Zod validation of AI responses; React safe text rendering (no `dangerouslySetInnerHTML`). |
| **OWASP LLM06 (Excessive Agency)** | Read-only legal audit + draft PDF generation only; no autonomous side effects. |
| **OWASP LLM09 (Misinformation)** | Closed normative corpus with SHA-256 verification, deterministic date math in TypeScript, mandatory legal citations. |
| **OWASP API3 (Secret Management)** | `.env` ignored, `.env.example` sanitized, `.gitleaks.toml` + CI Gitleaks scanning. |
| **OWASP API4 (Unrestricted Resource Consumption)** | Rate limiting per IP (10 req/hour default), max token cap per session, timeout + circuit breaker + daily budget guard. |
| **OWASP API8 (Security Misconfiguration)** | Helmet headers, strict CORS allowlist, HTTPS in prod, generic client error responses (no stack traces). |
| **GDPR / Ley 25.326 (Privacy by Design)** | Data minimization, no accounts required, ephemeral 15-minute TTL storage & automatic purge. |
| **NIST AI RMF / EU AI Act / UNESCO Ethics** | Transparency badges (AI vs. deterministic fallback), traceable sources, human oversight, non-discrimination. |

## 3. Responsible Disclosure
If you identify a security vulnerability or a legal-rule discrepancy, please open a private security advisory on GitHub or report it without attaching any real personal data.
