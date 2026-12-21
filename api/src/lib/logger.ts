import { pino, type Logger } from 'pino';
import { getEnv } from '../config/env.js';

/**
 * JSON logs to stdout (Vercel collects them). Secrets are redacted defensively, but the real
 * rule is: never pass passwords, tokens, cookies or request bodies to the logger at all.
 */
export const REDACT_PATHS = [
  'password',
  '*.password',
  'passwordHash',
  '*.passwordHash',
  'token',
  '*.token',
  'accessToken',
  '*.accessToken',
  'refreshToken',
  '*.refreshToken',
  'headers.authorization',
  'headers.cookie',
  'headers["set-cookie"]',
  '*.headers.authorization',
  '*.headers.cookie',
];

let instance: Logger | undefined;

export function getLogger(): Logger {
  instance ??= pino({
    level: getEnv().LOG_LEVEL,
    base: { service: 'api' },
    redact: { paths: REDACT_PATHS, censor: '[redacted]' },
    timestamp: pino.stdTimeFunctions.isoTime,
  });
  return instance;
}
