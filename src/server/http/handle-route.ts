import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import type { z } from 'zod';
import { AppError, isAppError, toErrorBody } from '@/lib/errors';

type Schema = z.ZodType;
type Infer<S> = S extends z.ZodType<infer T> ? T : undefined;

export interface RouteSchemas<B extends Schema | undefined, Q extends Schema | undefined> {
  /** Validates the JSON body. */
  body?: B;
  /** Validates search params (as a flat object of strings). */
  query?: Q;
}

export interface RouteContext<B, Q, P> {
  req: NextRequest;
  body: B;
  query: Q;
  params: P;
}

type RouteHandler<P> = (req: NextRequest, ctx: { params: Promise<P> }) => Promise<Response>;

async function readJson(req: NextRequest): Promise<unknown> {
  try {
    return await req.json();
  } catch (cause) {
    throw new AppError('BAD_REQUEST', 'Request body must be valid JSON.', { cause });
  }
}

function parseWith<S extends Schema>(schema: S, input: unknown, where: string): z.infer<S> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new AppError('VALIDATION_ERROR', `Invalid ${where}.`, {
      details: result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });
  }
  return result.data;
}

/** Converts any thrown value into a JSON error response without leaking internals. */
export function errorResponse(error: unknown): NextResponse {
  if (isAppError(error)) {
    return NextResponse.json(toErrorBody(error), { status: error.status });
  }
  console.error('[api] unhandled error', error);
  return NextResponse.json(toErrorBody(new AppError('INTERNAL')), { status: 500 });
}

/**
 * Shared wrapper for every Route Handler: validates input with zod, maps AppError to
 * JSON `{ error: { code, message, details? } }`, and hides unexpected errors (no stack traces).
 * Return a Response to control status/headers, or any value to send it as JSON 200.
 */
export function handleRoute<
  B extends Schema | undefined = undefined,
  Q extends Schema | undefined = undefined,
  P = Record<string, string>,
>(
  schemas: RouteSchemas<B, Q>,
  handler: (ctx: RouteContext<Infer<B>, Infer<Q>, P>) => Promise<unknown> | unknown,
): RouteHandler<P> {
  return async (req, ctx) => {
    try {
      const body = (
        schemas.body ? parseWith(schemas.body, await readJson(req), 'body') : undefined
      ) as Infer<B>;
      const query = (
        schemas.query
          ? parseWith(schemas.query, Object.fromEntries(req.nextUrl.searchParams), 'query')
          : undefined
      ) as Infer<Q>;
      const params = (await ctx?.params) ?? ({} as P);

      const result = await handler({ req, body, query, params });
      return result instanceof Response ? result : NextResponse.json(result ?? null);
    } catch (error) {
      return errorResponse(error);
    }
  };
}
