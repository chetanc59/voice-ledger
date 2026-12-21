import { z } from 'zod';
import { partyIdSchema } from './party';

/** Integer paise. Money is never a float. */
export const paiseSchema = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);

/**
 * What happened, from the shop's point of view.
 * credit_given / payment_made increase what others owe the shop (receivable),
 * credit_taken / payment_received decrease it.
 */
export const entryKindSchema = z.enum([
  'credit_given',
  'payment_received',
  'credit_taken',
  'payment_made',
]);
export type EntryKind = z.infer<typeof entryKindSchema>;

/** A parsed, not-yet-confirmed entry (what ConfirmEntryCard shows). */
export const entryDraftSchema = z.object({
  kind: entryKindSchema,
  partyId: partyIdSchema.nullable(),
  partyName: z.string().trim().min(1).max(80),
  amountPaise: paiseSchema,
  note: z.string().trim().max(200).optional(),
  transcript: z.string().max(1000).optional(),
});
export type Entry = z.infer<typeof entryDraftSchema>;

export const createEntryBodySchema = entryDraftSchema;
export type CreateEntryBody = z.infer<typeof createEntryBodySchema>;
