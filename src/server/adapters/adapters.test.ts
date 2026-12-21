import { describe, expect, it } from 'vitest';
import { AppError } from '@/lib/errors';
import { getEntryParser } from './llm';
import { getTranscriber } from './stt';

describe('adapter factories', () => {
  it('return stub implementations that throw NOT_IMPLEMENTED', async () => {
    await expect(getTranscriber().transcribe(new Blob())).rejects.toMatchObject({
      code: 'NOT_IMPLEMENTED',
    });
    await expect(getEntryParser().parse('Ramesh ko 500 diya', [])).rejects.toBeInstanceOf(AppError);
  });

  it('return a singleton', () => {
    expect(getTranscriber()).toBe(getTranscriber());
    expect(getEntryParser().provider).toBe('anthropic');
  });
});
