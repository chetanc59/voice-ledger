import { AppError } from '@voice-ledger/shared';
import { describe, expect, it, vi } from 'vitest';
import { createApiClient, toAppError } from './api-client';

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const session = {
  user: { id: 'u', email: 'a@b.co', createdAt: '' },
  accessToken: 'tok-1',
  expiresIn: 900,
};

describe('api client', () => {
  it('sends JSON with credentials and the bearer token after login', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json(200, session))
      .mockResolvedValueOnce(json(200, { user: session.user, shop: null }));
    const api = createApiClient({ fetch: fetchMock });

    await api.auth.login({ email: 'a@b.co', password: 'secret123' });
    const me = await api.me();

    expect(me.shop).toBeNull();
    const [loginUrl, loginInit] = fetchMock.mock.calls[0]!;
    expect(loginUrl).toBe('/api/auth/login');
    expect(loginInit).toMatchObject({ method: 'POST', credentials: 'include' });
    expect((loginInit!.headers as Record<string, string>).Authorization).toBeUndefined();
    const [meUrl, meInit] = fetchMock.mock.calls[1]!;
    expect(meUrl).toBe('/api/me');
    expect((meInit!.headers as Record<string, string>).Authorization).toBe('Bearer tok-1');
  });

  it('refreshes once on 401 and retries the request', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json(200, session)) // initial refresh (no token yet)
      .mockResolvedValueOnce(json(401, { error: { code: 'UNAUTHORIZED', message: 'expired' } }))
      .mockResolvedValueOnce(json(200, { ...session, accessToken: 'tok-2' }))
      .mockResolvedValueOnce(
        json(200, { totalReceivablePaise: 1, totalPayablePaise: 0, topParties: [] }),
      );
    const api = createApiClient({ fetch: fetchMock });

    const summary = await api.summary();
    expect(summary.totalReceivablePaise).toBe(1);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      '/api/auth/refresh',
      '/api/summary',
      '/api/auth/refresh',
      '/api/summary',
    ]);
    expect((fetchMock.mock.calls[3]![1]!.headers as Record<string, string>).Authorization).toBe(
      'Bearer tok-2',
    );
  });

  it('concurrent calls share a single refresh', async () => {
    const fetchMock = vi.fn<typeof fetch>(async (url) =>
      url === '/api/auth/refresh' ? json(200, session) : json(200, { parties: [] }),
    );
    const api = createApiClient({ fetch: fetchMock });
    await Promise.all([api.parties.list(), api.parties.list(), api.parties.list()]);
    expect(fetchMock.mock.calls.filter(([url]) => url === '/api/auth/refresh')).toHaveLength(1);
  });

  it('maps API errors to AppError with code, message, details and status', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
      json(422, {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'bad',
          details: [{ path: 'body.email', message: 'x' }],
        },
      }),
    );
    const api = createApiClient({ fetch: fetchMock });
    const error = await api.auth.register({ email: 'x', password: 'y' }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AppError);
    expect(error).toMatchObject({ code: 'VALIDATION_ERROR', message: 'bad', status: 422 });
    expect((error as AppError).details).toEqual([{ path: 'body.email', message: 'x' }]);
  });

  it('turns a failed refresh into UNAUTHORIZED', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(json(401, { error: { code: 'UNAUTHORIZED', message: 'no session' } }));
    const api = createApiClient({ fetch: fetchMock });
    await expect(api.me()).rejects.toMatchObject({ code: 'UNAUTHORIZED', status: 401 });
  });

  it('maps non-JSON and network failures', async () => {
    expect(await toAppError(new Response('<html>502</html>', { status: 502 }))).toMatchObject({
      code: 'UPSTREAM_ERROR',
      status: 502,
    });
    const api = createApiClient({
      fetch: vi.fn<typeof fetch>().mockRejectedValue(new TypeError('offline')),
    });
    await expect(api.health()).rejects.toMatchObject({ code: 'UPSTREAM_ERROR' });
  });

  it('sends an Idempotency-Key with new entries and query params for statements', async () => {
    const fetchMock = vi.fn<typeof fetch>(async (url) =>
      url === '/api/auth/refresh' ? json(200, session) : json(201, {}),
    );
    const api = createApiClient({ fetch: fetchMock });
    await api.entries.create(
      { partyId: 'p', type: 'CREDIT_GIVEN', amountPaise: 100, source: 'TYPED' },
      'key-12345678',
    );
    await api.parties.statement('p 1', { from: '2026-01-01' });
    const entryCall = fetchMock.mock.calls.find(([url]) => url === '/api/entries')!;
    expect((entryCall[1]!.headers as Record<string, string>)['Idempotency-Key']).toBe(
      'key-12345678',
    );
    expect(fetchMock.mock.calls.map(([url]) => url)).toContain(
      '/api/parties/p%201/entries?from=2026-01-01',
    );
  });
});
