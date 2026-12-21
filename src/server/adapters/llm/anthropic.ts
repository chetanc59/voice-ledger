import 'server-only';
import { AppError } from '@/lib/errors';
import type { Entry } from '@/server/schemas/entry';
import type { PartyRef } from '@/server/schemas/party';
import type { EntryParser } from './types';

/**
 * Anthropic-backed parser. Stub: the SDK call (structured output validated with
 * entryDraftSchema, model from PARSE_MODEL) is added in the parser phase.
 */
export class AnthropicEntryParser implements EntryParser {
  readonly provider = 'anthropic';

  async parse(_transcript: string, _parties: PartyRef[]): Promise<Entry> {
    throw new AppError('NOT_IMPLEMENTED', 'Entry parsing is not available yet.');
  }
}
