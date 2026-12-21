import { z } from 'zod';

/**
 * Public (browser-safe) environment. Only NEXT_PUBLIC_* values belong here.
 * Server secrets live in `env.server.ts`, which is marked `server-only`.
 *
 * Validation runs on first use, not at import, so `pnpm dev` and CI builds work
 * before Supabase is configured. Code that needs a value fails with a clear message.
 */
const publicSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
});

export type PublicEnv = z.infer<typeof publicSchema>;

export function formatEnvError(scope: string, error: z.ZodError): Error {
  const lines = error.issues.map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`);
  return new Error(
    `Invalid ${scope} environment variables:\n${lines.join('\n')}\n` +
      'Copy .env.example to .env.local and fill in the values.',
  );
}

let cached: PublicEnv | undefined;

export function getPublicEnv(): PublicEnv {
  if (cached) return cached;
  // Next.js inlines NEXT_PUBLIC_* only when referenced literally.
  const result = publicSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
  if (!result.success) throw formatEnvError('public', result.error);
  cached = result.data;
  return cached;
}
