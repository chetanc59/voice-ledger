import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Container } from '@/components/ui/Container';
import { Stack } from '@/components/ui/Stack';
import { Heading, Text } from '@/components/ui/Text';
import styles from '../login/page.module.scss';
import { RegisterForm } from './RegisterForm';

export async function generateMetadata() {
  const t = await getTranslations('auth');
  return { title: t('registerTitle') };
}

export default async function RegisterPage() {
  const t = await getTranslations('auth');
  return (
    <Container as="main" className={styles.page}>
      <Stack gap={6}>
        <Stack gap={2}>
          <Heading level={1} size="lg">
            {t('registerTitle')}
          </Heading>
          <Text tone="muted">{t('registerSubtitle')}</Text>
        </Stack>
        <RegisterForm />
        <Text tone="muted" align="center">
          {t('haveAccount')}{' '}
          <Link href="/login" className={styles.link}>
            {t('signInInstead')}
          </Link>
        </Text>
      </Stack>
    </Container>
  );
}
