import path from 'node:path';
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  sassOptions: {
    // Lets every partial and module write `@use 'abstracts' as *;` without relative paths.
    loadPaths: [path.join(process.cwd(), 'src/styles')],
  },
};

export default withNextIntl(nextConfig);
