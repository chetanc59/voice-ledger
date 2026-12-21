'use client';

import { useCallback, useState } from 'react';
import { AppError } from '@voice-ledger/shared';
import type { MicState } from '@/components/domain/MicButton';

export interface UseRecorder {
  state: MicState;
  error: AppError | null;
  start: () => Promise<void>;
  stop: () => Promise<Blob | null>;
  reset: () => void;
}

/**
 * Microphone recording hook. Stub: recording (MediaRecorder, permissions, size limits)
 * is implemented in the voice phase. `start` currently moves to the error state.
 */
export function useRecorder(): UseRecorder {
  const [state, setState] = useState<MicState>('idle');
  const [error, setError] = useState<AppError | null>(null);

  const start = useCallback(async () => {
    setError(new AppError('NOT_IMPLEMENTED'));
    setState('error');
  }, []);

  const stop = useCallback(async () => {
    setState('idle');
    return null;
  }, []);

  const reset = useCallback(() => {
    setError(null);
    setState('idle');
  }, []);

  return { state, error, start, stop, reset };
}
