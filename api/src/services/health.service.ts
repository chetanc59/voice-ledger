import { AppError } from '../lib/errors.js';
import { healthRepository } from '../repositories/index.js';

const DB_TIMEOUT_MS = 3_000;

export const healthService = {
  /** Checks the database with SELECT 1. Throws SERVICE_UNAVAILABLE (503) if it is down. */
  async check(): Promise<{ ok: true; db: 'up' }> {
    let timer: NodeJS.Timeout | undefined;
    try {
      await Promise.race([
        healthRepository.ping(),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('database ping timed out')), DB_TIMEOUT_MS);
        }),
      ]);
      return { ok: true, db: 'up' };
    } catch (cause) {
      throw new AppError('SERVICE_UNAVAILABLE', 'Database is unreachable.', {
        details: { db: 'down' },
        cause,
      });
    } finally {
      clearTimeout(timer);
    }
  },
};
