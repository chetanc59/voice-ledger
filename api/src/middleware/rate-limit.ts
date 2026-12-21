import type { Request } from 'express';
import { ipKeyGenerator, rateLimit, type RateLimitRequestHandler } from 'express-rate-limit';
import type { Env } from '../config/env.js';
import { AppError } from '../lib/errors.js';

/**
 * In-memory stores: fine for one instance / local dev. On Vercel each function instance has
 * its own memory, so limits are per instance. Use a shared store (Redis/Upstash) before
 * relying on these limits at scale (see README).
 */
function limiter(options: {
  windowMs: number;
  limit: number;
  prefix: string;
  key?: (req: Request) => string;
}): RateLimitRequestHandler {
  return rateLimit({
    windowMs: options.windowMs,
    limit: options.limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator: (req) =>
      `${options.prefix}:${options.key ? options.key(req) : ipKeyGenerator(req.ip ?? 'unknown')}`,
    handler: (_req, _res, next) => next(new AppError('RATE_LIMITED')),
  });
}

/** Strict limit for register / login / refresh, per client IP. */
export function authRateLimit(env: Env): RateLimitRequestHandler {
  return limiter({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    limit: env.RATE_LIMIT_AUTH_MAX,
    prefix: 'auth',
  });
}

/** Extra login limit per email, so one account cannot be brute-forced from many IPs. */
export function loginPerEmailRateLimit(env: Env): RateLimitRequestHandler {
  return limiter({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    limit: env.RATE_LIMIT_LOGIN_PER_EMAIL_MAX,
    prefix: 'login-email',
    key: (req) => {
      const email: unknown = (req.body as { email?: unknown } | undefined)?.email;
      return typeof email === 'string' ? email.trim().toLowerCase() : 'none';
    },
  });
}

/** Generous general limit for the rest of the API, per client IP. */
export function apiRateLimit(env: Env): RateLimitRequestHandler {
  return limiter({ windowMs: 60_000, limit: env.RATE_LIMIT_API_MAX, prefix: 'api' });
}
