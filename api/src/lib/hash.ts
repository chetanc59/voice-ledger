import { createHash } from 'node:crypto';
import argon2 from 'argon2';

/** argon2id with library defaults (OWASP-recommended parameters). */
export function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, { type: argon2.argon2id });
}

export async function verifyPassword(hash: string, password: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false;
  }
}

let dummyHash: Promise<string> | undefined;

/**
 * Burns the same time as a real verification. Used when the email does not exist, so response
 * time does not reveal which emails have accounts.
 */
export async function verifyAgainstDummy(password: string): Promise<false> {
  dummyHash ??= hashPassword('dummy-password-for-timing');
  await verifyPassword(await dummyHash, password);
  return false;
}

/** SHA-256 hex. For high-entropy random tokens (refresh tokens); never for passwords. */
export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}
