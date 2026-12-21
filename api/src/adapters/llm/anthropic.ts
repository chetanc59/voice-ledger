import { AppError } from '../../lib/errors.js';
import type { EntryParser, ParsedEntryDraft, PartyRef } from './types.js';

/**
 * Anthropic-backed parser. Stub: the SDK call (structured output validated with zod,
 * model from PARSE_MODEL, default claude-haiku-5-5) is added in the voice phase.
 */
export class AnthropicEntryParser implements EntryParser {
  readonly provider = 'anthropic';

  async parse(_transcript: string, _parties: PartyRef[]): Promise<ParsedEntryDraft> {
    throw new AppError('NOT_IMPLEMENTED', 'Entry parsing is not available yet.');
  }
}
