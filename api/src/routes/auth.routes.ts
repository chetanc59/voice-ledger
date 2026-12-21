import { Router } from 'express';
import type { Env } from '../config/env.js';
import { authController } from '../controllers/auth.controller.js';
import { schemas } from '../controllers/schemas.js';
import { requireAuth } from '../middleware/auth.js';
import { authRateLimit, loginPerEmailRateLimit } from '../middleware/rate-limit.js';
import { validate } from '../middleware/validate.js';

/** Mounted at /api/auth. register, login and refresh are public and strictly rate limited. */
export function authRoutes(env: Env): Router {
  const router = Router();
  const controller = authController(env);
  const strict = authRateLimit(env);

  router.post('/register', strict, validate(schemas.register), controller.register);
  router.post(
    '/login',
    strict,
    loginPerEmailRateLimit(env),
    validate(schemas.login),
    controller.login,
  );
  router.post('/refresh', strict, controller.refresh);
  router.post('/logout', requireAuth(env), controller.logout);
  return router;
}
