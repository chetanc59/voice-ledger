import { afterAll, beforeEach } from 'vitest';
import { testDatabaseUrl } from './env.js';

/**
 * Per-file setup for the db project. Points the app at the test database (migrated by
 * global-setup.ts) and empties every table before each test.
 */
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = testDatabaseUrl();
process.env.JWT_ACCESS_SECRET ??= 'test-secret-that-is-definitely-longer-than-32-chars';
process.env.LOG_LEVEL = 'silent';
process.env.RATE_LIMIT_AUTH_MAX = '100000';
process.env.RATE_LIMIT_LOGIN_PER_EMAIL_MAX = '100000';
process.env.RATE_LIMIT_API_MAX = '100000';

const { truncateAll } = await import('./helpers.js');
const { disconnectPrisma } = await import('../src/db/prisma.js');

beforeEach(async () => {
  await truncateAll();
});

afterAll(async () => {
  await disconnectPrisma();
});
