import type { Logger } from 'pino';

declare global {
  namespace Express {
    interface Request {
      /** Request id (also sent back as the x-request-id header). */
      id: string;
      log: Logger;
      /** Set by requireAuth. */
      auth?: { userId: string };
      /** Set by requireShop: the authenticated user's shop. All tenant queries use this id. */
      shop?: { id: string };
      /** Output of the validate() middleware. */
      validated?: { params?: unknown; query?: unknown; body?: unknown; headers?: unknown };
    }
  }
}

export {};
