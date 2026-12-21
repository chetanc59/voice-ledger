import {
  AppError,
  IDEMPOTENCY_KEY_HEADER,
  isErrorCode,
  type AuthResponse,
  type CreateEntryBody,
  type CreatePartyBody,
  type CreateShopBody,
  type EntryDto,
  type ErrorCode,
  type HealthDto,
  type LoginBody,
  type MeDto,
  type PartyDto,
  type RegisterBody,
  type ShopDto,
  type StatementDto,
  type SummaryDto,
  type UpdatePartyBody,
} from '@voice-ledger/shared';

/**
 * Small typed fetch wrapper for the Express API.
 *
 * - Same origin: requests go to /api/* on the web app, which next.config.ts rewrites to the API.
 * - The access token lives in memory only (never localStorage). The refresh token is an
 *   httpOnly cookie the browser sends to /api/auth/* automatically (credentials: 'include').
 * - On 401 the client refreshes once (single-flight, shared by concurrent calls) and retries.
 * - Every non-2xx response becomes an AppError with the API's code, message and details.
 */

type Method = 'GET' | 'POST' | 'PATCH';

export interface RequestOptions {
  method?: Method;
  body?: unknown;
  query?: Record<string, string | undefined>;
  headers?: Record<string, string>;
  /** Send the access token and refresh on 401 (default true). */
  auth?: boolean;
  signal?: AbortSignal;
}

export interface ApiClientOptions {
  baseUrl?: string;
  fetch?: typeof fetch;
}

function statusToCode(status: number): ErrorCode {
  if (status === 401) return 'UNAUTHORIZED';
  if (status === 403) return 'FORBIDDEN';
  if (status === 404) return 'NOT_FOUND';
  if (status === 409) return 'CONFLICT';
  if (status === 413) return 'PAYLOAD_TOO_LARGE';
  if (status === 422) return 'VALIDATION_ERROR';
  if (status === 429) return 'RATE_LIMITED';
  if (status === 501) return 'NOT_IMPLEMENTED';
  if (status === 503) return 'SERVICE_UNAVAILABLE';
  if (status >= 500) return 'UPSTREAM_ERROR';
  return 'BAD_REQUEST';
}

/** Maps an error response to AppError, using the API's JSON shape when present. */
export async function toAppError(res: Response): Promise<AppError> {
  let payload: unknown;
  try {
    payload = await res.json();
  } catch {
    payload = undefined;
  }
  const error = (
    payload as { error?: { code?: unknown; message?: unknown; details?: unknown } } | undefined
  )?.error;
  if (error && isErrorCode(error.code)) {
    return new AppError(error.code, typeof error.message === 'string' ? error.message : undefined, {
      details: error.details,
      status: res.status,
    });
  }
  return new AppError(statusToCode(res.status), undefined, { status: res.status });
}

export function createApiClient(options: ApiClientOptions = {}) {
  const baseUrl = options.baseUrl ?? '/api';
  const doFetch = options.fetch ?? ((...args: Parameters<typeof fetch>) => fetch(...args));

  let accessToken: string | null = null;
  let refreshing: Promise<boolean> | null = null;

  async function send(path: string, opts: RequestOptions, token: string | null): Promise<Response> {
    const url = new URL(`${baseUrl}${path}`, 'http://placeholder');
    for (const [key, value] of Object.entries(opts.query ?? {})) {
      if (value !== undefined && value !== '') url.searchParams.set(key, value);
    }
    const headers: Record<string, string> = { Accept: 'application/json', ...opts.headers };
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;
    try {
      return await doFetch(`${url.pathname}${url.search}`, {
        method: opts.method ?? 'GET',
        headers,
        body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
        credentials: 'include',
        signal: opts.signal,
      });
    } catch (cause) {
      if ((cause as { name?: string })?.name === 'AbortError') throw cause;
      throw new AppError('UPSTREAM_ERROR', 'Could not reach the server. Check your connection.', {
        cause,
      });
    }
  }

  /** Exchanges the refresh cookie for a new access token. Concurrent callers share one call. */
  function refreshSession(): Promise<boolean> {
    refreshing ??= (async () => {
      try {
        const res = await send('/auth/refresh', { method: 'POST' }, null);
        if (!res.ok) {
          accessToken = null;
          return false;
        }
        accessToken = ((await res.json()) as AuthResponse).accessToken;
        return true;
      } finally {
        refreshing = null;
      }
    })();
    return refreshing;
  }

  async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
    const auth = opts.auth ?? true;
    if (auth && !accessToken) await refreshSession();

    let res = await send(path, opts, auth ? accessToken : null);
    if (res.status === 401 && auth && (await refreshSession())) {
      res = await send(path, opts, accessToken);
    }
    if (!res.ok) throw await toAppError(res);
    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  }

  async function startSession(promise: Promise<AuthResponse>): Promise<AuthResponse> {
    const session = await promise;
    accessToken = session.accessToken;
    return session;
  }

  return {
    request,
    refreshSession,
    /** For tests and sign-out. */
    clearSession() {
      accessToken = null;
    },
    hasAccessToken: () => accessToken !== null,

    auth: {
      register: (body: RegisterBody) =>
        startSession(
          request<AuthResponse>('/auth/register', { method: 'POST', body, auth: false }),
        ),
      login: (body: LoginBody) =>
        startSession(request<AuthResponse>('/auth/login', { method: 'POST', body, auth: false })),
      async logout(): Promise<void> {
        try {
          await request<void>('/auth/logout', { method: 'POST' });
        } finally {
          accessToken = null;
        }
      },
    },

    me: () => request<MeDto>('/me'),
    health: () => request<HealthDto>('/health', { auth: false }),

    shop: {
      get: () => request<ShopDto>('/shop'),
      create: (body: CreateShopBody) => request<ShopDto>('/shop', { method: 'POST', body }),
    },

    parties: {
      list: (search?: string) =>
        request<{ parties: PartyDto[] }>('/parties', { query: { search } }).then((r) => r.parties),
      get: (id: string) => request<PartyDto>(`/parties/${encodeURIComponent(id)}`),
      create: (body: CreatePartyBody) => request<PartyDto>('/parties', { method: 'POST', body }),
      update: (id: string, body: UpdatePartyBody) =>
        request<PartyDto>(`/parties/${encodeURIComponent(id)}`, { method: 'PATCH', body }),
      statement: (id: string, range: { from?: string; to?: string } = {}) =>
        request<StatementDto>(`/parties/${encodeURIComponent(id)}/entries`, { query: range }),
    },

    entries: {
      /** Pass the same idempotencyKey when retrying, so a retry never creates a second entry. */
      create: (body: CreateEntryBody, idempotencyKey: string = crypto.randomUUID()) =>
        request<EntryDto>('/entries', {
          method: 'POST',
          body,
          headers: { [IDEMPOTENCY_KEY_HEADER]: idempotencyKey },
        }),
      reverse: (id: string) =>
        request<EntryDto>(`/entries/${encodeURIComponent(id)}/reverse`, { method: 'POST' }),
    },

    summary: () => request<SummaryDto>('/summary'),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;

/** The app-wide client (browser only: the access token lives in this module's memory). */
export const api = createApiClient();
