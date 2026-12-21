import { z } from 'zod';

/** Largest single entry: ₹10,00,000 (10 lakh rupees) = 10 crore paise. Mirrors the DB CHECK. */
export const MAX_ENTRY_PAISE = 100_000_000;

export const uuidSchema = z.uuid({ error: 'Must be a valid id' });

export const idParamsSchema = z.object({ id: uuidSchema });
export type IdParams = z.infer<typeof idParamsSchema>;

/** Integer paise, positive, at most MAX_ENTRY_PAISE. Money is never a float. */
export const paiseSchema = z
  .number({ error: 'Amount must be a number of paise' })
  .int({ error: 'Amount must be a whole number of paise' })
  .positive({ error: 'Amount must be more than zero' })
  .max(MAX_ENTRY_PAISE, { error: 'Amount must be at most ₹10,00,000' });

/** Calendar date as YYYY-MM-DD. */
export const isoDateSchema = z.iso.date({ error: 'Use a date like 2026-12-21' });
