import { z } from 'zod';

export const partyKindSchema = z.enum(['CUSTOMER', 'SUPPLIER']);
export type PartyKind = z.infer<typeof partyKindSchema>;

export const partyNameSchema = z
  .string({ error: 'Name is required' })
  .trim()
  .min(1, { error: 'Name is required' })
  .max(80, { error: 'Name must be at most 80 characters' });

/**
 * Indian mobile number. Accepts "98765 43210", "+91-9876543210", "9876543210";
 * stores E.164 ("+919876543210").
 */
export const phoneSchema = z
  .string()
  .transform((value) => {
    const digits = value.replace(/[\s()-]/g, '');
    return /^\d{10}$/.test(digits) ? `+91${digits}` : digits;
  })
  .pipe(z.string().regex(/^\+91[6-9]\d{9}$/, { error: 'Enter a 10 digit Indian mobile number' }));

/** Other spellings the shopkeeper may say ("Ramesh bhai", "रमेश"). Deduplicated. */
export const nameVariantsSchema = z
  .array(partyNameSchema)
  .max(10, { error: 'At most 10 name variants' })
  .transform((names) => [...new Set(names)]);

export const createPartyBodySchema = z.strictObject({
  name: partyNameSchema,
  kind: partyKindSchema,
  phone: phoneSchema.optional(),
  nameVariants: nameVariantsSchema.default([]),
});
export type CreatePartyBody = z.infer<typeof createPartyBodySchema>;

/** `kind` cannot change once entries may exist, so it is not accepted here. */
export const updatePartyBodySchema = z
  .strictObject({
    name: partyNameSchema.optional(),
    phone: phoneSchema.nullable().optional(),
    nameVariants: nameVariantsSchema.optional(),
  })
  .refine((body) => Object.values(body).some((value) => value !== undefined), {
    error: 'Send at least one field to update',
  });
export type UpdatePartyBody = z.infer<typeof updatePartyBodySchema>;

export const partySearchQuerySchema = z.object({
  search: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((value) => (value ? value : undefined)),
});
export type PartySearchQuery = z.infer<typeof partySearchQuerySchema>;
