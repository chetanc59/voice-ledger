import { defaultDb, type Db } from './db.js';

/** Refresh tokens belong to a user, not a shop. Only SHA-256 hashes are stored. */
export type RotateResult =
  | { status: 'rotated'; userId: string }
  | { status: 'reused'; userId: string }
  | { status: 'invalid' };

export const refreshTokenRepository = {
  async create(
    data: { userId: string; tokenHash: string; expiresAt: Date },
    db: Db = defaultDb(),
  ): Promise<void> {
    await db.refreshToken.create({ data });
  },

  /**
   * Atomically revokes the presented token (if it is live) and stores its replacement.
   * Uses one UPDATE ... RETURNING so two concurrent refreshes cannot both succeed.
   * A token that exists but is already revoked means it was stolen or replayed: every token
   * of that user is revoked ("reuse detection").
   */
  async rotate(
    oldHash: string,
    replacement: { tokenHash: string; expiresAt: Date },
    db: Db,
  ): Promise<RotateResult> {
    const revoked = await db.$queryRaw<{ user_id: string }[]>`
      UPDATE refresh_tokens
         SET revoked_at = now()
       WHERE token_hash = ${oldHash}
         AND revoked_at IS NULL
         AND expires_at > now()
      RETURNING user_id`;

    const row = revoked[0];
    if (row) {
      await db.refreshToken.create({
        data: {
          userId: row.user_id,
          tokenHash: replacement.tokenHash,
          expiresAt: replacement.expiresAt,
        },
      });
      return { status: 'rotated', userId: row.user_id };
    }

    const existing = await db.refreshToken.findUnique({
      where: { tokenHash: oldHash },
      select: { userId: true, revokedAt: true },
    });
    if (existing?.revokedAt) return { status: 'reused', userId: existing.userId };
    return { status: 'invalid' };
  },

  async revoke(tokenHash: string, db: Db = defaultDb()): Promise<void> {
    await db.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  },

  async revokeAllForUser(userId: string, db: Db = defaultDb()): Promise<void> {
    await db.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  },
};
