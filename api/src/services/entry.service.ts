import {
  ENTRY_TYPES_BY_PARTY_KIND,
  type CreateEntryBody,
  type EntryDto,
  type StatementDto,
  type StatementQuery,
} from '@voice-ledger/shared';
import { AppError } from '../lib/errors.js';
import {
  PG,
  entryRepository,
  partyRepository,
  pgErrorCode,
  runInTransaction,
  type EntryRecord,
} from '../repositories/index.js';
import { todayInIndia } from './dates.js';
import { toEntryDto, toPartyDto, toStatementEntryDto } from './mappers.js';

export interface CreateEntryResult {
  entry: EntryDto;
  /** false when the Idempotency-Key was already used: the original entry is returned. */
  created: boolean;
}

/** Same request? Fields the client did not send (entryDate) are not compared. */
function sameRequest(existing: EntryRecord, input: CreateEntryBody): boolean {
  return (
    existing.partyId === input.partyId &&
    existing.type === input.type &&
    existing.amountPaise === input.amountPaise &&
    existing.note === (input.note ?? null) &&
    existing.source === input.source &&
    (input.entryDate === undefined || existing.entryDate === input.entryDate)
  );
}

export const entryService = {
  /**
   * Creates one ledger entry in a transaction, exactly once per Idempotency-Key.
   * A repeated key returns the original entry (created: false). Reusing a key for a
   * different request is a 422 so client bugs are not silently ignored.
   */
  async create(
    shopId: string,
    idempotencyKey: string,
    input: CreateEntryBody,
  ): Promise<CreateEntryResult> {
    const result = await runInTransaction(async (tx) => {
      const already = await entryRepository.findByIdempotencyKey(shopId, idempotencyKey, tx);
      if (already) return { entry: already, created: false };

      const kind = await partyRepository.findKind(shopId, input.partyId, tx);
      if (!kind) throw new AppError('NOT_FOUND', 'Party not found.');
      if (!ENTRY_TYPES_BY_PARTY_KIND[kind].includes(input.type)) {
        throw new AppError(
          'VALIDATION_ERROR',
          `A ${kind.toLowerCase()} cannot have a ${input.type} entry.`,
          {
            details: [
              {
                path: 'body.type',
                message: `Allowed for ${kind}: ${ENTRY_TYPES_BY_PARTY_KIND[kind].join(', ')}`,
              },
            ],
          },
        );
      }

      const id = await entryRepository.insertIfNew(
        shopId,
        {
          partyId: input.partyId,
          type: input.type,
          amountPaise: input.amountPaise,
          note: input.note ?? null,
          entryDate: input.entryDate ?? todayInIndia(),
          source: input.source,
          idempotencyKey,
        },
        tx,
      );

      // null: a concurrent request with the same key committed first. Return that entry.
      const entry = await (id
        ? entryRepository.findById(shopId, id, tx)
        : entryRepository.findByIdempotencyKey(shopId, idempotencyKey, tx));
      if (!entry) throw new Error('Entry vanished after insert');
      return { entry, created: id !== null };
    });

    if (!result.created && !sameRequest(result.entry, input)) {
      throw new AppError('IDEMPOTENCY_KEY_MISMATCH');
    }
    return { entry: toEntryDto(result.entry), created: result.created };
  },

  /** Appends a reversal entry. 409 if the entry was already reversed or is itself a reversal. */
  async reverse(shopId: string, entryId: string): Promise<EntryDto> {
    try {
      const entry = await runInTransaction(async (tx) => {
        const original = await entryRepository.findById(shopId, entryId, tx);
        if (!original) throw new AppError('NOT_FOUND', 'Entry not found.');
        if (original.reversesEntryId) {
          throw new AppError('CONFLICT', 'A reversal entry cannot be reversed.');
        }
        if (original.reversedByEntryId) throw new AppError('ALREADY_REVERSED');

        const id = await entryRepository.insertReversal(
          shopId,
          original,
          { entryDate: todayInIndia(), note: null, source: 'TYPED' },
          tx,
        );
        return entryRepository.findById(shopId, id, tx);
      });
      if (!entry) throw new Error('Reversal vanished after insert');
      return toEntryDto(entry);
    } catch (error) {
      // Lost a race with a concurrent reversal: the unique index on reverses_entry_id fired.
      if (pgErrorCode(error) === PG.uniqueViolation) throw new AppError('ALREADY_REVERSED');
      throw error;
    }
  },

  /** Party statement with opening balance and a running balance per entry. */
  async statement(shopId: string, partyId: string, query: StatementQuery): Promise<StatementDto> {
    return runInTransaction(
      async (tx) => {
        const party = await partyRepository.findById(shopId, partyId, tx);
        if (!party) throw new AppError('NOT_FOUND', 'Party not found.');

        const openingBalancePaise = query.from
          ? await entryRepository.balanceBefore(shopId, partyId, query.from, tx)
          : 0;
        const rows = await entryRepository.statement(
          shopId,
          partyId,
          { from: query.from, to: query.to, openingBalancePaise },
          tx,
        );
        const closingBalancePaise = rows.at(-1)?.runningBalancePaise ?? openingBalancePaise;

        return {
          party: toPartyDto(party),
          from: query.from ?? null,
          to: query.to ?? null,
          openingBalancePaise,
          closingBalancePaise,
          entries: rows.map(toStatementEntryDto),
        };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  },
};
