import { Router } from 'express';
import type { Env } from '../config/env.js';
import { voiceController } from '../controllers/voice.controller.js';
import { requireAuth, requireShop } from '../middleware/auth.js';

/** POST /api/voice: 501 until the voice pipeline exists. */
export function voiceRoutes(env: Env): Router {
  const router = Router();
  router.post('/', requireAuth(env), requireShop, voiceController.create);
  return router;
}
