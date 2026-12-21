import { randomBytes } from 'node:crypto';
import { SignJWT, errors as joseErrors, jwtVerify } from 'jose';
import { AppError } from './errors.js';

const ISSUER = 'voice-ledger-api';
const AUDIENCE = 'voice-ledger';
const ALGORITHM = 'HS256';

export interface AccessTokenClaims {
  userId: string;
}

function key(secret: string): Uint8Array {
  return new TextEncoder().encode(secret);
}

/** Short-lived JWT (default 15 minutes). Sent as `Authorization: Bearer`. */
export async function signAccessToken(
  claims: AccessTokenClaims,
  secret: string,
  ttlSeconds: number,
): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: ALGORITHM, typ: 'JWT' })
    .setSubject(claims.userId)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${ttlSeconds}s`)
    .sign(key(secret));
}

export async function verifyAccessToken(token: string, secret: string): Promise<AccessTokenClaims> {
  try {
    const { payload } = await jwtVerify(token, key(secret), {
      issuer: ISSUER,
      audience: AUDIENCE,
      algorithms: [ALGORITHM],
    });
    if (!payload.sub) throw new AppError('UNAUTHORIZED');
    return { userId: payload.sub };
  } catch (error) {
    const expired = error instanceof joseErrors.JWTExpired;
    throw new AppError(
      'UNAUTHORIZED',
      expired ? 'Your session has expired.' : 'Invalid access token.',
    );
  }
}

/** Opaque, high-entropy refresh token (256 bits). Only its SHA-256 is stored. */
export function generateRefreshToken(): string {
  return randomBytes(32).toString('base64url');
}
