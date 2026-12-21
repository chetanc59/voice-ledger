import { FileQuestion } from 'lucide-react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Container } from '@/components/ui/Container';
import { EmptyState } from '@/components/ui/EmptyState';
import styles from './status-page.module.scss';

export default async function NotFound() {
  const t = await getTranslations('errors');
  return (
    <Container as="main" className={styles.page}>
      <EmptyState
        icon={<FileQuestion />}
        headingLevel={2}
        title={t('notFoundTitle')}
        description={t('notFoundDescription')}
        action={
          <Link href="/" className={styles.link}>
            {t('goHome')}
          </Link>
        }
      />
    </Container>
  );
}
