import { afterEach, describe, expect, it, vi } from 'vitest';

describe('getPublicEnv', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('throws a readable error listing missing variables', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');
    const { getPublicEnv } = await import('./env');
    expect(() => getPublicEnv()).toThrow(/NEXT_PUBLIC_SUPABASE_URL/);
  });

  it('returns validated values', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'anon');
    const { getPublicEnv } = await import('./env');
    expect(getPublicEnv().NEXT_PUBLIC_SUPABASE_URL).toBe('https://example.supabase.co');
  });
});
