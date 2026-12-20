import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { ephemeralStore } from '../persistence/redisStore.js';

/**
 * Per-IP rate limiter backed by Redis (or ephemeral in-memory TTL store).
 * Protects against DDoS and LLM quota exhaustion (OWASP API4).
 */
export async function rateLimiter(req: Request, res: Response, next: NextFunction): Promise<void> {
  // Skip rate limit in unit/integration tests unless explicitly testing headers
  if (env.NODE_ENV === 'test' && req.headers['x-enforce-rate-limit'] !== 'true') {
    next();
    return;
  }

  const forwarded = req.headers['x-forwarded-for'];
  const ip = typeof forwarded === 'string'
    ? forwarded.split(',')[0].trim()
    : req.socket.remoteAddress ?? 'unknown';

  const key = `ratelimit:${ip}`;
  const count = await ephemeralStore.incrWithWindow(key, env.RATE_LIMIT_WINDOW_MS);
  const remaining = Math.max(0, env.RATE_LIMIT_MAX_REQUESTS - count);

  res.setHeader('X-RateLimit-Limit', String(env.RATE_LIMIT_MAX_REQUESTS));
  res.setHeader('X-RateLimit-Remaining', String(remaining));

  if (count > env.RATE_LIMIT_MAX_REQUESTS) {
    logger.warn({ count, ipHash: ip.slice(0, 6) + '***' }, 'Rate limit exceeded (OWASP API4)');
    res.status(429).json({
      error: 'TOO_MANY_REQUESTS',
      message:
        'Se alcanzó el límite temporal de evaluaciones. Esperá unos minutos e intentá nuevamente.'
    });
    return;
  }

  next();
}

/** Request telemetry logger (zero PII — logs method, path, status and latency ms). */
export function requestTelemetry(req: Request, res: Response, next: NextFunction): void {
  const startedAt = Date.now();
  res.on('finish', () => {
    logger.info({
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      latencyMs: Date.now() - startedAt
    }, 'HTTP request completed');
  });
  next();
}

/** Generic error handler — never leaks stack traces or raw internals (OWASP API8). */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  logger.error({ err: (err as Error)?.message ?? 'Unknown error' }, 'Unhandled API error');
  res.status(500).json({
    error: 'INTERNAL_SERVER_ERROR',
    message: 'Ocurrió un error interno al procesar la solicitud. Por favor, reintentá en unos instantes.'
  });
}
