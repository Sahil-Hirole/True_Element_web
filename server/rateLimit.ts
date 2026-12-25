import type { Request, Response } from 'express';
import {
  ipKeyGenerator,
  rateLimit,
  type AugmentedRequest,
  type ClientRateLimitInfo,
  type Options,
  type RateLimitRequestHandler,
  type Store,
} from 'express-rate-limit';

function getUpstashConfig(): { url: string; token: string } | null {
  const rawUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const rawToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!rawUrl || !rawToken) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return null;
    return { url: rawUrl.replace(/\/+$/, ''), token: rawToken };
  } catch {
    return null;
  }
}

export function isPersistentRateLimitStoreConfigured(): boolean {
  return getUpstashConfig() !== null;
}

class UpstashRedisRateLimitStore implements Store {
  private windowMs = 15 * 60 * 1000;
  readonly localKeys = false;
  readonly prefix: string;

  constructor(
    private readonly url: string,
    private readonly token: string,
    prefix: string,
  ) {
    this.prefix = prefix;
  }

  init(options: Options): void {
    this.windowMs = options.windowMs;
  }

  private async runPipeline(commands: Array<Array<string | number>>): Promise<unknown[]> {
    const response = await fetch(`${this.url}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(commands),
    });
    if (!response.ok) {
      throw new Error('Rate limit store request failed.');
    }
    const payload = (await response.json()) as Array<{ result?: unknown }>;
    return payload.map((entry) => entry.result);
  }

  async increment(key: string): Promise<ClientRateLimitInfo> {
    const namespacedKey = `${this.prefix}:${key}`;
    const [incrResult, pttlResult] = await this.runPipeline([
      ['INCR', namespacedKey],
      ['PTTL', namespacedKey],
    ]);
    const totalHits = Number(incrResult) || 1;
    let ttlMs = Number(pttlResult);
    if (!Number.isFinite(ttlMs) || ttlMs <= 0) {
      await this.runPipeline([['PEXPIRE', namespacedKey, this.windowMs]]);
      ttlMs = this.windowMs;
    }
    return {
      totalHits,
      resetTime: new Date(Date.now() + ttlMs),
    };
  }

  async decrement(key: string): Promise<void> {
    const namespacedKey = `${this.prefix}:${key}`;
    await this.runPipeline([['DECR', namespacedKey]]);
  }

  async resetKey(key: string): Promise<void> {
    const namespacedKey = `${this.prefix}:${key}`;
    await this.runPipeline([['DEL', namespacedKey]]);
  }
}

export function authRateLimitKey(req: Request): string {
  const clientIp = ipKeyGenerator(req.ip || req.socket?.remoteAddress || '127.0.0.1');
  const rawEmail =
    req.body && typeof req.body === 'object' && typeof (req.body as Record<string, unknown>).email === 'string'
      ? ((req.body as Record<string, unknown>).email as string).trim().toLowerCase().slice(0, 254)
      : '';
  return `${clientIp}:${rawEmail || '_anonymous'}`;
}

function buildRateLimitedHandler(message: string) {
  return (req: Request, res: Response) => {
    const rateInfo = (req as AugmentedRequest).rateLimit;
    const resetMs = rateInfo?.resetTime
      ? Math.max(1000, rateInfo.resetTime.getTime() - Date.now())
      : 15 * 60 * 1000;
    const retryAfterSeconds = Math.max(1, Math.ceil(resetMs / 1000));
    res.setHeader('Retry-After', String(retryAfterSeconds));
    res.status(429).json({
      error: message,
      retryAfterSeconds,
    });
  };
}

function buildAuthLimiter(options: {
  prefix: string;
  windowMs: number;
  limit: number;
  skipSuccessfulRequests?: boolean;
  message: string;
}): RateLimitRequestHandler {
  const upstash = getUpstashConfig();
  return rateLimit({
    windowMs: options.windowMs,
    limit: options.limit,
    skipSuccessfulRequests: options.skipSuccessfulRequests ?? false,
    standardHeaders: 'draft-8',
    legacyHeaders: true,
    keyGenerator: authRateLimitKey,
    passOnStoreError: true,
    ...(upstash
      ? { store: new UpstashRedisRateLimitStore(upstash.url, upstash.token, options.prefix) }
      : {}),
    handler: buildRateLimitedHandler(options.message),
  });
}

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;

export const loginRateLimiter = buildAuthLimiter({
  prefix: 'te_rl_login',
  windowMs: FIFTEEN_MINUTES_MS,
  limit: 5,
  skipSuccessfulRequests: true,
  message: 'Too many login attempts. Please try again later.',
});

export const registerRateLimiter = buildAuthLimiter({
  prefix: 'te_rl_register',
  windowMs: FIFTEEN_MINUTES_MS,
  limit: 10,
  message: 'Too many registration attempts. Please try again later.',
});

export const forgotPasswordRateLimiter = buildAuthLimiter({
  prefix: 'te_rl_forgot',
  windowMs: FIFTEEN_MINUTES_MS,
  limit: 5,
  message: 'Too many password reset attempts. Please try again later.',
});

export const resetPasswordRateLimiter = buildAuthLimiter({
  prefix: 'te_rl_reset',
  windowMs: FIFTEEN_MINUTES_MS,
  limit: 5,
  message: 'Too many password reset attempts. Please try again later.',
});
