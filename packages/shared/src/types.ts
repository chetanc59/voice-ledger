import type { EntrySource, EntryType } from './schemas/entry.js';
import type { PartyKind } from './schemas/party.js';
import type { ShopLanguage } from './schemas/shop.js';

/** Response shapes of the API. Dates are ISO strings; money is integer paise. */

export interface UserDto {
  id: string;
  email: string;
  createdAt: string;
}

export interface ShopDto {
  id: string;
  name: string;
  language: ShopLanguage;
  createdAt: string;
}

export interface MeDto {
  user: UserDto;
  shop: ShopDto | null;
}

export interface AuthResponse {
  user: UserDto;
  accessToken: string;
  /** Seconds until the access token expires. */
  expiresIn: number;
}

export interface PartyDto {
  id: string;
  name: string;
  nameVariants: string[];
  phone: string | null;
  kind: PartyKind;
  createdAt: string;
  /** Signed paise. >0: customer owes the shop / shop owes the supplier. */
  balancePaise: number;
}

export interface EntryDto {
  id: string;
  partyId: string;
  type: EntryType;
  amountPaise: number;
  note: string | null;
  /** YYYY-MM-DD */
  entryDate: string;
  source: EntrySource;
  /** Set when this entry is a reversal of another entry. */
  reversesEntryId: string | null;
  /** Set when this entry has been reversed. */
  reversedByEntryId: string | null;
  /** Signed effect on the party balance in paise. */
  effectPaise: number;
  createdAt: string;
}

export interface StatementEntryDto extends EntryDto {
  runningBalancePaise: number;
}

export interface StatementDto {
  party: PartyDto;
  from: string | null;
  to: string | null;
  openingBalancePaise: number;
  closingBalancePaise: number;
  entries: StatementEntryDto[];
}

export interface SummaryDto {
  totalReceivablePaise: number;
  totalPayablePaise: number;
  /** Top 5 parties by absolute balance. */
  topParties: PartyDto[];
}

export interface HealthDto {
  ok: boolean;
  db: 'up' | 'down';
}

export type BalanceDirection = 'receivable' | 'payable' | 'neutral';

/** What a party balance means for the shop: money it will get, or money it will give. */
export function balanceDirection(kind: PartyKind, balancePaise: number): BalanceDirection {
  if (balancePaise === 0) return 'neutral';
  const owedToShop = kind === 'CUSTOMER' ? balancePaise > 0 : balancePaise < 0;
  return owedToShop ? 'receivable' : 'payable';
}
