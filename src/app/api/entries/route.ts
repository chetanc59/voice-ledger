import { createEntryBodySchema } from '@/server/schemas/entry';
import { handleRoute } from '@/server/http/handle-route';
import { confirmEntry, listEntries } from '@/server/services/ledger.service';

export const dynamic = 'force-dynamic';

/** GET the ledger. 501 until the ledger phase. */
export const GET = handleRoute({}, () => listEntries());

/** POST a confirmed entry. Body is validated now; persistence returns 501. */
export const POST = handleRoute({ body: createEntryBodySchema }, ({ body }) => confirmEntry(body));
