import { describe, expect, it } from 'vitest';
import { formatInr, paiseToRupees, parseRupeesToPaise } from './money.js';

describe('formatInr', () => {
  it.each([
    [0, '₹0'],
    [99, '₹0.99'],
    [100, '₹1'],
    [12_345, '₹123.45'],
    [10_000_000, '₹1,00,000'],
    [12_500_050, '₹1,25,000.50'],
    [123_456_789_00, '₹12,34,56,789'],
  ])('formats %i paise as %s', (paise, expected) => {
    expect(formatInr(paise)).toBe(expected);
  });

  it('supports always/never paise and no symbol', () => {
    expect(formatInr(10_000_000, { paise: 'always' })).toBe('₹1,00,000.00');
    expect(formatInr(199, { paise: 'never' })).toBe('₹1');
    expect(formatInr(99, { symbol: false })).toBe('0.99');
  });

  it('rejects negative, fractional and unsafe input', () => {
    expect(() => formatInr(-1)).toThrow(RangeError);
    expect(() => formatInr(1.5)).toThrow(RangeError);
    expect(() => formatInr(Number.MAX_SAFE_INTEGER + 1)).toThrow(RangeError);
    expect(() => formatInr(Number.NaN)).toThrow(RangeError);
  });
});

describe('paiseToRupees', () => {
  it.each([
    [0, '0.00'],
    [99, '0.99'],
    [10_000_000, '100000.00'],
    [12_550, '125.50'],
  ])('converts %i paise to %s', (paise, expected) => {
    expect(paiseToRupees(paise)).toBe(expected);
  });

  it('rejects negative input', () => {
    expect(() => paiseToRupees(-100)).toThrow(RangeError);
  });
});

describe('parseRupeesToPaise', () => {
  it.each([
    ['0', 0],
    ['0.99', 99],
    ['0.5', 50],
    ['500', 50_000],
    ['1,00,000', 10_000_000],
    ['₹ 1,25,000.50', 12_500_050],
    ['Rs. 10', 1_000],
    ['५००', 50_000],
    ['  42  ', 4_200],
  ])('parses %s as %i paise', (input, expected) => {
    expect(parseRupeesToPaise(input)).toBe(expected);
  });

  it.each(['-5', '-0.50', '', 'abc', '1.234', '1.2.3', '5e3', '99999999999999999999'])(
    'rejects %s',
    (input) => {
      expect(() => parseRupeesToPaise(input)).toThrow(RangeError);
    },
  );

  it('round-trips with formatInr', () => {
    expect(formatInr(parseRupeesToPaise('1,25,000.50'))).toBe('₹1,25,000.50');
  });
});
