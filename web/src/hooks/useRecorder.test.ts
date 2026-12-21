import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useRecorder } from './useRecorder';

describe('useRecorder (stub)', () => {
  it('reports NOT_IMPLEMENTED on start and can reset', async () => {
    const { result } = renderHook(() => useRecorder());
    expect(result.current.state).toBe('idle');
    await act(() => result.current.start());
    expect(result.current.state).toBe('error');
    expect(result.current.error?.code).toBe('NOT_IMPLEMENTED');
    act(() => result.current.reset());
    expect(result.current.state).toBe('idle');
  });
});
