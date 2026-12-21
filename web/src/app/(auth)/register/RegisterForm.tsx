'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { UserPlus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Stack } from '@/components/ui/Stack';
import { Text } from '@/components/ui/Text';
import { api } from '@/lib/api-client';
import { authErrorKey } from '@/lib/auth-errors';

/** Creates the account, then the shop, then opens the app. */
export function RegisterForm() {
  const t = useTranslations('auth');
  const locale = useLocale();
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const schema = useMemo(
    () =>
      z.object({
        email: z
          .string()
          .trim()
          .pipe(z.email(t('emailInvalid'))),
        password: z.string().min(8, t('passwordTooShort')).max(128),
        shopName: z.string().trim().min(1, t('shopNameRequired')).max(80),
      }),
    [t],
  );
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '', shopName: '' },
  });

  const onSubmit = handleSubmit(async ({ email, password, shopName }) => {
    setFormError(null);
    try {
      await api.auth.register({ email, password });
      await api.shop.create({ name: shopName, language: locale === 'hi' ? 'HI' : 'EN' });
      router.replace('/');
    } catch (error) {
      setFormError(t(authErrorKey(error)));
    }
  });

  return (
    <form noValidate onSubmit={onSubmit}>
      <Stack gap={4}>
        <Input
          label={t('shopNameLabel')}
          hint={t('shopNameHint')}
          autoComplete="organization"
          error={errors.shopName?.message}
          {...register('shopName')}
        />
        <Input
          label={t('emailLabel')}
          type="email"
          autoComplete="email"
          inputMode="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <Input
          label={t('passwordLabel')}
          type="password"
          autoComplete="new-password"
          hint={t('passwordHint')}
          error={errors.password?.message}
          {...register('password')}
        />
        {formError && (
          <Text role="alert" tone="danger" weight="medium">
            {formError}
          </Text>
        )}
        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={isSubmitting}
          startIcon={<UserPlus aria-hidden />}
        >
          {t('register')}
        </Button>
      </Stack>
    </form>
  );
}
