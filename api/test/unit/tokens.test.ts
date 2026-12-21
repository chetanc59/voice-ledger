import { SignJWT } from 'jose';
import { describe, expect, it } from 'vitest';
import { hashPassword, sha256, verifyPassword } from '../../src/lib/hash.js';
import { generateRefreshToken, signAccessToken, verifyAccessToken } from '../../src/lib/tokens.js';

const SECRET = 'unit-test-secret-that-is-longer-than-32-chars';

describe('access tokens', () => {
  it('round-trips the user id', async () => {
    const token = await signAccessToken({ userId: 'u-1' }, SECRET, 900);
    await expect(verifyAccessToken(token, SECRET)).resolves.toEqual({ userId: 'u-1' });
  });

  it('rejects a wrong secret, an expired token and alg=none tricks', async () => {
    const token = await signAccessToken({ userId: 'u-1' }, SECRET, 900);
    await expect(verifyAccessToken(token, `${SECRET}-other`)).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
    });

    const expired = await new SignJWT({})
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject('u-1')
      .setIssuer('voice-ledger-api')
      .setAudience('voice-ledger')
      .setExpirationTime(Math.floor(Date.now() / 1000) - 10)
      .sign(new TextEncoder().encode(SECRET));
    await expect(verifyAccessToken(expired, SECRET)).rejects.toThrow(/expired/);

    const [, payload] = token.split('.');
    const unsigned = `${Buffer.from('{"alg":"none"}').toString('base64url')}.${payload}.`;
    await expect(verifyAccessToken(unsigned, SECRET)).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
    });
  });
});

describe('refresh tokens and hashing', () => {
  it('generates 256-bit random tokens and hashes them with sha256', () => {
    const a = generateRefreshToken();
    expect(Buffer.from(a, 'base64url')).toHaveLength(32);
    expect(a).not.toBe(generateRefreshToken());
    expect(sha256(a)).toMatch(/^[0-9a-f]{64}$/);
  });

  it('hashes passwords with argon2id', async () => {
    const hash = await hashPassword('correct horse battery staple');
    expect(hash).toMatch(/^\$argon2id\$/);
    expect(await verifyPassword(hash, 'correct horse battery staple')).toBe(true);
    expect(await verifyPassword(hash, 'wrong')).toBe(false);
    expect(await verifyPassword('not-a-hash', 'x')).toBe(false);
  });
});
