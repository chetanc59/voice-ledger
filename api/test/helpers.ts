import { randomUUID } from 'node:crypto';
import type { AuthResponse, EntryDto, PartyDto, ShopDto } from '@voice-ledger/shared';
import type { Express } from 'express';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { getPrisma } from '../src/db/prisma.js';

/**
 * Test helpers. Tests may use the Prisma client directly for setup and for raw SQL checks
 * (append-only trigger etc.); application code may not (see test/unit/architecture.test.ts).
 */

let cachedApp: Express | undefined;
export function testApp(): Express {
  cachedApp ??= createApp();
  return cachedApp;
}

export function db() {
  return getPrisma();
}

/** Empties every table. Uses the same explicit purge flag the append-only trigger accepts. */
export async function truncateAll(): Promise<void> {
  await getPrisma().$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('voice_ledger.allow_shop_purge', 'on', true)`;
    await tx.$executeRawUnsafe(
      'TRUNCATE voice_events, ledger_entries, parties, shops, refresh_tokens, users RESTART IDENTITY CASCADE',
    );
  });
}

export const PASSWORD = 'correct horse battery staple';

export interface TestUser {
  email: string;
  password: string;
  accessToken: string;
  /** supertest agent holding the refresh cookie */
  agent: ReturnType<typeof request.agent>;
  user: AuthResponse['user'];
}

export interface TestUserWithShop extends TestUser {
  shop: ShopDto;
}

export function bearer(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

/** Registers a new user through the API. */
export async function registerUser(email = `user-${randomUUID()}@example.com`): Promise<TestUser> {
  const agent = request.agent(testApp());
  const res = await agent
    .post('/api/auth/register')
    .send({ email, password: PASSWORD })
    .expect(201);
  const body = res.body as AuthResponse;
  return { email, password: PASSWORD, accessToken: body.accessToken, agent, user: body.user };
}

/** Registers a user and creates their shop. */
export async function createUserAndShop(
  shopName = 'Sharma General Store',
): Promise<TestUserWithShop> {
  const user = await registerUser();
  const res = await request(testApp())
    .post('/api/shop')
    .set(bearer(user.accessToken))
    .send({ name: shopName, language: 'HI' })
    .expect(201);
  return { ...user, shop: res.body as ShopDto };
}

/** Logs in with email/password and returns an agent that holds the refresh cookie. */
export async function loginAgent(email: string, password = PASSWORD) {
  const agent = request.agent(testApp());
  const res = await agent.post('/api/auth/login').send({ email, password }).expect(200);
  return { agent, accessToken: (res.body as AuthResponse).accessToken };
}

export async function createParty(
  token: string,
  body: { name: string; kind: 'CUSTOMER' | 'SUPPLIER'; nameVariants?: string[]; phone?: string },
): Promise<PartyDto> {
  const res = await request(testApp())
    .post('/api/parties')
    .set(bearer(token))
    .send(body)
    .expect(201);
  return res.body as PartyDto;
}

export async function createEntry(
  token: string,
  body: { partyId: string; type: string; amountPaise: number; note?: string; entryDate?: string },
  idempotencyKey: string = randomUUID(),
): Promise<EntryDto> {
  const res = await request(testApp())
    .post('/api/entries')
    .set(bearer(token))
    .set('Idempotency-Key', idempotencyKey)
    .send(body)
    .expect(201);
  return res.body as EntryDto;
}

/** Reads the refresh cookie value from a Set-Cookie header. */
export function refreshCookieFrom(setCookie: string[] | string | undefined): string | undefined {
  const list = Array.isArray(setCookie) ? setCookie : setCookie ? [setCookie] : [];
  const cookie = list.find((c) => c.startsWith('vl_refresh='));
  return cookie?.split(';')[0]?.slice('vl_refresh='.length) || undefined;
}
