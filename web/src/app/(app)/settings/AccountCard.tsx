'use client';

import { LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Stack } from '@/components/ui/Stack';
import { Heading, Text } from '@/components/ui/Text';
import { api } from '@/lib/api-client';
import { useSession } from '../session';

export function AccountCard() {
  const t = useTranslations('settings');
  const me = useSession();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  return (
    <Stack gap={3}>
      <Heading level={2} size="sm">
        {t('account')}
      </Heading>
      <Text tone="muted">{t('signedInAs', { email: me.user.email })}</Text>
      <Button
        variant="secondary"
        startIcon={<LogOut aria-hidden />}
        loading={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await api.auth.logout();
          } finally {
            router.replace('/login');
          }
        }}
      >
        {t('logout')}
      </Button>
    </Stack>
  );
}
