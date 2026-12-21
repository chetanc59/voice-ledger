import { getPrisma } from '../db/prisma.js';
import { Prisma, type PrismaClient } from '../generated/prisma/client.js';

/** A Prisma client or an open transaction. Every repository method accepts one. */
export type Db = PrismaClient | Prisma.TransactionClient;

export type IsolationLevel = 'ReadCommitted' | 'RepeatableRead' | 'Serializable';

/** Runs `fn` in one database transaction. Services use this to group repository calls. */
export function runInTransaction<T>(
  fn: (tx: Db) => Promise<T>,
  options: { isolationLevel?: IsolationLevel } = {},
): Promise<T> {
  return getPrisma().$transaction(fn, {
    isolationLevel: options.isolationLevel
      ? Prisma.TransactionIsolationLevel[options.isolationLevel]
      : undefined,
    maxWait: 5_000,
    timeout: 10_000,
  });
}

export function defaultDb(): Db {
  return getPrisma();
}

/** Postgres error codes we translate into domain errors. */
export const PG = {
  uniqueViolation: '23505',
  foreignKeyViolation: '23503',
  checkViolation: '23514',
  restrictViolation: '23001',
} as const;

/**
 * Extracts the Postgres SQLSTATE from a Prisma error (known request errors and raw-query
 * errors surface it differently depending on the driver adapter).
 */
export function pgErrorCode(error: unknown, depth = 0): string | undefined {
  if (!error || typeof error !== 'object' || depth > 4) return undefined;
  const e = error as {
    code?: unknown;
    message?: unknown;
    meta?: {
      code?: unknown;
      driverAdapterError?: { cause?: { originalCode?: unknown; code?: unknown; kind?: unknown } };
    };
    cause?: { originalCode?: unknown; kind?: unknown } & object;
  };
  const adapterCause = e.meta?.driverAdapterError?.cause ?? e.cause;
  const candidates = [adapterCause?.originalCode, e.meta?.code, e.code];
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && /^[0-9A-Z]{5}$/.test(candidate)) return candidate;
  }
  const kind = adapterCause?.kind;
  if (e.code === 'P2002' || kind === 'UniqueConstraintViolation') return PG.uniqueViolation;
  if (e.code === 'P2003' || kind === 'ForeignKeyConstraintViolation') return PG.foreignKeyViolation;
  // Raw-query failures (P2010) include the SQLSTATE in the message: "Code: `23505`".
  const inMessage =
    typeof e.message === 'string'
      ? /\b(23505|23503|23514|23001)\b/.exec(e.message)?.[1]
      : undefined;
  return inMessage ?? pgErrorCode(e.cause, depth + 1);
}

/** bigint from SUM() -> number, refusing values JavaScript cannot represent exactly. */
export function toSafeNumber(value: bigint | number | null | undefined): number {
  if (value === null || value === undefined) return 0;
  const n = typeof value === 'bigint' ? Number(value) : value;
  if (!Number.isSafeInteger(n))
    throw new RangeError(`Value ${String(value)} is not a safe integer`);
  return n;
}
