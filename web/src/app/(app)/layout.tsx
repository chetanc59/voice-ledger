import { House, Settings, Users } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { BottomNav } from '@/components/layout/BottomNav';
import { SessionGate } from './session';

export default async function AppLayout({ children }: { children: ReactNode }) {
  const t = await getTranslations('nav');

  return (
    <AppShell
      nav={
        <BottomNav
          label={t('label')}
          items={[
            { href: '/', label: t('home'), icon: <House /> },
            { href: '/parties', label: t('parties'), icon: <Users /> },
            { href: '/settings', label: t('settings'), icon: <Settings /> },
          ]}
        />
      }
    >
      <SessionGate>{children}</SessionGate>
    </AppShell>
  );
}
