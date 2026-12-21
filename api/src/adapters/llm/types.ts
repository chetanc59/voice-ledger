import type { EntryType } from '@voice-ledger/shared';

/** A party the parser may match the spoken name against. */
export interface PartyRef {
  id: string;
  name: string;
  nameVariants: string[];
}

/** What the parser extracts from one sentence; shown on the confirmation card before saving. */
export interface ParsedEntryDraft {
  type: EntryType;
  amountPaise: number;
  partyName: string;
  /** Matched existing party, or null if the name is new or ambiguous. */
  partyId: string | null;
  note: string | null;
  /** 0..1 */
  confidence: number;
}

/** Turns a transcript ("Ramesh ko 500 ka maal udhaar diya") into a draft entry. */
export interface EntryParser {
  readonly provider: string;
  parse(transcript: string, parties: PartyRef[]): Promise<ParsedEntryDraft>;
}
