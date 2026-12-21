import { AnthropicEntryParser } from './anthropic.js';
import type { EntryParser } from './types.js';

export type { EntryParser, ParsedEntryDraft, PartyRef } from './types.js';

let instance: EntryParser | undefined;

/** Returns the active LLM entry parser implementation. */
export function getEntryParser(): EntryParser {
  instance ??= new AnthropicEntryParser();
  return instance;
}
