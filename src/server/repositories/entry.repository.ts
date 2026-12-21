import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { AppError } from '@/lib/errors';
import type { Entry } from '@/server/schemas/entry';

/** Data access for the append-only ledger. Implemented with the database schema. */
export function createEntryRepository(_db: SupabaseClient) {
  return {
    async append(_entry: Entry): Promise<never> {
      throw new AppError('NOT_IMPLEMENTED');
    },
    async listByParty(_partyId: string): Promise<never> {
      throw new AppError('NOT_IMPLEMENTED');
    },
  };
}
