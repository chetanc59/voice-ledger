import type { PartyKind } from '@voice-ledger/shared';
import { Prisma } from '../generated/prisma/client.js';
import { defaultDb, toSafeNumber, type Db } from './db.js';

/**
 * TENANT DATA. Every method takes `shopId` as its first argument and filters by it.
 * A party id from another shop is indistinguishable from one that does not exist.
 */

export interface PartyWithBalance {
  id: string;
  name: string;
  nameVariants: string[];
  phone: string | null;
  kind: PartyKind;
  createdAt: Date;
  balancePaise: number;
}

interface PartyBalanceRow {
  id: string;
  name: string;
  name_variants: string[] | null;
  phone: string | null;
  kind: PartyKind;
  created_at: Date;
  balance_paise: bigint;
}

function toParty(row: PartyBalanceRow): PartyWithBalance {
  return {
    id: row.id,
    name: row.name,
    nameVariants: row.name_variants ?? [],
    phone: row.phone,
    kind: row.kind,
    createdAt: row.created_at,
    balancePaise: toSafeNumber(row.balance_paise),
  };
}

/** Parties of one shop with their computed balances. `filter` adds conditions on `p`. */
function partiesWithBalances(shopId: string, filter: Prisma.Sql = Prisma.empty): Prisma.Sql {
  return Prisma.sql`
    SELECT p.id, p.name, p.name_variants, p.phone, p.kind::text AS kind, p.created_at,
           COALESCE(SUM(ledger_entry_effect(e.type, e.amount_paise, e.reverses_entry_id)), 0)::bigint
             AS balance_paise
      FROM parties p
      LEFT JOIN ledger_entries e
        ON e.party_id = p.id
       AND e.shop_id = p.shop_id
     WHERE p.shop_id = ${shopId}::uuid
     ${filter}
     GROUP BY p.id`;
}

/** Escapes LIKE wildcards so user input is matched literally. */
function likePattern(search: string): string {
  return `%${search.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

export const partyRepository = {
  async list(shopId: string, db: Db = defaultDb()): Promise<PartyWithBalance[]> {
    const rows = await db.$queryRaw<PartyBalanceRow[]>`
      ${partiesWithBalances(shopId)}
      ORDER BY lower(p.name), p.id
      LIMIT 500`;
    return rows.map(toParty);
  },

  /**
   * Fuzzy search on name and name variants: pg_trgm similarity (`%`, GIN index) plus a
   * case-insensitive substring match, best 10 by similarity.
   */
  async search(shopId: string, search: string, db: Db = defaultDb()): Promise<PartyWithBalance[]> {
    const like = likePattern(search);
    const rows = await db.$queryRaw<PartyBalanceRow[]>`
      WITH matches AS (
        SELECT p.id,
               GREATEST(
                 similarity(p.name, ${search}),
                 COALESCE((SELECT MAX(similarity(v, ${search})) FROM unnest(p.name_variants) AS v), 0)
               ) AS score
          FROM parties p
         WHERE p.shop_id = ${shopId}::uuid
           AND (
                 p.name % ${search}
              OR p.name ILIKE ${like}
              OR EXISTS (
                   SELECT 1 FROM unnest(p.name_variants) AS v
                    WHERE v % ${search} OR v ILIKE ${like}
                 )
               )
         ORDER BY score DESC, lower(p.name)
         LIMIT 10
      ),
      balances AS (
        ${partiesWithBalances(shopId, Prisma.sql`AND p.id IN (SELECT id FROM matches)`)}
      )
      SELECT b.* FROM balances b JOIN matches m ON m.id = b.id
       ORDER BY m.score DESC, lower(b.name), b.id`;
    return rows.map(toParty);
  },

  async findById(
    shopId: string,
    partyId: string,
    db: Db = defaultDb(),
  ): Promise<PartyWithBalance | null> {
    const rows = await db.$queryRaw<PartyBalanceRow[]>`
      ${partiesWithBalances(shopId, Prisma.sql`AND p.id = ${partyId}::uuid`)}`;
    return rows[0] ? toParty(rows[0]) : null;
  },

  /** Lightweight existence + kind check used inside entry transactions. */
  async findKind(shopId: string, partyId: string, db: Db = defaultDb()): Promise<PartyKind | null> {
    const party = await db.party.findFirst({
      where: { id: partyId, shopId },
      select: { kind: true },
    });
    return party?.kind ?? null;
  },

  async create(
    shopId: string,
    data: { name: string; kind: PartyKind; phone?: string | undefined; nameVariants: string[] },
    db: Db = defaultDb(),
  ): Promise<string> {
    const party = await db.party.create({
      data: {
        shopId,
        name: data.name,
        kind: data.kind,
        phone: data.phone ?? null,
        nameVariants: data.nameVariants,
      },
      select: { id: true },
    });
    return party.id;
  },

  /** Returns false when no party with this id exists in this shop. */
  async update(
    shopId: string,
    partyId: string,
    data: {
      name?: string | undefined;
      phone?: string | null | undefined;
      nameVariants?: string[] | undefined;
    },
    db: Db = defaultDb(),
  ): Promise<boolean> {
    const { count } = await db.party.updateMany({
      where: { id: partyId, shopId },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.phone !== undefined && { phone: data.phone }),
        ...(data.nameVariants !== undefined && { nameVariants: data.nameVariants }),
      },
    });
    return count > 0;
  },
};
