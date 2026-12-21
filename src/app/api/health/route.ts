import { handleRoute } from '@/server/http/handle-route';

export const dynamic = 'force-dynamic';

export const GET = handleRoute({}, () => ({ ok: true }));
