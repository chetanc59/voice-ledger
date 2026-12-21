import type { SummaryDto } from '@voice-ledger/shared';
import { summaryRepository } from '../repositories/index.js';
import { toPartyDto } from './mappers.js';

export const summaryService = {
  async forShop(shopId: string): Promise<SummaryDto> {
    const summary = await summaryRepository.forShop(shopId);
    return {
      totalReceivablePaise: summary.receivablePaise,
      totalPayablePaise: summary.payablePaise,
      topParties: summary.top.map(toPartyDto),
    };
  },
};
