import 'server-only';
import { AppError } from '@/lib/errors';
import type { TranscribeOptions, Transcriber } from './types';

/** Sarvam speech-to-text. Stub: the API call is added in the voice phase. */
export class SarvamTranscriber implements Transcriber {
  readonly provider = 'sarvam';

  async transcribe(_audio: Blob, _opts?: TranscribeOptions): Promise<string> {
    throw new AppError('NOT_IMPLEMENTED', 'Speech-to-text is not available yet.');
  }
}
