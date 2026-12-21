import { z } from 'zod';

export const emailSchema = z
  .string({ error: 'Email is required' })
  .trim()
  .toLowerCase()
  .max(254, { error: 'Email is too long' })
  .pipe(z.email({ error: 'Enter a valid email address' }));

export const passwordSchema = z
  .string({ error: 'Password is required' })
  .min(8, { error: 'Password must be at least 8 characters' })
  .max(128, { error: 'Password must be at most 128 characters' });

export const registerBodySchema = z.strictObject({
  email: emailSchema,
  password: passwordSchema,
});
export type RegisterBody = z.infer<typeof registerBodySchema>;

/** Login does not re-check password rules, so old passwords keep working if rules change. */
export const loginBodySchema = z.strictObject({
  email: emailSchema,
  password: z.string({ error: 'Password is required' }).min(1).max(128),
});
export type LoginBody = z.infer<typeof loginBodySchema>;
