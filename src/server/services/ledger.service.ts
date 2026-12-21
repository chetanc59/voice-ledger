import 'server-only';
import { AppError } from '@/lib/errors';
import type { CreateEntryBody } from '@/server/schemas/entry';

/** Use cases for confirmed ledger entries. Implemented in the ledger phase. */
export async function listEntries(): Promise<never> {
  throw new AppError('NOT_IMPLEMENTED', 'The ledger is not available yet.');
}

export async function confirmEntry(_body: CreateEntryBody): Promise<never> {
  throw new AppError('NOT_IMPLEMENTED', 'The ledger is not available yet.');
}
