import { defaultDb, type Db } from './db.js';

/** Not tenant data: a connectivity check only. */
export const healthRepository = {
  async ping(db: Db = defaultDb()): Promise<void> {
    await db.$queryRaw`SELECT 1`;
  },
};
