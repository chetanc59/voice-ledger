import 'server-only';
import { AppError } from '@/lib/errors';
import type { Entry } from '@/server/schemas/entry';

/**
 * Use case: audio in, draft entry out (transcribe -> parse -> match party).
 * Implemented in the voice phase; the route already calls it so the wiring is in place.
 */
export async function draftEntryFromVoice(_audio: Blob): Promise<Entry> {
  throw new AppError('NOT_IMPLEMENTED', 'Voice entries are not available yet.');
}
