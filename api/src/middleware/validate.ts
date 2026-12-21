import type { Request, RequestHandler } from 'express';
import type { z } from 'zod';
import { AppError } from '../lib/errors.js';

export interface RequestSchemas {
  params?: z.ZodType;
  query?: z.ZodType;
  body?: z.ZodType;
  headers?: z.ZodType;
}

export type Validated<S extends RequestSchemas> = {
  [K in keyof S]: S[K] extends z.ZodType ? z.output<S[K]> : never;
};

function issues(error: z.ZodError, part: string) {
  return error.issues.map((issue) => ({
    path: [part, ...issue.path.map(String)].join('.'),
    message: issue.message,
  }));
}

/**
 * Validates params, query, body and headers with zod (the shared schemas). On failure: 422
 * with every problem in `details`. Parsed values are stored on req.validated; read them with
 * `validated(req, schemas)` in controllers.
 */
export function validate<S extends RequestSchemas>(schemas: S): RequestHandler {
  return (req, _res, next) => {
    const output: Record<string, unknown> = {};
    const details: { path: string; message: string }[] = [];

    for (const part of ['params', 'query', 'headers', 'body'] as const) {
      const schema = schemas[part];
      if (!schema) continue;
      const input = part === 'body' ? (req.body ?? {}) : req[part];
      const result = schema.safeParse(input);
      if (result.success) output[part] = result.data;
      else details.push(...issues(result.error, part));
    }

    if (details.length > 0) {
      next(new AppError('VALIDATION_ERROR', 'The request is invalid.', { details }));
      return;
    }
    req.validated = output;
    next();
  };
}

/** Typed access to what validate(schemas) produced for this request. */
export function validated<S extends RequestSchemas>(req: Request, _schemas: S): Validated<S> {
  if (!req.validated) throw new Error('validate() middleware did not run for this route');
  return req.validated as Validated<S>;
}
