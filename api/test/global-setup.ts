import { execFileSync } from 'node:child_process';
import { apiRoot, testDatabaseUrl } from './env.js';

/**
 * Runs once before the db test project: drops and re-creates the test database schema by
 * applying every migration in prisma/migrations (`prisma migrate reset`), so the tests run
 * against exactly the schema, CHECK constraints and triggers that production gets.
 */
export default function setup(): void {
  const url = testDatabaseUrl();
  execFileSync(
    process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm',
    ['exec', 'prisma', 'migrate', 'reset', '--force'],
    {
      cwd: apiRoot,
      env: { ...process.env, DIRECT_URL: url },
      stdio: 'inherit',
      shell: process.platform === 'win32',
    },
  );
}
