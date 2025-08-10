import type { Redis } from '@upstash/redis';

interface RateLimiterConfig {
  windowMs: number;      // e.g. 10 * 60 * 1000
  max: number;           // e.g. 5
  cooldownMs: number;    // e.g. 30 * 1000
  prefix?: string;       // key prefix
}

interface CheckResult {
  allowed: boolean;
  retryAfterSeconds?: number; // seconds remaining until next allowed request
}

// In-memory fallback record
interface MemoryRecord { count: number; windowStart: number; lastSent: number; }

export class MagicLinkRateLimiter {
  private redis: Redis | null = null;
  private memoryMap = new Map<string, MemoryRecord>();
  private ready = false;

  constructor(private config: RateLimiterConfig) {
    this.initRedis();
  }

  private async initRedis() {
    try {
      const url = process.env.REDIS_URL;
      const token = process.env.REDIS_TOKEN;
      if (url && token) {
        // dynamic import to avoid bundle if unused
        const { Redis } = await import('@upstash/redis');
        this.redis = new Redis({ url, token });
      }
    } catch (e) {
      this.redis = null; // fallback to memory
    } finally {
      this.ready = true;
    }
  }

  private keys(ip: string, email: string) {
    const id = `${ip}:${email.toLowerCase()}`;
    const base = `${this.config.prefix || 'magiclink'}:${id}`;
    return {
      countKey: `${base}:count`,
      lastKey: `${base}:last`,
    };
  }

  // Public method: checks limits and consumes (increments) if allowed.
  async checkAndConsume(ip: string, email: string): Promise<CheckResult> {
    // Wait for redis init (one-time). If not ready yet, spin once.
    if (!this.ready && this.redis === null) {
      // best-effort init; not awaited by caller
      await this.initRedis();
    }
    return this.redis ? this.redisCheck(ip, email) : this.memoryCheck(ip, email);
  }

  private async redisCheck(ip: string, email: string): Promise<CheckResult> {
    if (!this.redis) return { allowed: true }; // should not happen
    const { countKey, lastKey } = this.keys(ip, email);
    const now = Date.now();

    try {
      const [lastSentRaw, countRaw, ttlMsRaw] = await Promise.all([
        this.redis.get<number>(lastKey),
        this.redis.get<number>(countKey),
        this.redis.pttl(countKey),
      ]);

      const lastSent = typeof lastSentRaw === 'number' ? lastSentRaw : (lastSentRaw ? parseInt(String(lastSentRaw), 10) : 0);
      if (lastSent && now - lastSent < this.config.cooldownMs) {
        const retryIn = Math.ceil((this.config.cooldownMs - (now - lastSent)) / 1000);
        return { allowed: false, retryAfterSeconds: retryIn };
      }

      const count = typeof countRaw === 'number' ? countRaw : (countRaw ? parseInt(String(countRaw), 10) : 0);
      if (count >= this.config.max) {
        // ttlMsRaw could be -1 (no expiry) or -2 (no key); handle fallback
        let ttlMs = typeof ttlMsRaw === 'number' ? ttlMsRaw : 0;
        if (ttlMs <= 0) ttlMs = this.config.windowMs; // conservative fallback
        const retryIn = Math.ceil(ttlMs / 1000);
        return { allowed: false, retryAfterSeconds: retryIn };
      }

      // Allowed: increment count & set timestamps
      const newCount = await this.redis.incr(countKey);
      if (newCount === 1) {
        await this.redis.pexpire(countKey, this.config.windowMs);
      }
      await this.redis.set(lastKey, now, { px: this.config.windowMs });
      return { allowed: true };
    } catch (e) {
      // Fallback to memory on any redis error
      return this.memoryCheck(ip, email);
    }
  }

  private memoryCheck(ip: string, email: string): Promise<CheckResult> {
    const key = `${ip}|${email.toLowerCase()}`;
    const now = Date.now();
    let rec = this.memoryMap.get(key);
    if (!rec) {
      rec = { count: 0, windowStart: now, lastSent: 0 };
      this.memoryMap.set(key, rec);
    }

    // Reset window
    if (now - rec.windowStart > this.config.windowMs) {
      rec.count = 0;
      rec.windowStart = now;
    }

    // Cooldown check
    if (rec.lastSent && now - rec.lastSent < this.config.cooldownMs) {
      const retryIn = Math.ceil((this.config.cooldownMs - (now - rec.lastSent)) / 1000);
      return Promise.resolve({ allowed: false, retryAfterSeconds: retryIn });
    }

    if (rec.count >= this.config.max) {
      const retryIn = Math.ceil((rec.windowStart + this.config.windowMs - now) / 1000);
      return Promise.resolve({ allowed: false, retryAfterSeconds: retryIn });
    }

    // Consume
    rec.count += 1;
    rec.lastSent = now;
    return Promise.resolve({ allowed: true });
  }
}

// Singleton instance for magic link limiter
let _instance: MagicLinkRateLimiter | null = null;
export function getMagicLinkRateLimiter() {
  if (!_instance) {
    _instance = new MagicLinkRateLimiter({
      windowMs: 10 * 60 * 1000,
      max: 5,
      cooldownMs: 30 * 1000,
      prefix: 'magiclink'
    });
  }
  return _instance;
}
