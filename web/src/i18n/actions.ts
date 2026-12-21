'use server';

import { cookies } from 'next/headers';
import { z } from 'zod';
import { LOCALE_COOKIE, locales } from './config';

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/** Stores the chosen UI language. Setting a cookie in a Server Action re-renders the page. */
export async function setLocale(input: unknown): Promise<void> {
  const locale = z.enum(locales).parse(input);
  const cookieStore = await cookies();
  cookieStore.set(LOCALE_COOKIE, locale, {
    path: '/',
    maxAge: ONE_YEAR_SECONDS,
    sameSite: 'lax',
  });
}
