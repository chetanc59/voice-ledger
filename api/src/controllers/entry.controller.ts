import type { RequestHandler } from 'express';
import { shopIdOf } from '../middleware/auth.js';
import { validated } from '../middleware/validate.js';
import { entryService } from '../services/entry.service.js';
import { schemas } from './schemas.js';

export const entryController = {
  /** 201 for a new entry; 200 with the original entry when the Idempotency-Key was seen before. */
  create: (async (req, res) => {
    const { headers, body } = validated(req, schemas.createEntry);
    const result = await entryService.create(shopIdOf(req), headers['idempotency-key'], body);
    res.status(result.created ? 201 : 200).json(result.entry);
  }) satisfies RequestHandler,

  reverse: (async (req, res) => {
    const { params } = validated(req, schemas.reverseEntry);
    res.status(201).json(await entryService.reverse(shopIdOf(req), params.id));
  }) satisfies RequestHandler,
};
