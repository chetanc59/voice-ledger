import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { parseEnv } from '../../src/config/env.js';

/** HTTP behaviour that is decided before any SQL runs. The DB URL points at a closed port. */
const env = parseEnv({
  ...process.env,
  RATE_LIMIT_AUTH_MAX: '3',
  CORS_ORIGINS: 'https://allowed.example',
});
const app = createApp(env);

describe('app (no database)', () => {
  it('health reports 503 with the standard error shape when the database is down', async () => {
    const res = await request(app).get('/api/health').expect(503);
    expect(res.body).toEqual({
      error: {
        code: 'SERVICE_UNAVAILABLE',
        message: 'Database is unreachable.',
        details: { db: 'down' },
      },
    });
  });

  it('protected routes need a bearer token', async () => {
    for (const [method, url] of [
      ['get', '/api/me'],
      ['get', '/api/parties'],
      ['post', '/api/entries'],
      ['get', '/api/summary'],
      ['post', '/api/voice'],
      ['post', '/api/shop'],
      ['post', '/api/auth/logout'],
    ] as const) {
      const res = await request(app)[method](url).expect(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    }
  });

  it('sets security headers, a request id and no x-powered-by', async () => {
    const res = await request(app).get('/api/nope').expect(404);
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-request-id']).toMatch(/[0-9a-f-]{36}/);
    const echoed = await request(app).get('/api/nope').set('x-request-id', 'req-12345678');
    expect(echoed.headers['x-request-id']).toBe('req-12345678');
  });

  it('CORS allows only allowlisted origins', async () => {
    const allowed = await request(app)
      .options('/api/health')
      .set('Origin', 'https://allowed.example');
    expect(allowed.headers['access-control-allow-origin']).toBe('https://allowed.example');
    expect(allowed.headers['access-control-allow-credentials']).toBe('true');
    const denied = await request(app).options('/api/health').set('Origin', 'https://evil.example');
    expect(denied.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('rejects bodies over 100kb with 413', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'a@b.co', password: 'x'.repeat(200_000) })
      .expect(413);
    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('rate-limits auth routes strictly (429 after the limit)', async () => {
    const limited = createApp(env);
    const statuses: number[] = [];
    for (let i = 0; i < 5; i++) {
      const res = await request(limited).post('/api/auth/register').send({});
      statuses.push(res.status);
    }
    expect(statuses).toEqual([422, 422, 422, 429, 429]);
    const res = await request(limited).post('/api/auth/register').send({});
    expect(res.body.error.code).toBe('RATE_LIMITED');
  });
});
