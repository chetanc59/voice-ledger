import type { RequestHandler } from 'express';
import { healthService } from '../services/health.service.js';

export const healthController = {
  get: (async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(await healthService.check());
  }) satisfies RequestHandler,
};
