import { describe, expect, it } from 'vitest';
import { resolveLocale } from './config';

describe('resolveLocale', () => {
  it('prefers a valid cookie', () => {
    expect(resolveLocale('hi', 'en-US')).toBe('hi');
  });
  it('ignores unknown cookie values and falls back to Accept-Language', () => {
    expect(resolveLocale('fr', 'hi-IN,hi;q=0.9,en;q=0.8')).toBe('hi');
  });
  it('defaults to English', () => {
    expect(resolveLocale(undefined, 'ta-IN')).toBe('en');
    expect(resolveLocale()).toBe('en');
  });
});
