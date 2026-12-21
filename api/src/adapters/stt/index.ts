import { SarvamTranscriber } from './sarvam.js';
import type { Transcriber } from './types.js';

export type { SpeechLanguage, TranscribeOptions, Transcriber } from './types.js';

let instance: Transcriber | undefined;

/** Returns the active speech-to-text implementation. */
export function getTranscriber(): Transcriber {
  instance ??= new SarvamTranscriber();
  return instance;
}
