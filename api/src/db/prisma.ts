import { PrismaPg } from '@prisma/adapter-pg';
import { getEnv } from '../config/env.js';
import { PrismaClient } from '../generated/prisma/client.js';

/**
 * One PrismaClient per process, reused across requests (and across warm serverless
 * invocations). Uses DATABASE_URL, which on Neon is the POOLED connection string.
 * Only repositories may import this module (enforced by ESLint and test/architecture).
 */
const globalForPrisma = globalThis as unknown as { voiceLedgerPrisma?: PrismaClient };

function createClient(): PrismaClient {
  const env = getEnv();
  const adapter = new PrismaPg({
    connectionString: env.DATABASE_URL,
    max: env.DB_POOL_MAX,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
  });
  return new PrismaClient({ adapter });
}

export function getPrisma(): PrismaClient {
  globalForPrisma.voiceLedgerPrisma ??= createClient();
  return globalForPrisma.voiceLedgerPrisma;
}

export async function disconnectPrisma(): Promise<void> {
  await globalForPrisma.voiceLedgerPrisma?.$disconnect();
  globalForPrisma.voiceLedgerPrisma = undefined;
}
