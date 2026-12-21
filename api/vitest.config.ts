import { defineConfig } from 'vitest/config';

/**
 * Two projects:
 *  - unit: no database (architecture rules, tokens, env, HTTP behaviour that fails before SQL)
 *  - db:   integration tests with supertest against a REAL Postgres test database
 *          (docker compose locally, a service container in CI). Never mocked.
 */
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          environment: 'node',
          include: ['test/unit/**/*.test.ts'],
          setupFiles: ['test/unit/setup.ts'],
        },
      },
      {
        test: {
          name: 'db',
          environment: 'node',
          include: ['test/*.test.ts'],
          globalSetup: ['test/global-setup.ts'],
          setupFiles: ['test/setup.ts'],
          // One shared database: run files one at a time; each test starts from empty tables.
          fileParallelism: false,
          testTimeout: 30_000,
          hookTimeout: 120_000,
        },
      },
    ],
  },
});
