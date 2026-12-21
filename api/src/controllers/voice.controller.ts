import type { RequestHandler } from 'express';
import { shopIdOf } from '../middleware/auth.js';
import { voiceService } from '../services/voice.service.js';

export const voiceController = {
  create: (async (req, res) => {
    res.json(await voiceService.draftFromAudio(shopIdOf(req)));
  }) satisfies RequestHandler,
};
