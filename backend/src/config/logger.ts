import pino from 'pino';
import { env } from './env.js';

/**
 * Structured JSON logger with automatic redaction of sensitive fields (OWASP LLM02 / Law 25.326).
 * Zero raw PII, API keys or authorization headers should ever appear in logs.
 */
export const logger = pino({
  level: env.NODE_ENV === 'test' ? 'silent' : env.LOG_LEVEL,
  base: {
    service: 'deudajusta-ai-backend',
    env: env.NODE_ENV
  },
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      '*.apiKey',
      '*.dni',
      '*.cuit',
      '*.cbu',
      '*.fullName',
      '*.email',
      '*.phone',
      '*.address',
      'GEMINI_API_KEY',
      'ANTHROPIC_API_KEY'
    ],
    censor: '[REDACTED]'
  },
  timestamp: pino.stdTimeFunctions.isoTime
});
