import { isAppError } from '@voice-ledger/shared';

type AuthErrorKey =
  | 'errorInvalidCredentials'
  | 'errorEmailTaken'
  | 'errorRateLimited'
  | 'errorNetwork'
  | 'errorGeneric';

/** Maps an API error to a translated message key in the `auth` namespace. */
export function authErrorKey(error: unknown): AuthErrorKey {
  if (!isAppError(error)) return 'errorGeneric';
  switch (error.code) {
    case 'INVALID_CREDENTIALS':
      return 'errorInvalidCredentials';
    case 'EMAIL_TAKEN':
      return 'errorEmailTaken';
    case 'RATE_LIMITED':
      return 'errorRateLimited';
    case 'UPSTREAM_ERROR':
    case 'SERVICE_UNAVAILABLE':
      return 'errorNetwork';
    default:
      return 'errorGeneric';
  }
}

/** Only same-site relative paths are allowed as a post-login redirect target. */
export function safeNextPath(next: string | undefined | null): string {
  return next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\')
    ? next
    : '/';
}
