/** Every error code the app can return, mapped to its HTTP status. Shared by web and api. */
export const ERROR_STATUS = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  INVALID_CREDENTIALS: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  EMAIL_TAKEN: 409,
  SHOP_EXISTS: 409,
  SHOP_REQUIRED: 409,
  ALREADY_REVERSED: 409,
  PAYLOAD_TOO_LARGE: 413,
  VALIDATION_ERROR: 422,
  IDEMPOTENCY_KEY_MISMATCH: 422,
  RATE_LIMITED: 429,
  INTERNAL: 500,
  NOT_IMPLEMENTED: 501,
  UPSTREAM_ERROR: 502,
  SERVICE_UNAVAILABLE: 503,
} as const;

export type ErrorCode = keyof typeof ERROR_STATUS;

const DEFAULT_MESSAGES: Record<ErrorCode, string> = {
  BAD_REQUEST: 'The request could not be understood.',
  UNAUTHORIZED: 'You need to sign in.',
  INVALID_CREDENTIALS: 'Email or password is incorrect.',
  FORBIDDEN: 'You are not allowed to do this.',
  NOT_FOUND: 'Not found.',
  CONFLICT: 'This conflicts with the current state.',
  EMAIL_TAKEN: 'An account with this email already exists.',
  SHOP_EXISTS: 'You already have a shop.',
  SHOP_REQUIRED: 'Create your shop first.',
  ALREADY_REVERSED: 'This entry has already been reversed.',
  PAYLOAD_TOO_LARGE: 'The request body is too large.',
  VALIDATION_ERROR: 'The request is invalid.',
  IDEMPOTENCY_KEY_MISMATCH: 'This Idempotency-Key was already used with a different request.',
  RATE_LIMITED: 'Too many requests. Try again later.',
  INTERNAL: 'Something went wrong.',
  NOT_IMPLEMENTED: 'This feature is not available yet.',
  UPSTREAM_ERROR: 'An external service failed.',
  SERVICE_UNAVAILABLE: 'The service is temporarily unavailable.',
};

export interface ErrorDetail {
  path: string;
  message: string;
}

/** The one JSON error shape every endpoint returns. */
export interface ErrorBody {
  error: { code: ErrorCode; message: string; details?: unknown };
}

export interface AppErrorOptions {
  /** Safe-to-expose structured details (for example validation issues). */
  details?: unknown;
  cause?: unknown;
  /** Override the HTTP status (rarely needed). */
  status?: number;
}

/** An expected, user-safe error. Its message and details may be sent to clients. */
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly details?: unknown;

  constructor(code: ErrorCode, message?: string, options: AppErrorOptions = {}) {
    super(message ?? DEFAULT_MESSAGES[code], { cause: options.cause });
    this.name = 'AppError';
    this.code = code;
    this.status = options.status ?? ERROR_STATUS[code];
    this.details = options.details;
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

export function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === 'string' && Object.hasOwn(ERROR_STATUS, value);
}

export function toErrorBody(error: AppError): ErrorBody {
  return {
    error: {
      code: error.code,
      message: error.message,
      ...(error.details === undefined ? {} : { details: error.details }),
    },
  };
}
