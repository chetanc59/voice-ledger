import type { EntrySource, EntryType } from '@voice-ledger/shared';
import { Prisma } from '../generated/prisma/client.js';
import { defaultDb, toSafeNumber, type Db } from './db.js';

/**
 * TENANT DATA. Every method takes `shopId` as its first argument and filters by it.
 * Ledger rows are append-only (enforced by a trigger); there is deliberately no update or
 * delete method here.
 */

export interface EntryRecord {
  id: string;
  partyId: string;
  type: EntryType;
  amountPaise: number;
  note: string | null;
  entryDate: string;
  source: EntrySource;
  reversesEntryId: string | null;
  reversedByEntryId: string | null;
  effectPaise: number;
  createdAt: Date;
  idempotencyKey: string;
}

export interface StatementRow extends EntryRecord {
  runningBalancePaise: number;
}

interface EntryRow {
  id: string;
  party_id: string;
  type: EntryType;
  amount_paise: number;
  note: string | null;
  entry_date: string;
  source: EntrySource;
  reverses_entry_id: string | null;
  reversed_by_entry_id: string | null;
  effect_paise: bigint;
  created_at: Date;
  idempotency_key: string;
}

function toEntry(row: EntryRow): EntryRecord {
  return {
    id: row.id,
    partyId: row.party_id,
    type: row.type,
    amountPaise: row.amount_paise,
    note: row.note,
    entryDate: row.entry_date,
    source: row.source,
    reversesEntryId: row.reverses_entry_id,
    reversedByEntryId: row.reversed_by_entry_id,
    effectPaise: toSafeNumber(row.effect_paise),
    createdAt: row.created_at,
    idempotencyKey: row.idempotency_key,
  };
}

/** Columns of an entry `e` plus its reversal `r` (LEFT JOINed by the caller). */
const ENTRY_COLUMNS = Prisma.sql`
  e.id, e.party_id, e.type::text AS type, e.amount_paise, e.note,
  to_char(e.entry_date, 'YYYY-MM-DD') AS entry_date,
  e.source::text AS source, e.reverses_entry_id, r.id AS reversed_by_entry_id,
  ledger_entry_effect(e.type, e.amount_paise, e.reverses_entry_id) AS effect_paise,
  e.created_at, e.idempotency_key`;

export interface NewEntry {
  partyId: string;
  type: EntryType;
  amountPaise: number;
  note: string | null;
  entryDate: string;
  source: EntrySource;
  idempotencyKey: string;
}

export const entryRepository = {
  async findById(
    shopId: string,
    entryId: string,
    db: Db = defaultDb(),
  ): Promise<EntryRecord | null> {
    const rows = await db.$queryRaw<EntryRow[]>`
      SELECT ${ENTRY_COLUMNS}
        FROM ledger_entries e
        LEFT JOIN ledger_entries r ON r.reverses_entry_id = e.id AND r.shop_id = e.shop_id
       WHERE e.shop_id = ${shopId}::uuid
         AND e.id = ${entryId}::uuid`;
    return rows[0] ? toEntry(rows[0]) : null;
  },

  async findByIdempotencyKey(
    shopId: string,
    idempotencyKey: string,
    db: Db = defaultDb(),
  ): Promise<EntryRecord | null> {
    const rows = await db.$queryRaw<EntryRow[]>`
      SELECT ${ENTRY_COLUMNS}
        FROM ledger_entries e
        LEFT JOIN ledger_entries r ON r.reverses_entry_id = e.id AND r.shop_id = e.shop_id
       WHERE e.shop_id = ${shopId}::uuid
         AND e.idempotency_key = ${idempotencyKey}`;
    return rows[0] ? toEntry(rows[0]) : null;
  },

  /**
   * Inserts the entry unless this shop already used the idempotency key.
   * `INSERT ... ON CONFLICT (shop_id, idempotency_key) DO NOTHING` makes concurrent duplicates
   * safe: the second insert waits for the first transaction and then inserts nothing.
   * Returns the new id, or null if the key was already used.
   */
  async insertIfNew(shopId: string, entry: NewEntry, db: Db): Promise<string | null> {
    const rows = await db.$queryRaw<{ id: string }[]>`
      INSERT INTO ledger_entries
        (shop_id, party_id, type, amount_paise, note, entry_date, idempotency_key, source)
      VALUES
        (${shopId}::uuid, ${entry.partyId}::uuid, ${entry.type}::entry_type, ${entry.amountPaise},
         ${entry.note}, ${entry.entryDate}::date, ${entry.idempotencyKey}, ${entry.source}::entry_source)
      ON CONFLICT (shop_id, idempotency_key) DO NOTHING
      RETURNING id`;
    return rows[0]?.id ?? null;
  },

  /**
   * Inserts a reversal of `original`: same shop, party, type and amount (the database trigger
   * enforces this too). The UNIQUE index on reverses_entry_id rejects a second reversal.
   */
  async insertReversal(
    shopId: string,
    original: EntryRecord,
    reversal: { entryDate: string; note: string | null; source: EntrySource },
    db: Db,
  ): Promise<string> {
    const rows = await db.$queryRaw<{ id: string }[]>`
      INSERT INTO ledger_entries
        (shop_id, party_id, type, amount_paise, note, entry_date, idempotency_key, source, reverses_entry_id)
      VALUES
        (${shopId}::uuid, ${original.partyId}::uuid, ${original.type}::entry_type, ${original.amountPaise},
         ${reversal.note}, ${reversal.entryDate}::date, ${`reversal:${original.id}`},
         ${reversal.source}::entry_source, ${original.id}::uuid)
      RETURNING id`;
    const id = rows[0]?.id;
    if (!id) throw new Error('Reversal insert returned no row');
    return id;
  },

  /** Sum of effects of a party's entries dated before `before` (the statement opening balance). */
  async balanceBefore(
    shopId: string,
    partyId: string,
    before: string,
    db: Db = defaultDb(),
  ): Promise<number> {
    const rows = await db.$queryRaw<{ balance: bigint }[]>`
      SELECT COALESCE(SUM(ledger_entry_effect(e.type, e.amount_paise, e.reverses_entry_id)), 0)::bigint AS balance
        FROM ledger_entries e
       WHERE e.shop_id = ${shopId}::uuid
         AND e.party_id = ${partyId}::uuid
         AND e.entry_date < ${before}::date`;
    return toSafeNumber(rows[0]?.balance);
  },

  /**
   * A party's entries in [from, to], oldest first, each with the running balance
   * (opening balance + cumulative effect), computed with a window function.
   */
  async statement(
    shopId: string,
    partyId: string,
    range: { from?: string | undefined; to?: string | undefined; openingBalancePaise: number },
    db: Db = defaultDb(),
  ): Promise<StatementRow[]> {
    const from = range.from ? Prisma.sql`AND e.entry_date >= ${range.from}::date` : Prisma.empty;
    const to = range.to ? Prisma.sql`AND e.entry_date <= ${range.to}::date` : Prisma.empty;
    const rows = await db.$queryRaw<(EntryRow & { running_balance_paise: bigint })[]>`
      SELECT ${ENTRY_COLUMNS},
             (${range.openingBalancePaise}::bigint
               + SUM(ledger_entry_effect(e.type, e.amount_paise, e.reverses_entry_id))
                   OVER (ORDER BY e.entry_date, e.created_at, e.id))::bigint AS running_balance_paise
        FROM ledger_entries e
        LEFT JOIN ledger_entries r ON r.reverses_entry_id = e.id AND r.shop_id = e.shop_id
       WHERE e.shop_id = ${shopId}::uuid
         AND e.party_id = ${partyId}::uuid
         ${from}
         ${to}
       ORDER BY e.entry_date, e.created_at, e.id`;
    return rows.map((row) => ({
      ...toEntry(row),
      runningBalancePaise: toSafeNumber(row.running_balance_paise),
    }));
  },
};
