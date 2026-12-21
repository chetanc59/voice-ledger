import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { bearer, createUserAndShop, testApp } from './helpers.js';

function paths(body: { error: { details?: { path: string }[] } }): string[] {
  return (body.error.details ?? []).map((d) => d.path);
}

describe('validation', () => {
  it('malformed JSON is 400 with the standard error shape', async () => {
    const res = await request(testApp())
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send('{"email": ')
      .expect(400);
    expect(res.body).toEqual({ error: { code: 'BAD_REQUEST', message: expect.any(String) } });
  });

  it('a body with several problems lists every one of them', async () => {
    const res = await request(testApp())
      .post('/api/auth/register')
      .send({ email: 'not-an-email', password: 'short', extra: true })
      .expect(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(paths(res.body)).toEqual(expect.arrayContaining(['body.email', 'body.password']));
    for (const detail of res.body.error.details) expect(detail.message).toEqual(expect.any(String));
  });

  it('validates params, query, headers and body of tenant routes', async () => {
    const owner = await createUserAndShop();
    const auth = bearer(owner.accessToken);

    const badId = await request(testApp()).get('/api/parties/not-a-uuid').set(auth).expect(422);
    expect(paths(badId.body)).toEqual(['params.id']);

    const badRange = await request(testApp())
      .get(`/api/parties/${randomUUID()}/entries`)
      .query({ from: '2026-12-31', to: '2026-01-01' })
      .set(auth)
      .expect(422);
    expect(paths(badRange.body)).toEqual(['query.from']);

    const badParty = await request(testApp())
      .post('/api/parties')
      .set(auth)
      .send({ name: '', kind: 'FRIEND', phone: '123' })
      .expect(422);
    expect(paths(badParty.body)).toEqual(
      expect.arrayContaining(['body.name', 'body.kind', 'body.phone']),
    );

    const badEntry = await request(testApp())
      .post('/api/entries')
      .set(auth)
      .set('Idempotency-Key', 'no')
      .send({ partyId: 'x', type: 'GIFT', amountPaise: 1, entryDate: '31/12/2026' })
      .expect(422);
    expect(paths(badEntry.body)).toEqual(
      expect.arrayContaining([
        'headers.idempotency-key',
        'body.partyId',
        'body.type',
        'body.entryDate',
      ]),
    );

    const kindChange = await request(testApp())
      .patch(`/api/parties/${randomUUID()}`)
      .set(auth)
      .send({ kind: 'SUPPLIER' })
      .expect(422);
    expect(kindChange.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('unknown routes are 404 JSON, and errors never include stack traces', async () => {
    const res = await request(testApp()).get('/api/nope').expect(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
    expect(JSON.stringify(res.body)).not.toMatch(/at \w+ \(|\.ts:\d+/);
  });
});
