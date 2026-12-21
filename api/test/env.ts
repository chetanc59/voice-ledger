import { existsSync } from 'node:fs';
import path from 'node:path';

const apiRoot = path.resolve(import.meta.dirname, '..');

/** Loads api/.env (without overriding real env vars) and returns the test database URL. */
export function testDatabaseUrl(): string {
  const envFile = path.join(apiRoot, '.env');
  if (existsSync(envFile)) process.loadEnvFile(envFile);
  const url =
    process.env.TEST_DATABASE_URL ??
    'postgresql://voice_ledger:voice_ledger@localhost:5432/voice_ledger_test';
  const dbName = new URL(url).pathname.replace(/^\//, '');
  if (!dbName.endsWith('_test')) {
    // Tests truncate every table. Refuse to touch anything that is not clearly a test database.
    throw new Error(
      `TEST_DATABASE_URL must point at a database whose name ends in "_test" (got "${dbName}").`,
    );
  }
  return url;
}

export { apiRoot };
