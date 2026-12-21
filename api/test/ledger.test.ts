import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { shopService } from '../src/services/shop.service.js';
import {
  bearer,
  createEntry,
  createParty,
  createUserAndShop,
  db,
  testApp,
  type TestUserWithShop,
} from './helpers.js';

describe('append-only ledger', () => {
  let owner: TestUserWithShop;
  let partyId: string;
  let entryId: string;

  beforeEach(async () => {
    owner = await createUserAndShop();
    partyId = (await createParty(owner.accessToken, { name: 'Ramesh', kind: 'CUSTOMER' })).id;
    entryId = (
      await createEntry(owner.accessToken, { partyId, type: 'CREDIT_GIVEN', amountPaise: 50_000 })
    ).id;
  });

  it('UPDATE of a ledger row with raw SQL fails', async () => {
    await expect(
      db().$executeRawUnsafe(`UPDATE ledger_entries SET amount_paise = 1 WHERE id = '${entryId}'`),
    ).rejects.toThrow(/append-only/);
    const row = await db().ledgerEntry.findUniqueOrThrow({ where: { id: entryId } });
    expect(row.amountPaise).toBe(50_000);
  });

  it('DELETE of a ledger row with raw SQL fails', async () => {
    await expect(
      db().$executeRawUnsafe(`DELETE FROM ledger_entries WHERE id = '${entryId}'`),
    ).rejects.toThrow(/append-only/);
    expect(await db().ledgerEntry.count()).toBe(1);
  });

  it('TRUNCATE fails without the purge flag', async () => {
    await expect(db().$executeRawUnsafe('TRUNCATE ledger_entries')).rejects.toThrow(/append-only/);
  });

  it('the purge flag alone does not allow a direct DELETE (only cascades from a shop purge)', async () => {
    await expect(
      db().$transaction(async (tx) => {
        await tx.$executeRaw`SELECT set_config('voice_ledger.allow_shop_purge', 'on', true)`;
        await tx.$executeRawUnsafe(`DELETE FROM ledger_entries WHERE id = '${entryId}'`);
      }),
    ).rejects.toThrow(/append-only/);
    expect(await db().ledgerEntry.count()).toBe(1);
  });

  it('the DB rejects amounts outside 1..10,00,000 rupees even when the API is bypassed', async () => {
    for (const amount of [0, -5, 100_000_001]) {
      await expect(
        db().$executeRawUnsafe(
          `INSERT INTO ledger_entries (shop_id, party_id, type, amount_paise, entry_date, idempotency_key, source)
           VALUES ('${owner.shop.id}', '${partyId}', 'CREDIT_GIVEN', ${amount}, CURRENT_DATE, '${randomUUID()}', 'TYPED')`,
        ),
      ).rejects.toThrow(/amount_paise_check/);
    }
  });

  it('reversing creates a matching entry and restores the balance', async () => {
    const before = await request(testApp())
      .get(`/api/parties/${partyId}`)
      .set(bearer(owner.accessToken))
      .expect(200);
    expect(before.body.balancePaise).toBe(50_000);

    const reversal = await request(testApp())
      .post(`/api/entries/${entryId}/reverse`)
      .set(bearer(owner.accessToken))
      .expect(201);
    expect(reversal.body).toMatchObject({
      partyId,
      type: 'CREDIT_GIVEN',
      amountPaise: 50_000,
      reversesEntryId: entryId,
      effectPaise: -50_000,
    });

    const after = await request(testApp())
      .get(`/api/parties/${partyId}`)
      .set(bearer(owner.accessToken))
      .expect(200);
    expect(after.body.balancePaise).toBe(0);

    const statement = await request(testApp())
      .get(`/api/parties/${partyId}/entries`)
      .set(bearer(owner.accessToken))
      .expect(200);
    const original = statement.body.entries.find((e: { id: string }) => e.id === entryId);
    expect(original.reversedByEntryId).toBe(reversal.body.id);
    expect(statement.body.closingBalancePaise).toBe(0);
  });

  it('reversing twice returns 409, also when both requests race', async () => {
    await request(testApp())
      .post(`/api/entries/${entryId}/reverse`)
      .set(bearer(owner.accessToken))
      .expect(201);
    const again = await request(testApp())
      .post(`/api/entries/${entryId}/reverse`)
      .set(bearer(owner.accessToken))
      .expect(409);
    expect(again.body.error.code).toBe('ALREADY_REVERSED');

    const other = (
      await createEntry(owner.accessToken, { partyId, type: 'PAYMENT_RECEIVED', amountPaise: 700 })
    ).id;
    const race = await Promise.all(
      [1, 2, 3].map(() =>
        request(testApp()).post(`/api/entries/${other}/reverse`).set(bearer(owner.accessToken)),
      ),
    );
    expect(race.map((r) => r.status).sort()).toEqual([201, 409, 409]);
    expect(await db().ledgerEntry.count({ where: { reversesEntryId: other } })).toBe(1);
  });

  it('a reversal entry cannot itself be reversed', async () => {
    const reversal = await request(testApp())
      .post(`/api/entries/${entryId}/reverse`)
      .set(bearer(owner.accessToken))
      .expect(201);
    const res = await request(testApp())
      .post(`/api/entries/${reversal.body.id}/reverse`)
      .set(bearer(owner.accessToken))
      .expect(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('the DB trigger rejects a reversal whose amount, type or party differ from the original', async () => {
    const other = await createParty(owner.accessToken, { name: 'Suresh', kind: 'CUSTOMER' });
    const insert = (party: string, type: string, amount: number) =>
      db().$executeRawUnsafe(
        `INSERT INTO ledger_entries (shop_id, party_id, type, amount_paise, entry_date, idempotency_key, source, reverses_entry_id)
         VALUES ('${owner.shop.id}', '${party}', '${type}', ${amount}, CURRENT_DATE, '${randomUUID()}', 'TYPED', '${entryId}')`,
      );
    await expect(insert(partyId, 'CREDIT_GIVEN', 1)).rejects.toThrow(/must match/);
    await expect(insert(partyId, 'PAYMENT_RECEIVED', 50_000)).rejects.toThrow(/must match/);
    await expect(insert(other.id, 'CREDIT_GIVEN', 50_000)).rejects.toThrow(/must match/);
    expect(await db().ledgerEntry.count()).toBe(1);
  });

  it("an entry's party must belong to the same shop (composite foreign key)", async () => {
    const stranger = await createUserAndShop('Other shop');
    const strangerParty = await createParty(stranger.accessToken, {
      name: 'Elsewhere',
      kind: 'CUSTOMER',
    });
    await expect(
      db().$executeRawUnsafe(
        `INSERT INTO ledger_entries (shop_id, party_id, type, amount_paise, entry_date, idempotency_key, source)
         VALUES ('${owner.shop.id}', '${strangerParty.id}', 'CREDIT_GIVEN', 100, CURRENT_DATE, '${randomUUID()}', 'TYPED')`,
      ),
    ).rejects.toThrow(/foreign key/i);
  });
});

describe('shop purge (documented admin path)', () => {
  it('a plain DELETE of a shop with entries fails: the cascade hits the append-only trigger', async () => {
    const owner = await createUserAndShop();
    const party = await createParty(owner.accessToken, { name: 'Ramesh', kind: 'CUSTOMER' });
    await createEntry(owner.accessToken, {
      partyId: party.id,
      type: 'CREDIT_GIVEN',
      amountPaise: 100,
    });

    await expect(
      db().$executeRawUnsafe(`DELETE FROM shops WHERE id = '${owner.shop.id}'`),
    ).rejects.toThrow(/append-only/);
    expect(await db().shop.count()).toBe(1);
  });

  it('shopService.purge removes the shop and all its data, and only that shop', async () => {
    const victim = await createUserAndShop('Closing down');
    const keeper = await createUserAndShop('Still open');
    for (const owner of [victim, keeper]) {
      const party = await createParty(owner.accessToken, { name: 'Ramesh', kind: 'CUSTOMER' });
      const entry = await createEntry(owner.accessToken, {
        partyId: party.id,
        type: 'CREDIT_GIVEN',
        amountPaise: 100,
      });
      await request(testApp())
        .post(`/api/entries/${entry.id}/reverse`)
        .set(bearer(owner.accessToken))
        .expect(201);
    }

    expect(await shopService.purge(victim.shop.id)).toBe(true);

    expect(await db().shop.findUnique({ where: { id: victim.shop.id } })).toBeNull();
    expect(await db().party.count({ where: { shopId: victim.shop.id } })).toBe(0);
    expect(await db().ledgerEntry.count({ where: { shopId: victim.shop.id } })).toBe(0);
    expect(await db().ledgerEntry.count({ where: { shopId: keeper.shop.id } })).toBe(2);

    // The flag was transaction-local: plain deletes are blocked again afterwards.
    const entry = await db().ledgerEntry.findFirstOrThrow({ where: { shopId: keeper.shop.id } });
    await expect(
      db().$executeRawUnsafe(`DELETE FROM ledger_entries WHERE id = '${entry.id}'`),
    ).rejects.toThrow(/append-only/);
    expect(await shopService.purge(randomUUID())).toBe(false);
  });
});
