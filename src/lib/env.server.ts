import 'server-only';
import { z } from 'zod';
import { formatEnvError } from './env';

const serverSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  SARVAM_API_KEY: z.string().min(1),
  ANTHROPIC_API_KEY: z.string().min(1),
  PARSE_MODEL: z.string().min(1),
  DAILY_STT_MINUTES_CAP: z.coerce.number().int().positive(),
  DAILY_LLM_CALLS_CAP: z.coerce.number().int().positive(),
});

export type ServerEnv = z.infer<typeof serverSchema>;

let cached: ServerEnv | undefined;

/** Server secrets, validated with zod. Importing this from client code fails the build. */
export function getServerEnv(): ServerEnv {
  if (cached) return cached;
  const result = serverSchema.safeParse(process.env);
  if (!result.success) throw formatEnvError('server', result.error);
  cached = result.data;
  return cached;
}
