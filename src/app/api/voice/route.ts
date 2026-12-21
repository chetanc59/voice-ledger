import { AppError } from '@/lib/errors';
import { handleRoute } from '@/server/http/handle-route';
import { draftEntryFromVoice } from '@/server/services/voice-entry.service';

/** POST multipart audio -> draft entry. 501 until the voice phase. */
export const POST = handleRoute({}, async ({ req }) => {
  const form = await req.formData().catch(() => null);
  const audio = form?.get('audio');
  if (audio instanceof Blob) {
    return draftEntryFromVoice(audio);
  }
  throw new AppError('NOT_IMPLEMENTED', 'Voice entries are not available yet.');
});

export const GET = handleRoute({}, () => {
  throw new AppError('NOT_IMPLEMENTED', 'Voice entries are not available yet.');
});
