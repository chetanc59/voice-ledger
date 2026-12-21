'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { LogIn } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Stack } from '@/components/ui/Stack';
import { Text } from '@/components/ui/Text';
import { api } from '@/lib/api-client';
import { authErrorKey } from '@/lib/auth-errors';

export function LoginForm({ next }: { next: string }) {
  const t = useTranslations('auth');
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const schema = useMemo(
    () =>
      z.object({
        email: z
          .string()
          .trim()
          .pipe(z.email(t('emailInvalid'))),
        password: z.string().min(1, t('passwordRequired')),
      }),
    [t],
  );
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await api.auth.login(values);
      router.replace(next);
    } catch (error) {
      setFormError(t(authErrorKey(error)));
    }
  });

  return (
    <form noValidate onSubmit={onSubmit}>
      <Stack gap={4}>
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
          autoComplete="current-password"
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
          startIcon={<LogIn aria-hidden />}
        >
          {t('signIn')}
        </Button>
      </Stack>
    </form>
  );
}
