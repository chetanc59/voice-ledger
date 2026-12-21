import type { ShopDto } from '@voice-ledger/shared';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import {
  bearer,
  createEntry,
  createParty,
  createUserAndShop,
  registerUser,
  testApp,
} from './helpers.js';

describe('health', () => {
  it('GET /api/health checks the database', async () => {
    const res = await request(testApp()).get('/api/health').expect(200);
    expect(res.body).toEqual({ ok: true, db: 'up' });
    expect(res.headers['x-request-id']).toBeTruthy();
  });
});

describe('shop', () => {
  it('a new user has no shop; tenant routes ask for one; the shop can be created once', async () => {
    const user = await registerUser();
    const auth = bearer(user.accessToken);

    await request(testApp()).get('/api/shop').set(auth).expect(404);
    const blocked = await request(testApp()).get('/api/parties').set(auth).expect(409);
    expect(blocked.body.error.code).toBe('SHOP_REQUIRED');

    const created = await request(testApp())
      .post('/api/shop')
      .set(auth)
      .send({ name: '  Gupta Kirana  ' })
      .expect(201);
    expect(created.body as ShopDto).toMatchObject({ name: 'Gupta Kirana', language: 'HI' });

    const again = await request(testApp())
      .post('/api/shop')
      .set(auth)
      .send({ name: 'Second' })
      .expect(409);
    expect(again.body.error.code).toBe('SHOP_EXISTS');

    const me = await request(testApp()).get('/api/me').set(auth).expect(200);
    expect(me.body.shop.id).toBe(created.body.id);
  });
});

describe('parties', () => {
  it('creates, reads, updates and lists parties', async () => {
    const owner = await createUserAndShop();
    const auth = bearer(owner.accessToken);
    const party = await createParty(owner.accessToken, {
      name: 'Ramesh Kumar',
      kind: 'CUSTOMER',
      phone: '98765 43210',
      nameVariants: ['Ramesh bhai', 'रमेश', 'Ramesh bhai'],
    });
    expect(party).toMatchObject({
      phone: '+919876543210',
      nameVariants: ['Ramesh bhai', 'रमेश'],
      balancePaise: 0,
    });

    const updated = await request(testApp())
      .patch(`/api/parties/${party.id}`)
      .set(auth)
      .send({ name: 'Ramesh K.', phone: null })
      .expect(200);
    expect(updated.body).toMatchObject({ name: 'Ramesh K.', phone: null, kind: 'CUSTOMER' });

    await createParty(owner.accessToken, { name: 'anil', kind: 'SUPPLIER' });
    const list = await request(testApp()).get('/api/parties').set(auth).expect(200);
    expect(list.body.parties.map((p: { name: string }) => p.name)).toEqual(['anil', 'Ramesh K.']);
  });

  it('search uses trigram similarity on names and variants and returns at most 10', async () => {
    const owner = await createUserAndShop();
    const auth = bearer(owner.accessToken);
    await createParty(owner.accessToken, {
      name: 'Ramesh Kumar',
      kind: 'CUSTOMER',
      nameVariants: ['रमेश'],
    });
    await createParty(owner.accessToken, { name: 'Suresh Traders', kind: 'SUPPLIER' });
    await createParty(owner.accessToken, {
      name: 'Mahesh',
      kind: 'CUSTOMER',
      nameVariants: ['Pappu'],
    });
    for (let i = 0; i < 12; i++)
      await createParty(owner.accessToken, { name: `Rameshwar ${i}`, kind: 'CUSTOMER' });

    const search = async (q: string) =>
      (await request(testApp()).get('/api/parties').query({ search: q }).set(auth).expect(200)).body
        .parties as {
        name: string;
      }[];

    const exact = await search('Ramesh Kumar');
    expect(exact[0]?.name).toBe('Ramesh Kumar');
    expect(exact.length).toBeLessThanOrEqual(10);

    expect((await search('Rmesh Kumar'))[0]?.name).toBe('Ramesh Kumar'); // typo
    expect((await search('pappu')).map((p) => p.name)).toEqual(['Mahesh']); // variant
    expect((await search('रमेश')).map((p) => p.name)).toContain('Ramesh Kumar'); // Devanagari variant
    expect(await search('zzzzqqq')).toEqual([]);
    expect(await search('%')).toEqual([]); // LIKE wildcards are matched literally
  });
});

describe('summary and voice', () => {
  it('summary totals receivable and payable', async () => {
    const owner = await createUserAndShop();
    const customer = await createParty(owner.accessToken, { name: 'Ramesh', kind: 'CUSTOMER' });
    const supplier = await createParty(owner.accessToken, { name: 'Wholesaler', kind: 'SUPPLIER' });
    await createEntry(owner.accessToken, {
      partyId: customer.id,
      type: 'CREDIT_GIVEN',
      amountPaise: 50_000,
    });
    await createEntry(owner.accessToken, {
      partyId: supplier.id,
      type: 'SUPPLIER_PURCHASE',
      amountPaise: 200_000,
    });
    await createEntry(owner.accessToken, {
      partyId: supplier.id,
      type: 'SUPPLIER_PAYMENT',
      amountPaise: 50_000,
    });

    const res = await request(testApp())
      .get('/api/summary')
      .set(bearer(owner.accessToken))
      .expect(200);
    expect(res.body).toMatchObject({ totalReceivablePaise: 50_000, totalPayablePaise: 150_000 });
    expect(res.body.topParties.map((p: { name: string }) => p.name)).toEqual([
      'Wholesaler',
      'Ramesh',
    ]);
  });

  it('POST /api/voice is 501 NOT_IMPLEMENTED', async () => {
    const owner = await createUserAndShop();
    const res = await request(testApp())
      .post('/api/voice')
      .set(bearer(owner.accessToken))
      .expect(501);
    expect(res.body.error.code).toBe('NOT_IMPLEMENTED');
  });
});
