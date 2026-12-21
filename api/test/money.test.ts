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

describe('money validation on POST /entries', () => {
  let owner: TestUserWithShop;
  let partyId: string;

  beforeEach(async () => {
    owner = await createUserAndShop();
    partyId = (await createParty(owner.accessToken, { name: 'Ramesh', kind: 'CUSTOMER' })).id;
  });

  const post = (amountPaise: unknown) =>
    request(testApp())
      .post('/api/entries')
      .set(bearer(owner.accessToken))
      .set('Idempotency-Key', randomUUID())
      .send({ partyId, type: 'CREDIT_GIVEN', amountPaise });

  it.each([
    ['zero', 0],
    ['negative', -100],
    ['fractional paise', 10.5],
    ['above the ₹10 lakh cap', 100_000_001],
    ['a string', '500'],
    ['null', null],
    ['huge', Number.MAX_SAFE_INTEGER],
  ])('rejects %s with 422', async (_label, amount) => {
    const res = await post(amount).expect(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: 'body.amountPaise' })]),
    );
  });

  it('accepts 1 paisa and exactly the cap', async () => {
    await post(1).expect(201);
    await post(100_000_000).expect(201);
    expect(await db().ledgerEntry.count()).toBe(2);
  });

  it('rejects an entry type that does not fit the party kind', async () => {
    const res = await request(testApp())
      .post('/api/entries')
      .set(bearer(owner.accessToken))
      .set('Idempotency-Key', randomUUID())
      .send({ partyId, type: 'SUPPLIER_PURCHASE', amountPaise: 100 })
      .expect(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
