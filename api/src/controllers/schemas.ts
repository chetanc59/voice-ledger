import {
  createEntryBodySchema,
  createPartyBodySchema,
  createShopBodySchema,
  entryHeadersSchema,
  idParamsSchema,
  loginBodySchema,
  partySearchQuerySchema,
  registerBodySchema,
  statementQuerySchema,
  updatePartyBodySchema,
} from '@voice-ledger/shared';

/** Per-route request schemas (all built from @voice-ledger/shared). Routes pass these to validate(). */
export const schemas = {
  register: { body: registerBodySchema },
  login: { body: loginBodySchema },
  createShop: { body: createShopBodySchema },
  listParties: { query: partySearchQuerySchema },
  partyById: { params: idParamsSchema },
  createParty: { body: createPartyBodySchema },
  updateParty: { params: idParamsSchema, body: updatePartyBodySchema },
  statement: { params: idParamsSchema, query: statementQuerySchema },
  createEntry: { headers: entryHeadersSchema, body: createEntryBodySchema },
  reverseEntry: { params: idParamsSchema },
} as const;
