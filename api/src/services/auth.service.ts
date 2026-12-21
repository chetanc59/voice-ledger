import type { AuthResponse, LoginBody, MeDto, RegisterBody } from '@voice-ledger/shared';
import type { Env } from '../config/env.js';
import { AppError } from '../lib/errors.js';
import { hashPassword, sha256, verifyAgainstDummy, verifyPassword } from '../lib/hash.js';
import { generateRefreshToken, signAccessToken } from '../lib/tokens.js';
import {
  PG,
  pgErrorCode,
  refreshTokenRepository,
  runInTransaction,
  shopRepository,
  userRepository,
  type UserRecord,
} from '../repositories/index.js';
import { toShopDto, toUserDto } from './mappers.js';

export interface IssuedSession {
  body: AuthResponse;
  /** Opaque refresh token for the httpOnly cookie. Never put it in a response body or log. */
  refreshToken: string;
  refreshExpiresAt: Date;
}

function refreshExpiry(env: Env): Date {
  return new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);
}

async function accessFor(user: UserRecord, env: Env): Promise<AuthResponse> {
  return {
    user: toUserDto(user),
    accessToken: await signAccessToken(
      { userId: user.id },
      env.JWT_ACCESS_SECRET,
      env.ACCESS_TOKEN_TTL_SECONDS,
    ),
    expiresIn: env.ACCESS_TOKEN_TTL_SECONDS,
  };
}

async function startSession(user: UserRecord, env: Env): Promise<IssuedSession> {
  const refreshToken = generateRefreshToken();
  const refreshExpiresAt = refreshExpiry(env);
  await refreshTokenRepository.create({
    userId: user.id,
    tokenHash: sha256(refreshToken),
    expiresAt: refreshExpiresAt,
  });
  return { body: await accessFor(user, env), refreshToken, refreshExpiresAt };
}

export const authService = {
  async register(input: RegisterBody, env: Env): Promise<IssuedSession> {
    const passwordHash = await hashPassword(input.password);
    let user: UserRecord;
    try {
      user = await userRepository.create({ email: input.email, passwordHash });
    } catch (error) {
      if (pgErrorCode(error) === PG.uniqueViolation) throw new AppError('EMAIL_TAKEN');
      throw error;
    }
    return startSession(user, env);
  },

  async login(input: LoginBody, env: Env): Promise<IssuedSession> {
    const user = await userRepository.findByEmail(input.email);
    const valid = user
      ? await verifyPassword(user.passwordHash, input.password)
      : await verifyAgainstDummy(input.password);
    if (!user || !valid) throw new AppError('INVALID_CREDENTIALS');
    return startSession(user, env);
  },

  /**
   * Rotates the refresh token: the presented one is revoked and a new one issued.
   * Presenting an already-revoked token revokes every session of that user.
   */
  async refresh(presentedToken: string | undefined, env: Env): Promise<IssuedSession> {
    if (!presentedToken) throw new AppError('UNAUTHORIZED', 'No refresh token.');
    const refreshToken = generateRefreshToken();
    const refreshExpiresAt = refreshExpiry(env);

    const result = await runInTransaction((tx) =>
      refreshTokenRepository.rotate(
        sha256(presentedToken),
        { tokenHash: sha256(refreshToken), expiresAt: refreshExpiresAt },
        tx,
      ),
    );

    if (result.status === 'reused') {
      await refreshTokenRepository.revokeAllForUser(result.userId);
      throw new AppError('UNAUTHORIZED', 'This session is no longer valid. Please sign in again.');
    }
    if (result.status === 'invalid') {
      throw new AppError('UNAUTHORIZED', 'Your session has expired. Please sign in again.');
    }

    const user = await userRepository.findById(result.userId);
    if (!user) throw new AppError('UNAUTHORIZED');
    return { body: await accessFor(user, env), refreshToken, refreshExpiresAt };
  },

  async logout(presentedToken: string | undefined): Promise<void> {
    if (presentedToken) await refreshTokenRepository.revoke(sha256(presentedToken));
  },

  async me(userId: string): Promise<MeDto> {
    const user = await userRepository.findById(userId);
    if (!user) throw new AppError('UNAUTHORIZED');
    const shop = await shopRepository.findByOwnerId(userId);
    return { user: toUserDto(user), shop: shop ? toShopDto(shop) : null };
  },
};
