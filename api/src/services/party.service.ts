import type { CreatePartyBody, PartyDto, UpdatePartyBody } from '@voice-ledger/shared';
import { AppError } from '../lib/errors.js';
import { partyRepository } from '../repositories/index.js';
import { toPartyDto } from './mappers.js';

export const partyService = {
  async list(shopId: string, search: string | undefined): Promise<PartyDto[]> {
    const parties = search
      ? await partyRepository.search(shopId, search)
      : await partyRepository.list(shopId);
    return parties.map(toPartyDto);
  },

  async get(shopId: string, partyId: string): Promise<PartyDto> {
    const party = await partyRepository.findById(shopId, partyId);
    if (!party) throw new AppError('NOT_FOUND', 'Party not found.');
    return toPartyDto(party);
  },

  async create(shopId: string, input: CreatePartyBody): Promise<PartyDto> {
    const id = await partyRepository.create(shopId, input);
    return partyService.get(shopId, id);
  },

  async update(shopId: string, partyId: string, input: UpdatePartyBody): Promise<PartyDto> {
    const updated = await partyRepository.update(shopId, partyId, input);
    if (!updated) throw new AppError('NOT_FOUND', 'Party not found.');
    return partyService.get(shopId, partyId);
  },
};
