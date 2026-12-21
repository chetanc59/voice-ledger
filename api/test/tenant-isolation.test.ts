import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  bearer,
  createEntry,
  createParty,
  createUserAndShop,
  testApp,
  type TestUserWithShop,
} from './helpers.js';

/**
 * Shop A's token is used against every party and entry route with shop B's ids.
 * Every attempt must be 404 (indistinguishable from "does not exist") and must not leak or
 * change shop B's data.
 */
describe('tenant isolation', () => {
  let a: TestUserWithShop;
  let b: TestUserWithShop;
  let bParty: { id: string; name: string };
  let bEntry: { id: string };

  beforeEach(async () => {
    a = await createUserAndShop('Shop A');
    b = await createUserAndShop('Shop B');
    bParty = await createParty(b.accessToken, { name: 'Secret Supplier of B', kind: 'SUPPLIER' });
    bEntry = await createEntry(b.accessToken, {
      partyId: bParty.id,
      type: 'SUPPLIER_PURCHASE',
      amountPaise: 123_456,
    });
    await createParty(a.accessToken, { name: 'Customer of A', kind: 'CUSTOMER' });
  });

  const asA = () => request(testApp());

  it('GET /parties/:id of another shop is 404', async () => {
    const res = await asA().get(`/api/parties/${bParty.id}`).set(bearer(a.accessToken)).expect(404);
    expect(JSON.stringify(res.body)).not.toContain('Secret');
  });

  it('PATCH /parties/:id of another shop is 404 and changes nothing', async () => {
    await asA()
      .patch(`/api/parties/${bParty.id}`)
      .set(bearer(a.accessToken))
      .send({ name: 'Hijacked' })
      .expect(404);
    const asB = await request(testApp())
      .get(`/api/parties/${bParty.id}`)
      .set(bearer(b.accessToken))
      .expect(200);
    expect(asB.body.name).toBe('Secret Supplier of B');
  });

  it('GET /parties/:id/entries of another shop is 404', async () => {
    const res = await asA()
      .get(`/api/parties/${bParty.id}/entries`)
      .set(bearer(a.accessToken))
      .expect(404);
    expect(JSON.stringify(res.body)).not.toContain(bEntry.id);
  });

  it("POST /entries against another shop's party is 404 and writes nothing", async () => {
    await asA()
      .post('/api/entries')
      .set(bearer(a.accessToken))
      .set('Idempotency-Key', randomUUID())
      .send({ partyId: bParty.id, type: 'SUPPLIER_PURCHASE', amountPaise: 100 })
      .expect(404);
    const statement = await request(testApp())
      .get(`/api/parties/${bParty.id}/entries`)
      .set(bearer(b.accessToken))
      .expect(200);
    expect(statement.body.entries).toHaveLength(1);
  });

  it("POST /entries/:id/reverse of another shop's entry is 404 and reverses nothing", async () => {
    await asA().post(`/api/entries/${bEntry.id}/reverse`).set(bearer(a.accessToken)).expect(404);
    const party = await request(testApp())
      .get(`/api/parties/${bParty.id}`)
      .set(bearer(b.accessToken))
      .expect(200);
    expect(party.body.balancePaise).toBe(123_456);
  });

  it("list, search and summary never include another shop's parties", async () => {
    const list = await asA().get('/api/parties').set(bearer(a.accessToken)).expect(200);
    expect(list.body.parties.map((p: { name: string }) => p.name)).toEqual(['Customer of A']);

    const search = await asA()
      .get('/api/parties')
      .query({ search: 'Secret' })
      .set(bearer(a.accessToken))
      .expect(200);
    expect(search.body.parties).toEqual([]);

    const summary = await asA().get('/api/summary').set(bearer(a.accessToken)).expect(200);
    expect(summary.body.totalPayablePaise).toBe(0);
    expect(JSON.stringify(summary.body)).not.toContain(bParty.id);
  });

  it('a client cannot pick the shop: shopId in the body is rejected', async () => {
    const res = await asA()
      .post('/api/parties')
      .set(bearer(a.accessToken))
      .send({ name: 'X', kind: 'CUSTOMER', shopId: b.shop.id })
      .expect(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('the same idempotency key in two shops creates two independent entries', async () => {
    const key = randomUUID();
    const aParty = await createParty(a.accessToken, {
      name: 'Same Key Customer',
      kind: 'CUSTOMER',
    });
    const aEntry = await createEntry(
      a.accessToken,
      { partyId: aParty.id, type: 'CREDIT_GIVEN', amountPaise: 1 },
      key,
    );
    const bEntry2 = await createEntry(
      b.accessToken,
      { partyId: bParty.id, type: 'SUPPLIER_PAYMENT', amountPaise: 2 },
      key,
    );
    expect(aEntry.id).not.toBe(bEntry2.id);
  });
});
