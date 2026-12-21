import type { PartyKind } from '@voice-ledger/shared';
import { defaultDb, toSafeNumber, type Db } from './db.js';
import type { PartyWithBalance } from './party.repository.js';

/** TENANT DATA. Aggregates over one shop; `shopId` is always the first argument. */

interface TotalsRow {
  receivable: bigint;
  payable: bigint;
}

interface TopRow {
  id: string;
  name: string;
  name_variants: string[] | null;
  phone: string | null;
  kind: PartyKind;
  created_at: Date;
  balance_paise: bigint;
}

export const summaryRepository = {
  /**
   * Receivable = what customers owe the shop + advances paid to suppliers.
   * Payable    = what the shop owes suppliers + advances received from customers.
   * Plus the top 5 parties by absolute balance.
   */
  async forShop(
    shopId: string,
    db: Db = defaultDb(),
  ): Promise<{ receivablePaise: number; payablePaise: number; top: PartyWithBalance[] }> {
    const balances = (shop: string) => db.$queryRaw<TopRow[]>`
      SELECT p.id, p.name, p.name_variants, p.phone, p.kind::text AS kind, p.created_at,
             COALESCE(SUM(ledger_entry_effect(e.type, e.amount_paise, e.reverses_entry_id)), 0)::bigint
               AS balance_paise
        FROM parties p
        LEFT JOIN ledger_entries e ON e.party_id = p.id AND e.shop_id = p.shop_id
       WHERE p.shop_id = ${shop}::uuid
       GROUP BY p.id
      HAVING COALESCE(SUM(ledger_entry_effect(e.type, e.amount_paise, e.reverses_entry_id)), 0) <> 0
       ORDER BY abs(COALESCE(SUM(ledger_entry_effect(e.type, e.amount_paise, e.reverses_entry_id)), 0)) DESC,
                lower(p.name), p.id
       LIMIT 5`;

    const [totals] = await db.$queryRaw<TotalsRow[]>`
      WITH balances AS (
        SELECT p.kind,
               COALESCE(SUM(ledger_entry_effect(e.type, e.amount_paise, e.reverses_entry_id)), 0) AS balance
          FROM parties p
          LEFT JOIN ledger_entries e ON e.party_id = p.id AND e.shop_id = p.shop_id
         WHERE p.shop_id = ${shopId}::uuid
         GROUP BY p.id, p.kind
      )
      SELECT
        COALESCE(SUM(CASE WHEN kind = 'CUSTOMER' AND balance > 0 THEN balance
                          WHEN kind = 'SUPPLIER' AND balance < 0 THEN -balance
                          ELSE 0 END), 0)::bigint AS receivable,
        COALESCE(SUM(CASE WHEN kind = 'SUPPLIER' AND balance > 0 THEN balance
                          WHEN kind = 'CUSTOMER' AND balance < 0 THEN -balance
                          ELSE 0 END), 0)::bigint AS payable
        FROM balances`;

    const top = await balances(shopId);
    return {
      receivablePaise: toSafeNumber(totals?.receivable),
      payablePaise: toSafeNumber(totals?.payable),
      top: top.map((row) => ({
        id: row.id,
        name: row.name,
        nameVariants: row.name_variants ?? [],
        phone: row.phone,
        kind: row.kind,
        createdAt: row.created_at,
        balancePaise: toSafeNumber(row.balance_paise),
      })),
    };
  },
};
