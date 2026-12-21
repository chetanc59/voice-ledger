import { ReceiptText } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/layout/PageHeader';
import { Container } from '@/components/ui/Container';
import { EmptyState } from '@/components/ui/EmptyState';

export default async function PartyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await getTranslations();

  return (
    <>
      <PageHeader
        title={t('parties.detailTitle')}
        subtitle={`#${id}`}
        back={{ href: '/parties', label: t('common.back') }}
      />
      <Container>
        <EmptyState icon={<ReceiptText />} title={t('parties.detailEmpty')} />
      </Container>
    </>
  );
}
