import { Users } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/layout/PageHeader';
import { Container } from '@/components/ui/Container';
import { EmptyState } from '@/components/ui/EmptyState';

export async function generateMetadata() {
  const t = await getTranslations('parties');
  return { title: t('title') };
}

export default async function PartiesPage() {
  const t = await getTranslations('parties');
  return (
    <>
      <PageHeader title={t('title')} />
      <Container>
        <EmptyState icon={<Users />} title={t('emptyTitle')} description={t('emptyDescription')} />
      </Container>
    </>
  );
}
