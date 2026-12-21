import { Router } from 'express';
import type { Env } from '../config/env.js';
import { summaryController } from '../controllers/summary.controller.js';
import { requireAuth, requireShop } from '../middleware/auth.js';

export function summaryRoutes(env: Env): Router {
  const router = Router();
  router.get('/', requireAuth(env), requireShop, summaryController.get);
  return router;
}
