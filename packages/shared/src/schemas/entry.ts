import { z } from 'zod';
import { isoDateSchema, paiseSchema, uuidSchema } from './common.js';
import type { PartyKind } from './party.js';

export const entryTypeSchema = z.enum([
  'CREDIT_GIVEN',
  'PAYMENT_RECEIVED',
  'SUPPLIER_PURCHASE',
  'SUPPLIER_PAYMENT',
]);
export type EntryType = z.infer<typeof entryTypeSchema>;

export const entrySourceSchema = z.enum(['VOICE', 'TYPED', 'WHATSAPP']);
export type EntrySource = z.infer<typeof entrySourceSchema>;

/**
 * Signed effect of an entry on the party balance. A positive balance means the customer
 * owes the shop (CUSTOMER) or the shop owes the supplier (SUPPLIER).
 * A reversal entry counts as the negative of this. The API computes balances in SQL with the
 * same rule (see api/prisma/migrations); this map is for clients and docs.
 */
export const ENTRY_EFFECT_SIGN: Record<EntryType, 1 | -1> = {
  CREDIT_GIVEN: 1,
  PAYMENT_RECEIVED: -1,
  SUPPLIER_PURCHASE: 1,
  SUPPLIER_PAYMENT: -1,
};

/** Which entry types make sense for which party kind. */
export const ENTRY_TYPES_BY_PARTY_KIND: Record<PartyKind, readonly EntryType[]> = {
  CUSTOMER: ['CREDIT_GIVEN', 'PAYMENT_RECEIVED'],
  SUPPLIER: ['SUPPLIER_PURCHASE', 'SUPPLIER_PAYMENT'],
};

export const createEntryBodySchema = z.strictObject({
  partyId: uuidSchema,
  type: entryTypeSchema,
  amountPaise: paiseSchema,
  note: z.string().trim().max(200, { error: 'Note must be at most 200 characters' }).optional(),
  /** Defaults to today (Asia/Kolkata) on the server. */
  entryDate: isoDateSchema.optional(),
  source: entrySourceSchema.default('TYPED'),
});
export type CreateEntryBody = z.infer<typeof createEntryBodySchema>;

export const IDEMPOTENCY_KEY_HEADER = 'Idempotency-Key';

/** Client-generated key (a UUID is ideal) that makes POST /entries safe to retry. */
export const idempotencyKeySchema = z
  .string({ error: 'Idempotency-Key header is required' })
  .trim()
  .min(8, { error: 'Idempotency-Key must be 8 to 128 characters' })
  .max(128, { error: 'Idempotency-Key must be 8 to 128 characters' })
  .regex(/^[A-Za-z0-9_.:-]+$/, {
    error: 'Idempotency-Key may contain letters, digits and _ . : -',
  });

export const entryHeadersSchema = z.object({ 'idempotency-key': idempotencyKeySchema });

export const statementQuerySchema = z
  .object({ from: isoDateSchema.optional(), to: isoDateSchema.optional() })
  .refine((q) => !q.from || !q.to || q.from <= q.to, {
    error: '`from` must be on or before `to`',
    path: ['from'],
  });
export type StatementQuery = z.infer<typeof statementQuerySchema>;
