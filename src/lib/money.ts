/**
 * Money helpers. All amounts are integer paise (1 rupee = 100 paise).
 * Nothing here uses floating-point arithmetic on money: values are split with integer
 * maths and strings, so 0.1 + 0.2 style errors cannot happen.
 */

const PAISE_PER_RUPEE = 100;
const DEVANAGARI_DIGITS = /[०-९]/g;

function assertPaise(paise: number): void {
  if (!Number.isSafeInteger(paise)) {
    throw new RangeError(`Amount must be a whole number of paise, got ${paise}`);
  }
  if (paise < 0) {
    throw new RangeError(`Amount must not be negative, got ${paise}`);
  }
}

function splitPaise(paise: number): { rupees: number; paise: number } {
  const remainder = paise % PAISE_PER_RUPEE;
  return { rupees: (paise - remainder) / PAISE_PER_RUPEE, paise: remainder };
}

/** Groups digits the Indian way: 1234567 -> "12,34,567". */
function groupIndian(digits: string): string {
  if (digits.length <= 3) return digits;
  const lastThree = digits.slice(-3);
  const rest = digits.slice(0, -3);
  return `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${lastThree}`;
}

/** Paise as a plain decimal rupee string, for inputs: 12550 -> "125.50". */
export function paiseToRupees(paise: number): string {
  assertPaise(paise);
  const parts = splitPaise(paise);
  return `${parts.rupees}.${String(parts.paise).padStart(2, '0')}`;
}

export interface FormatInrOptions {
  /**
   * `auto` (default) shows paise only when they are not zero,
   * `always` always shows two decimals, `never` drops paise (truncates).
   */
  paise?: 'auto' | 'always' | 'never';
  /** Include the ₹ symbol (default true). */
  symbol?: boolean;
}

/** Formats integer paise as INR with Indian grouping: 12500050 -> "₹1,25,000.50". */
export function formatInr(paise: number, options: FormatInrOptions = {}): string {
  assertPaise(paise);
  const { paise: paiseMode = 'auto', symbol = true } = options;
  const parts = splitPaise(paise);
  const showPaise = paiseMode === 'always' || (paiseMode === 'auto' && parts.paise !== 0);
  const rupees = groupIndian(String(parts.rupees));
  const decimals = showPaise ? `.${String(parts.paise).padStart(2, '0')}` : '';
  return `${symbol ? '₹' : ''}${rupees}${decimals}`;
}

/**
 * Parses user-typed rupees into integer paise.
 * Accepts "500", "1,25,000.50", "₹ 99.5", "Rs. 10" and Devanagari digits ("५००").
 * Rejects negatives, more than two decimals, empty or non-numeric input.
 */
export function parseRupeesToPaise(input: string): number {
  const normalised = input
    .replace(DEVANAGARI_DIGITS, (d) => String(d.charCodeAt(0) - '०'.charCodeAt(0)))
    .replace(/^\s*(₹|rs\.?|inr)\s*/i, '')
    .replace(/[,\s]/g, '');

  if (normalised.startsWith('-')) {
    throw new RangeError('Amount must not be negative');
  }

  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(normalised);
  if (!match) {
    throw new RangeError(`Not a valid rupee amount: "${input}"`);
  }

  const rupees = Number(match[1]);
  const fraction = Number((match[2] ?? '').padEnd(2, '0'));
  const paise = rupees * PAISE_PER_RUPEE + fraction;

  if (!Number.isSafeInteger(paise)) {
    throw new RangeError('Amount is too large');
  }
  return paise;
}
