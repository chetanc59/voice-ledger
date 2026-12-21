import { getTranslations } from 'next-intl/server';
import { Container } from '@/components/ui/Container';
import { Stack } from '@/components/ui/Stack';
import { Heading, Text } from '@/components/ui/Text';
import { LoginForm } from './LoginForm';
import styles from './page.module.scss';

export async function generateMetadata() {
  const t = await getTranslations('auth');
  return { title: t('title') };
}

export default async function LoginPage() {
  const t = await getTranslations('auth');
  return (
    <Container as="main" className={styles.page}>
      <Stack gap={6}>
        <Stack gap={2}>
          <Heading level={1} size="lg">
            {t('title')}
          </Heading>
          <Text tone="muted">{t('subtitle')}</Text>
        </Stack>
        <LoginForm />
      </Stack>
    </Container>
  );
}
