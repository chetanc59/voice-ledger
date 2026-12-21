import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError, isAppError, toErrorBody } from '../lib/errors.js';

/** Unknown routes under /api. */
export const notFound: RequestHandler = (req, _res, next) => {
  next(new AppError('NOT_FOUND', `No route for ${req.method} ${req.path}`));
};

interface BodyParserError {
  type?: string;
  status?: number;
}

function normalise(error: unknown): AppError | null {
  if (isAppError(error)) return error;
  const parserError = error as BodyParserError;
  if (parserError?.type === 'entity.parse.failed') {
    return new AppError('BAD_REQUEST', 'Request body must be valid JSON.');
  }
  if (parserError?.type === 'entity.too.large') return new AppError('PAYLOAD_TOO_LARGE');
  if (parserError?.type === 'encoding.unsupported' || parserError?.type === 'charset.unsupported') {
    return new AppError('BAD_REQUEST', 'Unsupported request encoding.');
  }
  return null;
}

/**
 * The single place errors become responses: `{ error: { code, message, details? } }`.
 * Expected errors (AppError) keep their message; anything else is logged with its stack
 * server-side and returned as a generic 500. Stack traces never reach the client.
 */
export const errorHandler: ErrorRequestHandler = (error: unknown, req, res, _next) => {
  const appError = normalise(error);
  if (appError) {
    if (appError.status >= 500)
      req.log?.error({ err: error, code: appError.code }, 'request failed');
    res.status(appError.status).json(toErrorBody(appError));
    return;
  }
  req.log?.error({ err: error }, 'unhandled error');
  res.status(500).json(toErrorBody(new AppError('INTERNAL')));
};
