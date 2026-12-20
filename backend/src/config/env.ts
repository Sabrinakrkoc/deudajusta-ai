import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const EnvSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  CORS_ALLOWED_ORIGINS: z
    .string()
    .default('http://localhost:5173,http://127.0.0.1:5173'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

  AI_PROVIDER: z.enum(['gemini', 'anthropic', 'ollama', 'none']).default('gemini'),
  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().default('gemini-3.5-flash-lite'),
  GEMINI_EMBEDDING_MODEL: z.string().default('text-embedding-004'),

  ANTHROPIC_API_KEY: z.string().optional().default(''),
  ANTHROPIC_MODEL: z.string().default('claude-3-5-haiku-20241022'),

  OLLAMA_BASE_URL: z.string().url().default('http://localhost:11434'),
  OLLAMA_MODEL: z.string().default('llama3.2:3b'),

  AI_TIMEOUT_MS: z.coerce.number().int().min(500).max(15000).default(6000),
  AI_MAX_RETRIES: z.coerce.number().int().min(0).max(3).default(1),
  AI_MAX_SESSION_TOKENS: z.coerce.number().int().min(500).max(8000).default(3500),
  AI_DAILY_BUDGET_USD: z.coerce.number().min(0.1).max(500).default(15),

  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1000).default(3_600_000),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().min(1).max(500).default(10),

  DATABASE_URL: z.string().optional().default(''),
  REDIS_URL: z.string().optional().default(''),
  SESSION_TTL_SECONDS: z.coerce.number().int().min(60).max(3600).default(900)
});

export type AppEnv = z.infer<typeof EnvSchema>;

export const env: AppEnv = EnvSchema.parse(process.env);

export const allowedOrigins: string[] = env.CORS_ALLOWED_ORIGINS.split(',')
  .map((o) => o.trim())
  .filter(Boolean);
