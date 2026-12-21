import { Router } from 'express';
import type { Env } from '../config/env.js';
import { entryController } from '../controllers/entry.controller.js';
import { schemas } from '../controllers/schemas.js';
import { requireAuth, requireShop } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

export function entryRoutes(env: Env): Router {
  const router = Router();
  router.use(requireAuth(env), requireShop);
  router.post('/', validate(schemas.createEntry), entryController.create);
  router.post('/:id/reverse', validate(schemas.reverseEntry), entryController.reverse);
  return router;
}
