import { getLocale, getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Container } from '@/components/ui/Container';
import { LanguageSwitcher } from './LanguageSwitcher';
import styles from './page.module.scss';

export async function generateMetadata() {
  const t = await getTranslations('settings');
  return { title: t('title') };
}

export default async function SettingsPage() {
  const [t, locale] = await Promise.all([getTranslations('settings'), getLocale()]);
  return (
    <>
      <PageHeader title={t('title')} />
      <Container className={styles.content}>
        <Card>
          <LanguageSwitcher current={locale} />
        </Card>
      </Container>
    </>
  );
}
