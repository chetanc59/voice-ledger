import 'server-only';
import { SarvamTranscriber } from './sarvam';
import type { Transcriber } from './types';

export type { SpeechLanguage, TranscribeOptions, Transcriber } from './types';

let instance: Transcriber | undefined;

/** Returns the active speech-to-text implementation. */
export function getTranscriber(): Transcriber {
  instance ??= new SarvamTranscriber();
  return instance;
}
