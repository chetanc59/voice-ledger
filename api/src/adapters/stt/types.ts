export type SpeechLanguage = 'hi-IN' | 'en-IN' | 'auto';

export interface TranscribeOptions {
  /** Hint for the recogniser. `auto` lets the provider detect Hindi/Hinglish/English. */
  language?: SpeechLanguage;
  signal?: AbortSignal;
}

/** Speech-to-text provider. Implementations live next to this file. */
export interface Transcriber {
  readonly provider: string;
  transcribe(audio: Blob, opts?: TranscribeOptions): Promise<string>;
}
