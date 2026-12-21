import { AppError } from '@voice-ledger/shared';
import { describe, expect, it } from 'vitest';
import { authErrorKey, safeNextPath } from './auth-errors';

describe('auth helpers', () => {
  it('maps error codes to message keys', () => {
    expect(authErrorKey(new AppError('INVALID_CREDENTIALS'))).toBe('errorInvalidCredentials');
    expect(authErrorKey(new AppError('EMAIL_TAKEN'))).toBe('errorEmailTaken');
    expect(authErrorKey(new AppError('RATE_LIMITED'))).toBe('errorRateLimited');
    expect(authErrorKey(new AppError('UPSTREAM_ERROR'))).toBe('errorNetwork');
    expect(authErrorKey(new Error('boom'))).toBe('errorGeneric');
  });

  it('only allows relative redirect targets', () => {
    expect(safeNextPath('/parties/1')).toBe('/parties/1');
    expect(safeNextPath('//evil.example')).toBe('/');
    expect(safeNextPath('/\\evil.example')).toBe('/');
    expect(safeNextPath('https://evil.example')).toBe('/');
    expect(safeNextPath(undefined)).toBe('/');
  });
});
