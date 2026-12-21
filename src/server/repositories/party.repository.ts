import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { AppError } from '@/lib/errors';

/** Data access for parties (customers and suppliers). Implemented with the database schema. */
export function createPartyRepository(_db: SupabaseClient) {
  return {
    async list(): Promise<never> {
      throw new AppError('NOT_IMPLEMENTED');
    },
    async getById(_id: string): Promise<never> {
      throw new AppError('NOT_IMPLEMENTED');
    },
  };
}
