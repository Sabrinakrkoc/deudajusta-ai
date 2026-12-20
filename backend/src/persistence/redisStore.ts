import { createClient, type RedisClientType } from 'redis';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

interface MemoryEntry {
  value: string;
  expiresAtMs: number;
}

/**
 * Ephemeral Redis store with automatic 15-min TTL purge (Law 25.326)
 * and rate-limiting counters (OWASP API4). Falls back seamlessly to an
 * in-memory TTL map when REDIS_URL is not configured.
 */
class EphemeralStoreService {
  private client: RedisClientType | null = null;
  private connected = false;
  private memory = new Map<string, MemoryEntry>();
  private cleanupTimer: NodeJS.Timeout | null = null;

  async init(): Promise<void> {
    // Periodic purge of expired in-memory entries (every 60s)
    this.cleanupTimer = setInterval(() => this.purgeMemoryExpired(), 60_000);
    this.cleanupTimer.unref();

    if (!env.REDIS_URL) {
      logger.info('REDIS_URL not set — using ephemeral in-memory TTL store (15 min purge)');
      return;
    }

    try {
      this.client = createClient({
        url: env.REDIS_URL,
        socket: { connectTimeout: 3_000, reconnectStrategy: false }
      });
      this.client.on('error', (err) => {
        logger.warn({ err: err.message }, 'Redis client error');
      });
      await this.client.connect();
      this.connected = true;
      logger.info('Redis TTL store connected');
    } catch (err) {
      logger.warn({ err: (err as Error).message }, 'Redis unavailable — falling back to in-memory TTL store');
      this.connected = false;
      this.client = null;
    }
  }

  isRedisConnected(): boolean {
    return this.connected && this.client !== null;
  }

  private purgeMemoryExpired(): void {
    const now = Date.now();
    for (const [key, entry] of this.memory.entries()) {
      if (entry.expiresAtMs <= now) {
        this.memory.delete(key);
      }
    }
  }

  async setWithTtl(key: string, value: string, ttlSeconds = env.SESSION_TTL_SECONDS): Promise<void> {
    if (this.connected && this.client) {
      try {
        await this.client.set(key, value, { EX: ttlSeconds });
        return;
      } catch {
        // Fallback silently to memory
      }
    }
    this.memory.set(key, {
      value,
      expiresAtMs: Date.now() + ttlSeconds * 1000
    });
  }

  async get(key: string): Promise<string | null> {
    if (this.connected && this.client) {
      try {
        return await this.client.get(key);
      } catch {
        // Fallback silently to memory
      }
    }
    const entry = this.memory.get(key);
    if (!entry) return null;
    if (entry.expiresAtMs <= Date.now()) {
      this.memory.delete(key);
      return null;
    }
    return entry.value;
  }

  async incrWithWindow(key: string, windowMs: number): Promise<number> {
    const ttlSeconds = Math.max(1, Math.ceil(windowMs / 1000));
    if (this.connected && this.client) {
      try {
        const count = await this.client.incr(key);
        if (count === 1) {
          await this.client.expire(key, ttlSeconds);
        }
        return count;
      } catch {
        // Fallback to memory
      }
    }
    const now = Date.now();
    const existing = this.memory.get(key);
    if (!existing || existing.expiresAtMs <= now) {
      this.memory.set(key, { value: '1', expiresAtMs: now + windowMs });
      return 1;
    }
    const next = Number(existing.value) + 1;
    existing.value = String(next);
    this.memory.set(key, existing);
    return next;
  }

  async addDailyCostUsd(amountUsd: number): Promise<number> {
    const dayKey = `budget:${new Date().toISOString().slice(0, 10)}`;
    const current = Number((await this.get(dayKey)) ?? '0');
    const updated = Number((current + amountUsd).toFixed(6));
    await this.setWithTtl(dayKey, String(updated), 86_400);
    return updated;
  }

  async getDailyCostUsd(): Promise<number> {
    const dayKey = `budget:${new Date().toISOString().slice(0, 10)}`;
    return Number((await this.get(dayKey)) ?? '0');
  }

  async close(): Promise<void> {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }
    if (this.client && this.connected) {
      await this.client.quit();
      this.client = null;
      this.connected = false;
    }
  }
}

export const ephemeralStore = new EphemeralStoreService();
