import type { RequestHandler } from 'express';
import { shopIdOf } from '../middleware/auth.js';
import { validated } from '../middleware/validate.js';
import { entryService } from '../services/entry.service.js';
import { partyService } from '../services/party.service.js';
import { schemas } from './schemas.js';

export const partyController = {
  list: (async (req, res) => {
    const { query } = validated(req, schemas.listParties);
    res.json({ parties: await partyService.list(shopIdOf(req), query.search) });
  }) satisfies RequestHandler,

  get: (async (req, res) => {
    const { params } = validated(req, schemas.partyById);
    res.json(await partyService.get(shopIdOf(req), params.id));
  }) satisfies RequestHandler,

  create: (async (req, res) => {
    const { body } = validated(req, schemas.createParty);
    res.status(201).json(await partyService.create(shopIdOf(req), body));
  }) satisfies RequestHandler,

  update: (async (req, res) => {
    const { params, body } = validated(req, schemas.updateParty);
    res.json(await partyService.update(shopIdOf(req), params.id, body));
  }) satisfies RequestHandler,

  statement: (async (req, res) => {
    const { params, query } = validated(req, schemas.statement);
    res.json(await entryService.statement(shopIdOf(req), params.id, query));
  }) satisfies RequestHandler,
};
