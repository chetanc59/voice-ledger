'use client';

import { TriangleAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { EmptyState } from '@/components/ui/EmptyState';
import styles from './status-page.module.scss';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('errors');

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Container as="main" className={styles.page}>
      <EmptyState
        icon={<TriangleAlert />}
        title={t('genericTitle')}
        description={t('genericDescription')}
        action={<Button onClick={reset}>{t('retry')}</Button>}
      />
    </Container>
  );
}
