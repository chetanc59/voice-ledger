import path from 'node:path';
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

/**
 * The browser only ever talks to this origin. /api/* is proxied to the Express API, so the
 * refresh cookie (Path=/api/auth, SameSite=Lax, httpOnly) is first-party and no CORS is needed.
 */
function apiUrl(): string {
  const url = process.env.API_URL;
  if (url) return url.replace(/\/+$/, '');
  if (process.env.VERCEL) {
    throw new Error(
      'API_URL is not set. Set it to the deployed API URL in the web project settings.',
    );
  }
  return 'http://localhost:4000';
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  sassOptions: {
    // Lets every partial and module write `@use 'abstracts' as *;` without relative paths.
    loadPaths: [path.join(process.cwd(), 'src/styles')],
  },
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${apiUrl()}/api/:path*` }];
  },
};

export default withNextIntl(nextConfig);
