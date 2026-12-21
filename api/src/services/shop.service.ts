import type { CreateShopBody, ShopDto } from '@voice-ledger/shared';
import { AppError } from '../lib/errors.js';
import {
  PG,
  pgErrorCode,
  runInTransaction,
  shopRepository,
  type ShopRecord,
} from '../repositories/index.js';
import { toShopDto } from './mappers.js';

export const shopService = {
  findForUser(userId: string): Promise<ShopRecord | null> {
    return shopRepository.findByOwnerId(userId);
  },

  async getForUser(userId: string): Promise<ShopDto> {
    const shop = await shopRepository.findByOwnerId(userId);
    if (!shop) throw new AppError('NOT_FOUND', 'You have not created a shop yet.');
    return toShopDto(shop);
  },

  async create(userId: string, input: CreateShopBody): Promise<ShopDto> {
    try {
      return toShopDto(await shopRepository.create(userId, input));
    } catch (error) {
      if (pgErrorCode(error) === PG.uniqueViolation) throw new AppError('SHOP_EXISTS');
      throw error;
    }
  },

  /**
   * ADMIN PATH ONLY (scripts/purge-shop.ts). Permanently deletes a shop and all its data.
   * Not reachable over HTTP.
   */
  async purge(shopId: string): Promise<boolean> {
    return runInTransaction((tx) => shopRepository.purge(shopId, tx));
  },
};
