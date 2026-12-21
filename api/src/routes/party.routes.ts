import { Router } from 'express';
import type { Env } from '../config/env.js';
import { partyController } from '../controllers/party.controller.js';
import { schemas } from '../controllers/schemas.js';
import { requireAuth, requireShop } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

export function partyRoutes(env: Env): Router {
  const router = Router();
  router.use(requireAuth(env), requireShop);
  router.get('/', validate(schemas.listParties), partyController.list);
  router.post('/', validate(schemas.createParty), partyController.create);
  router.get('/:id', validate(schemas.partyById), partyController.get);
  router.patch('/:id', validate(schemas.updateParty), partyController.update);
  router.get('/:id/entries', validate(schemas.statement), partyController.statement);
  return router;
}
