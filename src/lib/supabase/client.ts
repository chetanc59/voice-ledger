import { createBrowserClient } from '@supabase/ssr';
import { getPublicEnv } from '@/lib/env';

/** Supabase client for Client Components. Uses the anon key, so Row Level Security applies. */
export function createClient() {
  const env = getPublicEnv();
  return createBrowserClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}
