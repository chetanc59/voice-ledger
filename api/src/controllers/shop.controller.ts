import type { RequestHandler } from 'express';
import { userIdOf } from '../middleware/auth.js';
import { validated } from '../middleware/validate.js';
import { shopService } from '../services/shop.service.js';
import { schemas } from './schemas.js';

export const shopController = {
  create: (async (req, res) => {
    const { body } = validated(req, schemas.createShop);
    res.status(201).json(await shopService.create(userIdOf(req), body));
  }) satisfies RequestHandler,

  get: (async (req, res) => {
    res.json(await shopService.getForUser(userIdOf(req)));
  }) satisfies RequestHandler,
};
