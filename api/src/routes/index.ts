import { Router } from 'express';
import type { Env } from '../config/env.js';
import { apiRateLimit } from '../middleware/rate-limit.js';
import { authRoutes } from './auth.routes.js';
import { entryRoutes } from './entry.routes.js';
import { healthRoutes } from './health.routes.js';
import { meRoutes } from './me.routes.js';
import { partyRoutes } from './party.routes.js';
import { shopRoutes } from './shop.routes.js';
import { summaryRoutes } from './summary.routes.js';
import { voiceRoutes } from './voice.routes.js';

/** Everything under /api. */
export function apiRouter(env: Env): Router {
  const router = Router();
  router.use('/health', healthRoutes());
  router.use(apiRateLimit(env));
  router.use('/auth', authRoutes(env));
  router.use('/me', meRoutes(env));
  router.use('/shop', shopRoutes(env));
  router.use('/parties', partyRoutes(env));
  router.use('/entries', entryRoutes(env));
  router.use('/summary', summaryRoutes(env));
  router.use('/voice', voiceRoutes(env));
  return router;
}
