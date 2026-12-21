'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Mail } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Stack } from '@/components/ui/Stack';
import { useToast } from '@/components/ui/Toast';
import styles from './page.module.scss';

/** Placeholder sign-in UI. Auth flows (Google, magic link) are wired in the auth phase. */
export function LoginForm() {
  const t = useTranslations('auth');
  const { show } = useToast();

  const schema = useMemo(() => z.object({ email: z.email(t('emailInvalid')) }), [t]);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  });

  const notAvailable = () => show({ message: t('notAvailable'), tone: 'info' });

  return (
    <Stack gap={4}>
      <Button variant="secondary" size="lg" fullWidth onClick={notAvailable}>
        {t('google')}
      </Button>
      <div className={styles.divider}>{t('or')}</div>
      <form noValidate onSubmit={handleSubmit(notAvailable)}>
        <Stack gap={4}>
          <Input
            label={t('emailLabel')}
            type="email"
            autoComplete="email"
            inputMode="email"
            hint={t('emailHint')}
            error={errors.email?.message}
            {...register('email')}
          />
          <Button
            type="submit"
            size="lg"
            fullWidth
            loading={isSubmitting}
            startIcon={<Mail aria-hidden />}
          >
            {t('sendLink')}
          </Button>
        </Stack>
      </form>
    </Stack>
  );
}
