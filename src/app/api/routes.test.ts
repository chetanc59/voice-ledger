import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { POST as postEntry, GET as getEntries } from './entries/route';
import { GET as health } from './health/route';
import { GET as getVoice, POST as postVoice } from './voice/route';

const ctx = { params: Promise.resolve({}) };
const req = (url: string, init?: ConstructorParameters<typeof NextRequest>[1]) =>
  new NextRequest(`http://localhost${url}`, init);

describe('API placeholders', () => {
  it('GET /api/health returns { ok: true }', async () => {
    const res = await health(req('/api/health'), ctx);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  it('/api/voice returns 501 JSON', async () => {
    for (const res of [
      await getVoice(req('/api/voice'), ctx),
      await postVoice(req('/api/voice', { method: 'POST' }), ctx),
    ]) {
      expect(res.status).toBe(501);
      expect((await res.json()).error.code).toBe('NOT_IMPLEMENTED');
    }
  });

  it('/api/entries returns 501 JSON for a valid body and 422 for an invalid one', async () => {
    expect((await getEntries(req('/api/entries'), ctx)).status).toBe(501);

    const valid = {
      kind: 'credit_given',
      partyId: null,
      partyName: 'Ramesh',
      amountPaise: 50_000,
    };
    const ok = await postEntry(
      req('/api/entries', { method: 'POST', body: JSON.stringify(valid) }),
      ctx,
    );
    expect(ok.status).toBe(501);

    const bad = await postEntry(
      req('/api/entries', {
        method: 'POST',
        body: JSON.stringify({ ...valid, amountPaise: 10.5 }),
      }),
      ctx,
    );
    expect(bad.status).toBe(422);
  });
});
