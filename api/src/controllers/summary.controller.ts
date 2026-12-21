import type { RequestHandler } from 'express';
import { shopIdOf } from '../middleware/auth.js';
import { summaryService } from '../services/summary.service.js';

export const summaryController = {
  get: (async (req, res) => {
    res.json(await summaryService.forShop(shopIdOf(req)));
  }) satisfies RequestHandler,
};
