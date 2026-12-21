import { Router } from 'express';
import type { Env } from '../config/env.js';
import { authController } from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';

/** GET /api/me: the signed-in user and their shop (or null). */
export function meRoutes(env: Env): Router {
  const router = Router();
  router.get('/', requireAuth(env), authController(env).me);
  return router;
}
