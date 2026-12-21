import type { RequestHandler } from 'express';
import type { Env } from '../config/env.js';
import { AppError } from '../lib/errors.js';
import { verifyAccessToken } from '../lib/tokens.js';
import { shopService } from '../services/shop.service.js';

/** Requires `Authorization: Bearer <access token>`; sets req.auth.userId. */
export function requireAuth(env: Env): RequestHandler {
  return async (req, _res, next) => {
    const header = req.get('authorization') ?? '';
    const [scheme, token] = header.split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token) {
      throw new AppError('UNAUTHORIZED');
    }
    req.auth = await verifyAccessToken(token, env.JWT_ACCESS_SECRET);
    next();
  };
}

/**
 * Resolves the authenticated user's shop and sets req.shop.id. Every tenant route uses this,
 * and every repository call takes req.shop.id: a client can never choose which shop it reads.
 */
export const requireShop: RequestHandler = async (req, _res, next) => {
  if (!req.auth) throw new AppError('UNAUTHORIZED');
  const shop = await shopService.findForUser(req.auth.userId);
  if (!shop) throw new AppError('SHOP_REQUIRED');
  req.shop = { id: shop.id };
  next();
};

/** For controllers: the shop id set by requireShop. */
export function shopIdOf(req: { shop?: { id: string } }): string {
  if (!req.shop) throw new AppError('SHOP_REQUIRED');
  return req.shop.id;
}

export function userIdOf(req: { auth?: { userId: string } }): string {
  if (!req.auth) throw new AppError('UNAUTHORIZED');
  return req.auth.userId;
}
