import type { CookieOptions, Request, RequestHandler, Response } from 'express';
import type { Env } from '../config/env.js';
import { userIdOf } from '../middleware/auth.js';
import { validated } from '../middleware/validate.js';
import { authService, type IssuedSession } from '../services/auth.service.js';
import { schemas } from './schemas.js';

export const REFRESH_COOKIE = 'vl_refresh';
/** The browser sends the refresh cookie only to /api/auth/* (refresh and logout). */
export const REFRESH_COOKIE_PATH = '/api/auth';

function cookieOptions(env: Env): CookieOptions {
  return { httpOnly: true, secure: env.COOKIE_SECURE, sameSite: 'lax', path: REFRESH_COOKIE_PATH };
}

function sendSession(res: Response, env: Env, session: IssuedSession, status: number): void {
  res.cookie(REFRESH_COOKIE, session.refreshToken, {
    ...cookieOptions(env),
    expires: session.refreshExpiresAt,
  });
  res.setHeader('Cache-Control', 'no-store');
  res.status(status).json(session.body);
}

function presentedRefreshToken(req: Request): string | undefined {
  const value: unknown = (req.cookies as Record<string, unknown> | undefined)?.[REFRESH_COOKIE];
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

export function authController(env: Env) {
  const register: RequestHandler = async (req, res) => {
    const { body } = validated(req, schemas.register);
    sendSession(res, env, await authService.register(body, env), 201);
  };

  const login: RequestHandler = async (req, res) => {
    const { body } = validated(req, schemas.login);
    sendSession(res, env, await authService.login(body, env), 200);
  };

  const refresh: RequestHandler = async (req, res) => {
    try {
      sendSession(res, env, await authService.refresh(presentedRefreshToken(req), env), 200);
    } catch (error) {
      res.clearCookie(REFRESH_COOKIE, cookieOptions(env));
      throw error;
    }
  };

  const logout: RequestHandler = async (req, res) => {
    await authService.logout(presentedRefreshToken(req));
    res.clearCookie(REFRESH_COOKIE, cookieOptions(env));
    res.status(204).end();
  };

  const me: RequestHandler = async (req, res) => {
    res.json(await authService.me(userIdOf(req)));
  };

  return { register, login, refresh, logout, me };
}
