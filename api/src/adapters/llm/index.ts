import 'server-only';
import { AnthropicEntryParser } from './anthropic';
import type { EntryParser } from './types';

export type { EntryParser } from './types';

let instance: EntryParser | undefined;

/** Returns the active LLM entry parser implementation. */
export function getEntryParser(): EntryParser {
  instance ??= new AnthropicEntryParser();
  return instance;
}
