import { NextRequest } from 'next/server';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { AppError } from '@/lib/errors';
import { handleRoute } from './handle-route';

const ctx = { params: Promise.resolve({}) };

function post(body: string) {
  return new NextRequest('http://localhost/api/test', { method: 'POST', body });
}

describe('handleRoute', () => {
  it('returns handler data as JSON', async () => {
    const route = handleRoute({}, () => ({ ok: true }));
    const res = await route(new NextRequest('http://localhost/api/test'), ctx);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  it('validates the body and returns 422 with issues', async () => {
    const route = handleRoute(
      { body: z.object({ amountPaise: z.number().int() }) },
      ({ body }) => body,
    );
    const res = await route(post(JSON.stringify({ amountPaise: 1.5 })), ctx);
    expect(res.status).toBe(422);
    const json = await res.json();
    expect(json.error.code).toBe('VALIDATION_ERROR');
    expect(json.error.details[0].path).toBe('amountPaise');
  });

  it('returns 400 for malformed JSON', async () => {
    const route = handleRoute({ body: z.object({}) }, () => null);
    const res = await route(post('{nope'), ctx);
    expect(res.status).toBe(400);
  });

  it('maps AppError to its status', async () => {
    const route = handleRoute({}, () => {
      throw new AppError('NOT_IMPLEMENTED');
    });
    const res = await route(new NextRequest('http://localhost/api/test'), ctx);
    expect(res.status).toBe(501);
    expect((await res.json()).error.code).toBe('NOT_IMPLEMENTED');
  });

  it('hides unexpected errors', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const route = handleRoute({}, () => {
      throw new Error('db password is hunter2');
    });
    const res = await route(new NextRequest('http://localhost/api/test'), ctx);
    expect(res.status).toBe(500);
    const text = await res.text();
    expect(text).not.toContain('hunter2');
    expect(text).not.toContain('at ');
  });
});
