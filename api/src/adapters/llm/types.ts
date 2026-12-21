import type { Entry } from '@/server/schemas/entry';
import type { PartyRef } from '@/server/schemas/party';

/** Turns a transcript ("Ramesh ko 500 ka maal udhaar diya") into a draft entry. */
export interface EntryParser {
  readonly provider: string;
  parse(transcript: string, parties: PartyRef[]): Promise<Entry>;
}
