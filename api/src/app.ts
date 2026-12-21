import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { getEnv, type Env } from './config/env.js';
import { getLogger } from './lib/logger.js';
import { errorHandler, notFound } from './middleware/error-handler.js';
import { requestId } from './middleware/request-id.js';
import { apiRouter } from './routes/index.js';

/**
 * Builds the Express app without listening. Used by:
 *  - src/index.ts (Vercel serverless entry, default export)
 *  - src/server.ts (local long-running server)
 *  - tests (supertest)
 * No in-memory state here must survive between requests; nothing is written to disk.
 */
export function createApp(env: Env = getEnv()): Express {
  const app = express();

  app.disable('x-powered-by');
  // Behind Vercel's proxy: trust its X-Forwarded-For hop so req.ip (rate limiting) is the client.
  app.set('trust proxy', env.TRUST_PROXY);

  app.use(requestId(getLogger()));
  app.use(helmet());
  app.use(
    cors({
      // The browser normally calls the web origin, which proxies /api/* here (same origin).
      // CORS is only for explicitly allowlisted origins; empty list = none.
      origin: (origin, callback) => callback(null, !origin || env.CORS_ORIGINS.includes(origin)),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  app.use('/api', apiRouter(env));
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

/** The app built from process env (validated by zod; throws a readable error if invalid). */
export const app = createApp();

// Vercel may pick this file as the Express entry (it auto-detects app.ts / index.ts /
// server.ts, also under src/). Default-exporting the app makes every candidate valid.
export default app;
