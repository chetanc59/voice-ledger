import { AppError } from '../lib/errors.js';

/**
 * Future use case: audio -> transcript (adapters/stt) -> draft entry (adapters/llm) ->
 * confirmation card. Not implemented in this phase.
 */
export const voiceService = {
  async draftFromAudio(_shopId: string): Promise<never> {
    throw new AppError('NOT_IMPLEMENTED', 'Voice entries are not available yet.');
  },
};
