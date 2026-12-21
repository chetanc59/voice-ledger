import type { AuthResponse, MeDto } from '@voice-ledger/shared';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import {
  PASSWORD,
  bearer,
  db,
  loginAgent,
  refreshCookieFrom,
  registerUser,
  testApp,
} from './helpers.js';

describe('auth', () => {
  it('registers, stores a hashed password and returns an access token + refresh cookie', async () => {
    const res = await request(testApp())
      .post('/api/auth/register')
      .send({ email: '  Ramesh@Example.com ', password: PASSWORD })
      .expect(201);

    const body = res.body as AuthResponse;
    expect(body.user.email).toBe('ramesh@example.com');
    expect(body.accessToken.split('.')).toHaveLength(3);
    expect(body.expiresIn).toBe(900);
    expect(JSON.stringify(body)).not.toContain(PASSWORD);

    const cookie = ([] as string[]).concat(res.headers['set-cookie'] ?? []).join(';');
    expect(cookie).toMatch(/vl_refresh=/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Path=\/api\/auth/);

    const stored = await db().user.findUniqueOrThrow({ where: { email: 'ramesh@example.com' } });
    expect(stored.passwordHash).toMatch(/^\$argon2id\$/);
    expect(stored.passwordHash).not.toContain(PASSWORD);
    const tokens = await db().refreshToken.findMany({ where: { userId: stored.id } });
    expect(tokens).toHaveLength(1);
    expect(tokens[0]?.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(tokens[0]?.tokenHash).not.toBe(refreshCookieFrom(res.headers['set-cookie']));
  });

  it('rejects a duplicate email with 409', async () => {
    const { email } = await registerUser();
    const res = await request(testApp())
      .post('/api/auth/register')
      .send({ email: email.toUpperCase(), password: PASSWORD })
      .expect(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('logs in with the right password and can call /me', async () => {
    const { email } = await registerUser();
    const { accessToken } = await loginAgent(email);
    const me = await request(testApp()).get('/api/me').set(bearer(accessToken)).expect(200);
    expect((me.body as MeDto).user.email).toBe(email);
    expect((me.body as MeDto).shop).toBeNull();
  });

  it('rejects a wrong password and an unknown email with the same 401', async () => {
    const { email } = await registerUser();
    const wrong = await request(testApp())
      .post('/api/auth/login')
      .send({ email, password: 'wrong password!' })
      .expect(401);
    const unknown = await request(testApp())
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'wrong password!' })
      .expect(401);
    expect(wrong.body).toEqual(unknown.body);
    expect(wrong.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(wrong.headers['set-cookie']).toBeUndefined();
  });

  it('requires a valid bearer token', async () => {
    await request(testApp()).get('/api/me').expect(401);
    await request(testApp()).get('/api/me').set(bearer('not.a.jwt')).expect(401);
    const res = await request(testApp())
      .get('/api/me')
      .set('Authorization', 'Basic abc')
      .expect(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('refresh rotates the token: new cookie, new access token, old token revoked', async () => {
    const register = await request(testApp())
      .post('/api/auth/register')
      .send({ email: 'rotate@example.com', password: PASSWORD })
      .expect(201);
    const original = refreshCookieFrom(register.headers['set-cookie']);
    expect(original).toBeDefined();

    const res = await request(testApp())
      .post('/api/auth/refresh')
      .set('Cookie', `vl_refresh=${original}`)
      .expect(200);
    const rotated = refreshCookieFrom(res.headers['set-cookie']);
    expect(rotated).toBeDefined();
    expect(rotated).not.toBe(original);
    expect((res.body as AuthResponse).accessToken).toBeTruthy();
    await request(testApp())
      .get('/api/me')
      .set(bearer((res.body as AuthResponse).accessToken))
      .expect(200);

    const tokens = await db().refreshToken.findMany({ orderBy: { createdAt: 'asc' } });
    expect(tokens).toHaveLength(2);
    expect(tokens[0]?.revokedAt).not.toBeNull();
    expect(tokens[1]?.revokedAt).toBeNull();
  });

  it('an agent keeps working across several rotations', async () => {
    const { agent } = await registerUser();
    await agent.post('/api/auth/refresh').expect(200);
    await agent.post('/api/auth/refresh').expect(200);
    await agent.post('/api/auth/refresh').expect(200);
  });

  it('a reused (already rotated) refresh token is rejected and revokes the whole session family', async () => {
    const register = await request(testApp())
      .post('/api/auth/register')
      .send({ email: 'reuse@example.com', password: PASSWORD })
      .expect(201);
    const original = refreshCookieFrom(register.headers['set-cookie']);

    const rotatedRes = await request(testApp())
      .post('/api/auth/refresh')
      .set('Cookie', `vl_refresh=${original}`)
      .expect(200);
    const rotated = refreshCookieFrom(rotatedRes.headers['set-cookie']);

    // Replay the original token (as an attacker who stole it would).
    const replay = await request(testApp())
      .post('/api/auth/refresh')
      .set('Cookie', `vl_refresh=${original}`)
      .expect(401);
    expect(replay.body.error.code).toBe('UNAUTHORIZED');

    // Reuse detection revoked every token of that user, including the legitimate new one.
    await request(testApp())
      .post('/api/auth/refresh')
      .set('Cookie', `vl_refresh=${rotated}`)
      .expect(401);
    const live = await db().refreshToken.count({ where: { revokedAt: null } });
    expect(live).toBe(0);
  });

  it('refresh without a cookie or with garbage is 401', async () => {
    await request(testApp()).post('/api/auth/refresh').expect(401);
    await request(testApp())
      .post('/api/auth/refresh')
      .set('Cookie', 'vl_refresh=garbage')
      .expect(401);
  });

  it('logout revokes the refresh token and clears the cookie', async () => {
    const { agent, accessToken } = await registerUser();
    const res = await agent.post('/api/auth/logout').set(bearer(accessToken)).expect(204);
    expect(([] as string[]).concat(res.headers['set-cookie'] ?? []).join(';')).toMatch(
      /vl_refresh=;/,
    );

    const live = await db().refreshToken.count({ where: { revokedAt: null } });
    expect(live).toBe(0);
    await agent.post('/api/auth/refresh').expect(401);
  });
});
