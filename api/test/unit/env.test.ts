import { describe, expect, it } from 'vitest';
import { parseEnv } from '../../src/config/env.js';

const base = {
  DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
  JWT_ACCESS_SECRET: 'x'.repeat(32),
};

describe('parseEnv', () => {
  it('applies safe defaults', () => {
    const env = parseEnv(base);
    expect(env).toMatchObject({
      NODE_ENV: 'development',
      PORT: 4000,
      ACCESS_TOKEN_TTL_SECONDS: 900,
      CORS_ORIGINS: [],
      COOKIE_SECURE: false,
      TRUST_PROXY: 'loopback',
      PARSE_MODEL: 'claude-haiku-5-5',
    });
  });

  it('is strict in production: secure cookies, one trusted proxy hop, no CORS origins', () => {
    const env = parseEnv({ ...base, NODE_ENV: 'production' });
    expect(env.COOKIE_SECURE).toBe(true);
    expect(env.TRUST_PROXY).toBe(1);
    expect(env.CORS_ORIGINS).toEqual([]);
  });

  it('parses lists and trust proxy values', () => {
    const env = parseEnv({
      ...base,
      CORS_ORIGINS: 'https://a.example, https://b.example',
      TRUST_PROXY: '2',
    });
    expect(env.CORS_ORIGINS).toEqual(['https://a.example', 'https://b.example']);
    expect(env.TRUST_PROXY).toBe(2);
  });

  it('fails with one readable message listing every problem', () => {
    expect(() => parseEnv({ JWT_ACCESS_SECRET: 'short' })).toThrow(
      /DATABASE_URL[\s\S]*JWT_ACCESS_SECRET/,
    );
  });
});
