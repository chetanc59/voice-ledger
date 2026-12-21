import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Container } from '@/components/ui/Container';
import { Stack } from '@/components/ui/Stack';
import { Heading, Text } from '@/components/ui/Text';
import { safeNextPath } from '@/lib/auth-errors';
import { LoginForm } from './LoginForm';
import styles from './page.module.scss';

export async function generateMetadata() {
  const t = await getTranslations('auth');
  return { title: t('signIn') };
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const [t, { next }] = await Promise.all([getTranslations('auth'), searchParams]);
  return (
    <Container as="main" className={styles.page}>
      <Stack gap={6}>
        <Stack gap={2}>
          <Heading level={1} size="lg">
            {t('title')}
          </Heading>
          <Text tone="muted">{t('subtitle')}</Text>
        </Stack>
        <LoginForm next={safeNextPath(next)} />
        <Text tone="muted" align="center">
          {t('noAccount')}{' '}
          <Link href="/register" className={styles.link}>
            {t('createAccount')}
          </Link>
        </Text>
      </Stack>
    </Container>
  );
}
