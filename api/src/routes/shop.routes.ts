import { Router } from 'express';
import type { Env } from '../config/env.js';
import { schemas } from '../controllers/schemas.js';
import { shopController } from '../controllers/shop.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

export function shopRoutes(env: Env): Router {
  const router = Router();
  router.use(requireAuth(env));
  router.post('/', validate(schemas.createShop), shopController.create);
  router.get('/', shopController.get);
  return router;
}
