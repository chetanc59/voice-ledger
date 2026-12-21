import type { EntryDto, PartyDto, ShopDto, StatementEntryDto, UserDto } from '@voice-ledger/shared';
import type {
  EntryRecord,
  PartyWithBalance,
  ShopRecord,
  StatementRow,
  UserRecord,
} from '../repositories/index.js';

/** Database records -> API DTOs. Internal fields (password hash, idempotency key) are dropped. */
export function toUserDto(user: UserRecord): UserDto {
  return { id: user.id, email: user.email, createdAt: user.createdAt.toISOString() };
}

export function toShopDto(shop: ShopRecord): ShopDto {
  return {
    id: shop.id,
    name: shop.name,
    language: shop.language,
    createdAt: shop.createdAt.toISOString(),
  };
}

export function toPartyDto(party: PartyWithBalance): PartyDto {
  return { ...party, createdAt: party.createdAt.toISOString() };
}

export function toEntryDto(entry: EntryRecord): EntryDto {
  return {
    id: entry.id,
    partyId: entry.partyId,
    type: entry.type,
    amountPaise: entry.amountPaise,
    note: entry.note,
    entryDate: entry.entryDate,
    source: entry.source,
    reversesEntryId: entry.reversesEntryId,
    reversedByEntryId: entry.reversedByEntryId,
    effectPaise: entry.effectPaise,
    createdAt: entry.createdAt.toISOString(),
  };
}

export function toStatementEntryDto(row: StatementRow): StatementEntryDto {
  return { ...toEntryDto(row), runningBalancePaise: row.runningBalancePaise };
}
