import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  bearer,
  createParty,
  createUserAndShop,
  db,
  testApp,
  type TestUserWithShop,
} from './helpers.js';

describe('POST /entries idempotency', () => {
  let owner: TestUserWithShop;
  let partyId: string;

  beforeEach(async () => {
    owner = await createUserAndShop();
    partyId = (await createParty(owner.accessToken, { name: 'Ramesh', kind: 'CUSTOMER' })).id;
  });

  const post = (key: string | undefined, body: object) => {
    const req = request(testApp()).post('/api/entries').set(bearer(owner.accessToken));
    return (key ? req.set('Idempotency-Key', key) : req).send(body);
  };
  const body = () => ({ partyId, type: 'CREDIT_GIVEN', amountPaise: 50_000, note: 'Atta 10kg' });

  it('requires the Idempotency-Key header', async () => {
    const res = await post(undefined, body()).expect(422);
    expect(res.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: 'headers.idempotency-key' })]),
    );
  });

  it('the same key sent twice creates exactly one entry; the retry gets 200 and the original', async () => {
    const key = randomUUID();
    const first = await post(key, body()).expect(201);
    const second = await post(key, body()).expect(200);
    expect(second.body).toEqual(first.body);
    expect(await db().ledgerEntry.count()).toBe(1);
  });

  it('the same key sent concurrently creates exactly one entry', async () => {
    const key = randomUUID();
    const responses = await Promise.all(Array.from({ length: 5 }, () => post(key, body())));
    const statuses = responses.map((r) => r.status).sort();
    expect(statuses).toEqual([200, 200, 200, 200, 201]);
    const ids = new Set(responses.map((r) => r.body.id));
    expect(ids.size).toBe(1);
    expect(await db().ledgerEntry.count()).toBe(1);
  });

  it('reusing a key with a different body is rejected (422) and creates nothing new', async () => {
    const key = randomUUID();
    await post(key, body()).expect(201);
    const res = await post(key, { ...body(), amountPaise: 99_999 }).expect(422);
    expect(res.body.error.code).toBe('IDEMPOTENCY_KEY_MISMATCH');
    expect(await db().ledgerEntry.count()).toBe(1);
  });

  it('different keys create different entries', async () => {
    await post(randomUUID(), body()).expect(201);
    await post(randomUUID(), body()).expect(201);
    expect(await db().ledgerEntry.count()).toBe(2);
  });
});
