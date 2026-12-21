import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { ToastProvider } from '@/components/ui/Toast';
import { cn } from '@/lib/cn';
import { notoSans, notoSansDevanagari } from './fonts';
import '@/styles/global.scss';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('common');
  return {
    title: { default: t('appName'), template: `%s · ${t('appName')}` },
    description: t('appDescription'),
    manifest: '/manifest.webmanifest',
    applicationName: t('appName'),
    appleWebApp: { capable: true, title: t('appName'), statusBarStyle: 'default' },
    icons: {
      icon: [{ url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
      apple: [{ url: '/icons/icon-192.png', sizes: '192x192' }],
    },
  };
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  // Must match --color-primary-500 in _tokens.scss (metadata cannot read CSS variables).
  themeColor: '#0B6E4F',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  const t = await getTranslations('common');

  return (
    <html lang={locale} className={cn(notoSans.variable, notoSansDevanagari.variable)}>
      <body>
        <NextIntlClientProvider>
          <ToastProvider dismissLabel={t('dismiss')}>{children}</ToastProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
