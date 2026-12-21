import { NotebookPen } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { BalanceSummary } from '@/components/domain/BalanceSummary';
import { PageHeader } from '@/components/layout/PageHeader';
import { Container } from '@/components/ui/Container';
import { EmptyState } from '@/components/ui/EmptyState';
import { Stack } from '@/components/ui/Stack';
import { HomeMic } from './HomeMic';
import styles from './page.module.scss';

export default async function HomePage() {
  const t = await getTranslations();

  return (
    <>
      <PageHeader title={t('home.title')} subtitle={t('common.appName')} />
      <Container className={styles.content}>
        <Stack gap={6}>
          <BalanceSummary
            receivablePaise={0}
            payablePaise={0}
            labels={{
              title: t('balance.title'),
              receivable: t('balance.receivable'),
              payable: t('balance.payable'),
            }}
          />
          <div className={styles.mic}>
            <HomeMic />
          </div>
          <EmptyState
            icon={<NotebookPen />}
            title={t('home.emptyTitle')}
            description={t('home.emptyDescription')}
          />
        </Stack>
      </Container>
    </>
  );
}
