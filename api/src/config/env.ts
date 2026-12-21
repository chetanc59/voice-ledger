import { z } from 'zod';

const booleanish = z
  .enum(['true', 'false', '1', '0'])
  .transform((value) => value === 'true' || value === '1');

/** `TRUST_PROXY`: "true", "false", a hop count ("1") or an Express trust string ("loopback"). */
const trustProxySchema = z
  .string()
  .trim()
  .transform((value): boolean | number | string => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    if (/^\d+$/.test(value)) return Number(value);
    return value;
  });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

  /** Pooled connection string (Neon "pooled"); used by the running app. */
  DATABASE_URL: z.url({ error: 'DATABASE_URL must be a postgres:// connection string' }),
  /** Max connections per process. Keep small on serverless; the pooler multiplexes. */
  DB_POOL_MAX: z.coerce.number().int().positive().default(5),

  JWT_ACCESS_SECRET: z
    .string()
    .min(32, { error: 'JWT_ACCESS_SECRET must be at least 32 characters' }),
  ACCESS_TOKEN_TTL_SECONDS: z.coerce
    .number()
    .int()
    .positive()
    .default(15 * 60),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(30),
  /** Defaults to true in production. Browsers drop Secure cookies on plain http://localhost. */
  COOKIE_SECURE: booleanish.optional(),

  /** Comma-separated allowlist of browser origins. Empty = no cross-origin access. */
  CORS_ORIGINS: z
    .string()
    .default('')
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    ),
  /** Express `trust proxy`. Defaults to 1 hop in production (Vercel's proxy), loopback otherwise. */
  TRUST_PROXY: trustProxySchema.optional(),

  RATE_LIMIT_WINDOW_MS: z.coerce
    .number()
    .int()
    .positive()
    .default(15 * 60 * 1000),
  RATE_LIMIT_AUTH_MAX: z.coerce.number().int().positive().default(20),
  RATE_LIMIT_LOGIN_PER_EMAIL_MAX: z.coerce.number().int().positive().default(10),
  RATE_LIMIT_API_MAX: z.coerce.number().int().positive().default(600),

  // Future voice pipeline (unused until then).
  SARVAM_API_KEY: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  PARSE_MODEL: z.string().default('claude-haiku-5-5'),
  DAILY_STT_MINUTES_CAP: z.coerce.number().int().positive().default(30),
  DAILY_LLM_CALLS_CAP: z.coerce.number().int().positive().default(200),
});

export type Env = Omit<z.infer<typeof envSchema>, 'COOKIE_SECURE' | 'TRUST_PROXY'> & {
  COOKIE_SECURE: boolean;
  TRUST_PROXY: boolean | number | string;
};

/** Parses and validates environment variables. Throws one readable error listing every problem. */
export function parseEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const lines = result.error.issues.map(
      (issue) => `  - ${issue.path.join('.')}: ${issue.message}`,
    );
    throw new Error(
      `Invalid environment variables:\n${lines.join('\n')}\nSee api/.env.example for the full list.`,
    );
  }
  const env = result.data;
  const production = env.NODE_ENV === 'production';
  return {
    ...env,
    COOKIE_SECURE: env.COOKIE_SECURE ?? production,
    TRUST_PROXY: env.TRUST_PROXY ?? (production ? 1 : 'loopback'),
  };
}

let cached: Env | undefined;

/** Validated env, parsed once per process. */
export function getEnv(): Env {
  cached ??= parseEnv();
  return cached;
}
