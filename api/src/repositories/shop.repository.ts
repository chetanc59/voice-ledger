import type { ShopLanguage } from '@voice-ledger/shared';
import { defaultDb, type Db } from './db.js';

export interface ShopRecord {
  id: string;
  ownerId: string;
  name: string;
  language: ShopLanguage;
  createdAt: Date;
}

/**
 * The shop table is the tenant root. `findByOwnerId` is how a user is resolved to their
 * shopId; every other tenant query then filters by that shopId.
 */
export const shopRepository = {
  async findByOwnerId(ownerId: string, db: Db = defaultDb()): Promise<ShopRecord | null> {
    return db.shop.findUnique({ where: { ownerId } });
  },

  async create(
    ownerId: string,
    data: { name: string; language: ShopLanguage },
    db: Db = defaultDb(),
  ): Promise<ShopRecord> {
    return db.shop.create({ data: { ownerId, ...data } });
  },

  /**
   * ADMIN ONLY (scripts/purge-shop.ts). Deletes a shop and, through ON DELETE CASCADE, all its
   * parties, ledger entries and voice events. The append-only trigger on ledger_entries allows
   * these cascaded deletes only inside a transaction that sets voice_ledger.allow_shop_purge.
   * Returns false if the shop does not exist.
   */
  async purge(shopId: string, db: Db): Promise<boolean> {
    await db.$executeRaw`SELECT set_config('voice_ledger.allow_shop_purge', 'on', true)`;
    const deleted = await db.$executeRaw`DELETE FROM shops WHERE id = ${shopId}::uuid`;
    return deleted > 0;
  },
};
