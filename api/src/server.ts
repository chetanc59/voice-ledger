/**
 * Local, long-running HTTP server (`pnpm dev` / `pnpm start`). Not used on Vercel.
 * Loads api/.env if present; on servers, real environment variables are used.
 */
import { existsSync } from 'node:fs';

if (existsSync('.env')) process.loadEnvFile('.env');

const { app } = await import('./app.js');
const { getEnv } = await import('./config/env.js');
const { getLogger } = await import('./lib/logger.js');
const { disconnectPrisma } = await import('./db/prisma.js');

const env = getEnv();
const logger = getLogger();
const server = app.listen(env.PORT, () => {
  logger.info({ port: env.PORT }, `API listening on http://localhost:${env.PORT}`);
});

async function shutdown(signal: string) {
  logger.info({ signal }, 'shutting down');
  server.close();
  await disconnectPrisma();
  process.exit(0);
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
