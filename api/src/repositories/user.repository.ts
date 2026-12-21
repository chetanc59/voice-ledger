import { defaultDb, type Db } from './db.js';

/**
 * Users are not tenant data (a user owns a shop), so these methods are keyed by user id or
 * email, never by shop.
 */
export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  createdAt: Date;
}

export const userRepository = {
  async findByEmail(email: string, db: Db = defaultDb()): Promise<UserRecord | null> {
    return db.user.findUnique({ where: { email } });
  },

  async findById(userId: string, db: Db = defaultDb()): Promise<UserRecord | null> {
    return db.user.findUnique({ where: { id: userId } });
  },

  async create(
    data: { email: string; passwordHash: string },
    db: Db = defaultDb(),
  ): Promise<UserRecord> {
    return db.user.create({ data });
  },
};
