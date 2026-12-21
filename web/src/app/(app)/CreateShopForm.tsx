'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import type { ShopDto } from '@voice-ledger/shared';
import { Store } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Stack } from '@/components/ui/Stack';
import { Heading, Text } from '@/components/ui/Text';
import { api } from '@/lib/api-client';
import { authErrorKey } from '@/lib/auth-errors';

/** Shown inside the app when the signed-in user has no shop yet. */
export function CreateShopForm({ onCreated }: { onCreated: (shop: ShopDto) => void }) {
  const t = useTranslations();
  const locale = useLocale();
  const [formError, setFormError] = useState<string | null>(null);
  const schema = useMemo(
    () => z.object({ name: z.string().trim().min(1, t('auth.shopNameRequired')).max(80) }),
    [t],
  );
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: '' },
  });

  const onSubmit = handleSubmit(async ({ name }) => {
    setFormError(null);
    try {
      onCreated(await api.shop.create({ name, language: locale === 'hi' ? 'HI' : 'EN' }));
    } catch (error) {
      setFormError(t(`auth.${authErrorKey(error)}`));
    }
  });

  return (
    <Card padding="lg" style={{ width: '100%' }}>
      <form noValidate onSubmit={onSubmit}>
        <Stack gap={4}>
          <Stack gap={1}>
            <Heading level={1} size="md">
              {t('session.setupTitle')}
            </Heading>
            <Text tone="muted">{t('session.setupSubtitle')}</Text>
          </Stack>
          <Input
            label={t('auth.shopNameLabel')}
            hint={t('auth.shopNameHint')}
            error={errors.name?.message}
            {...register('name')}
          />
          {formError && (
            <Text role="alert" tone="danger">
              {formError}
            </Text>
          )}
          <Button
            type="submit"
            size="lg"
            fullWidth
            loading={isSubmitting}
            startIcon={<Store aria-hidden />}
          >
            {t('session.createShop')}
          </Button>
        </Stack>
      </form>
    </Card>
  );
}
