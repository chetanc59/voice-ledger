import { z } from 'zod';

export const partyIdSchema = z.uuid();

/** Minimal party reference passed to the LLM parser for name matching. */
export const partyRefSchema = z.object({
  id: partyIdSchema,
  name: z.string().trim().min(1).max(80),
});
export type PartyRef = z.infer<typeof partyRefSchema>;

/** Indian mobile number in E.164 form, e.g. +919876543210. */
export const phoneSchema = z.string().regex(/^\+91[6-9]\d{9}$/, 'Expected an Indian mobile number');

export const createPartyBodySchema = z.object({
  name: partyRefSchema.shape.name,
  phone: phoneSchema.optional(),
});
export type CreatePartyBody = z.infer<typeof createPartyBodySchema>;
