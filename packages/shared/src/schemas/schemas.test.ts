import { describe, expect, it } from 'vitest';
import {
  MAX_ENTRY_PAISE,
  createEntryBodySchema,
  createPartyBodySchema,
  idempotencyKeySchema,
  registerBodySchema,
  statementQuerySchema,
  updatePartyBodySchema,
} from './index.js';
import { balanceDirection } from '../types.js';

const partyId = '7f0c3c1e-9a7b-4f63-8f3e-3f8c9b0a1d2e';

describe('createEntryBodySchema', () => {
  const base = { partyId, type: 'CREDIT_GIVEN', amountPaise: 50_000 };

  it('accepts a valid body and defaults source', () => {
    expect(createEntryBodySchema.parse(base)).toMatchObject({ source: 'TYPED' });
  });

  it.each([0, -1, 1.5, MAX_ENTRY_PAISE + 1, '500', Number.NaN])(
    'rejects amountPaise %s',
    (amountPaise) => {
      expect(createEntryBodySchema.safeParse({ ...base, amountPaise }).success).toBe(false);
    },
  );

  it('accepts the cap exactly', () => {
    expect(createEntryBodySchema.safeParse({ ...base, amountPaise: MAX_ENTRY_PAISE }).success).toBe(
      true,
    );
  });

  it('rejects unknown keys and bad dates', () => {
    expect(createEntryBodySchema.safeParse({ ...base, shopId: partyId }).success).toBe(false);
    expect(createEntryBodySchema.safeParse({ ...base, entryDate: '21-12-2026' }).success).toBe(
      false,
    );
  });
});

describe('auth schemas', () => {
  it('normalises email', () => {
    expect(
      registerBodySchema.parse({ email: '  Ramesh@Example.COM ', password: 'secret123' }).email,
    ).toBe('ramesh@example.com');
  });
  it('rejects short passwords', () => {
    expect(registerBodySchema.safeParse({ email: 'a@b.co', password: 'short' }).success).toBe(
      false,
    );
  });
});

describe('party schemas', () => {
  it('normalises Indian phone numbers', () => {
    const body = createPartyBodySchema.parse({
      name: 'Ramesh',
      kind: 'CUSTOMER',
      phone: '98765 43210',
    });
    expect(body.phone).toBe('+919876543210');
    expect(body.nameVariants).toEqual([]);
  });
  it('rejects invalid phones and kind changes', () => {
    expect(
      createPartyBodySchema.safeParse({ name: 'R', kind: 'CUSTOMER', phone: '12345' }).success,
    ).toBe(false);
    expect(updatePartyBodySchema.safeParse({ kind: 'SUPPLIER' }).success).toBe(false);
    expect(updatePartyBodySchema.safeParse({}).success).toBe(false);
  });
});

describe('misc', () => {
  it('validates idempotency keys', () => {
    expect(idempotencyKeySchema.safeParse(crypto.randomUUID()).success).toBe(true);
    expect(idempotencyKeySchema.safeParse('short').success).toBe(false);
    expect(idempotencyKeySchema.safeParse('has spaces in it').success).toBe(false);
  });
  it('requires from <= to', () => {
    expect(statementQuerySchema.safeParse({ from: '2026-12-02', to: '2026-12-01' }).success).toBe(
      false,
    );
  });
  it('maps balances to directions', () => {
    expect(balanceDirection('CUSTOMER', 100)).toBe('receivable');
    expect(balanceDirection('CUSTOMER', -100)).toBe('payable');
    expect(balanceDirection('SUPPLIER', 100)).toBe('payable');
    expect(balanceDirection('SUPPLIER', 0)).toBe('neutral');
  });
});
