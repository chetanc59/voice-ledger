'use client';

import type { SummaryDto } from '@voice-ledger/shared';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { BalanceSummary } from '@/components/domain/BalanceSummary';
import { Skeleton } from '@/components/ui/Skeleton';
import { Stack } from '@/components/ui/Stack';
import { Text } from '@/components/ui/Text';
import { api } from '@/lib/api-client';

/** Totals from GET /api/summary (computed in SQL from the ledger). */
export function HomeSummary() {
  const t = useTranslations();
  const [state, setState] = useState<{ summary?: SummaryDto; failed?: boolean }>({});

  useEffect(() => {
    let cancelled = false;
    api.summary().then(
      (summary) => !cancelled && setState({ summary }),
      () => !cancelled && setState({ failed: true }),
    );
    return () => {
      cancelled = true;
    };
  }, []);

  if (state.failed) return <Text tone="danger">{t('home.summaryFailed')}</Text>;
  if (!state.summary) {
    return (
      <Stack direction="horizontal" gap={3} aria-busy="true">
        <Skeleton shape="rect" />
        <Skeleton shape="rect" />
      </Stack>
    );
  }
  return (
    <BalanceSummary
      receivablePaise={state.summary.totalReceivablePaise}
      payablePaise={state.summary.totalPayablePaise}
      labels={{
        title: t('balance.title'),
        receivable: t('balance.receivable'),
        payable: t('balance.payable'),
      }}
    />
  );
}
