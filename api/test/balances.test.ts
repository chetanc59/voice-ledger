import type { PartyDto, StatementDto, SummaryDto } from '@voice-ledger/shared';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { bearer, createEntry, createParty, createUserAndShop, testApp } from './helpers.js';

/** Small deterministic PRNG so a failure can be reproduced from its seed. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Kind = 'CUSTOMER' | 'SUPPLIER';
const TYPES: Record<Kind, string[]> = {
  CUSTOMER: ['CREDIT_GIVEN', 'PAYMENT_RECEIVED'],
  SUPPLIER: ['SUPPLIER_PURCHASE', 'SUPPLIER_PAYMENT'],
};

/** Independent re-implementation of the balance rule (deliberately not imported from the app). */
function effectOf(type: string, amount: number, isReversal: boolean): number {
  const sign = type === 'CREDIT_GIVEN' || type === 'SUPPLIER_PURCHASE' ? 1 : -1;
  return sign * amount * (isReversal ? -1 : 1);
}

describe('balances', () => {
  for (const seed of [1, 42, 2026]) {
    it(`API balances match an independent computation (seed ${seed})`, async () => {
      const random = mulberry32(seed);
      const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)] as T;
      const owner = await createUserAndShop(`Shop ${seed}`);
      const token = owner.accessToken;

      const parties: { id: string; kind: Kind }[] = [];
      for (let i = 0; i < 5; i++) {
        const kind: Kind = i % 2 === 0 ? 'CUSTOMER' : 'SUPPLIER';
        const party = await createParty(token, { name: `Party ${seed}-${i}`, kind });
        parties.push({ id: party.id, kind });
      }

      const expected = new Map<string, number>(parties.map((p) => [p.id, 0]));
      const created: { id: string; partyId: string; type: string; amount: number }[] = [];

      for (let i = 0; i < 40; i++) {
        const party = pick(parties);
        const type = pick(TYPES[party.kind]);
        // Mix of tiny, odd-paise and very large amounts (up to the ₹10 lakh cap).
        const amount = pick([
          1,
          99,
          100,
          12_345,
          99_999_999,
          100_000_000,
          1 + Math.floor(random() * 5_000_000),
        ]);
        const month = String(1 + Math.floor(random() * 11)).padStart(2, '0');
        const day = String(1 + Math.floor(random() * 28)).padStart(2, '0');
        const entry = await createEntry(token, {
          partyId: party.id,
          type,
          amountPaise: amount,
          entryDate: `2026-${month}-${day}`,
        });
        created.push({ id: entry.id, partyId: party.id, type, amount });
        expected.set(party.id, (expected.get(party.id) ?? 0) + effectOf(type, amount, false));
      }

      for (const entry of created) {
        if (random() < 0.3) {
          await request(testApp())
            .post(`/api/entries/${entry.id}/reverse`)
            .set(bearer(token))
            .expect(201);
          expected.set(
            entry.partyId,
            (expected.get(entry.partyId) ?? 0) + effectOf(entry.type, entry.amount, true),
          );
        }
      }

      // Per party: GET /parties/:id, list, and the statement all agree with the independent sum.
      const list = await request(testApp()).get('/api/parties').set(bearer(token)).expect(200);
      for (const party of parties) {
        const want = expected.get(party.id);
        const one = await request(testApp())
          .get(`/api/parties/${party.id}`)
          .set(bearer(token))
          .expect(200);
        expect((one.body as PartyDto).balancePaise).toBe(want);
        expect((list.body.parties as PartyDto[]).find((p) => p.id === party.id)?.balancePaise).toBe(
          want,
        );

        const statement = (
          await request(testApp())
            .get(`/api/parties/${party.id}/entries`)
            .set(bearer(token))
            .expect(200)
        ).body as StatementDto;
        expect(statement.closingBalancePaise).toBe(want);
        let running = 0;
        for (const entry of statement.entries) {
          expect(entry.effectPaise).toBe(
            effectOf(entry.type, entry.amountPaise, entry.reversesEntryId !== null),
          );
          running += entry.effectPaise;
          expect(entry.runningBalancePaise).toBe(running);
        }

        // A date window: opening balance = everything before `from`.
        const windowed = (
          await request(testApp())
            .get(`/api/parties/${party.id}/entries`)
            .query({ from: '2026-04-01', to: '2026-08-31' })
            .set(bearer(token))
            .expect(200)
        ).body as StatementDto;
        const before = statement.entries
          .filter((e) => e.entryDate < '2026-04-01')
          .reduce((sum, e) => sum + e.effectPaise, 0);
        expect(windowed.openingBalancePaise).toBe(before);
        expect(
          windowed.entries.every((e) => e.entryDate >= '2026-04-01' && e.entryDate <= '2026-08-31'),
        ).toBe(true);
        const inWindow = windowed.entries.reduce((sum, e) => sum + e.effectPaise, 0);
        expect(windowed.closingBalancePaise).toBe(before + inWindow);
      }

      // Summary totals, computed independently from the expected balances and party kinds.
      let receivable = 0;
      let payable = 0;
      for (const party of parties) {
        const balance = expected.get(party.id) ?? 0;
        const owedToShop = party.kind === 'CUSTOMER' ? balance > 0 : balance < 0;
        if (balance === 0) continue;
        if (owedToShop) receivable += Math.abs(balance);
        else payable += Math.abs(balance);
      }
      const summary = (await request(testApp()).get('/api/summary').set(bearer(token)).expect(200))
        .body as SummaryDto;
      expect(summary.totalReceivablePaise).toBe(receivable);
      expect(summary.totalPayablePaise).toBe(payable);
      expect(summary.topParties.length).toBeLessThanOrEqual(5);
      const abs = summary.topParties.map((p) => Math.abs(p.balancePaise));
      expect(abs).toEqual([...abs].sort((x, y) => y - x));
    });
  }
});
