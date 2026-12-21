import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

// Prisma 7 does not load .env itself. Load it for local CLI use; CI and Vercel set real env vars.
if (existsSync('.env')) process.loadEnvFile('.env');

/**
 * The Prisma CLI (migrate, studio) uses DIRECT_URL: Neon's direct, non-pooled connection string.
 * The running app uses DATABASE_URL (Neon's pooled string) through the pg driver adapter in
 * src/db/prisma.ts. Prisma 7 removed `directUrl` from schema.prisma; this file replaces it.
 * `prisma generate` needs no database, so an empty URL is fine during install/build.
 */
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: process.env.DIRECT_URL ?? '' },
});
