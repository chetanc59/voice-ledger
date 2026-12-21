import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import { AmountText } from '../AmountText';
import styles from './BalanceSummary.module.scss';

export interface BalanceSummaryProps {
  receivablePaise: number;
  payablePaise: number;
  labels: { title: string; receivable: string; payable: string };
  className?: string;
}

/** Totals the shop will get and will give. */
export function BalanceSummary({
  receivablePaise,
  payablePaise,
  labels,
  className,
}: BalanceSummaryProps) {
  return (
    <section aria-label={labels.title} className={cn(styles.root, className)}>
      <Card padding="md" className={styles.tile} data-direction="receivable">
        <span className={styles.label}>
          <ArrowDownLeft aria-hidden className={styles.icon} />
          {labels.receivable}
        </span>
        <AmountText paise={receivablePaise} direction="receivable" size="lg" />
      </Card>
      <Card padding="md" className={styles.tile} data-direction="payable">
        <span className={styles.label}>
          <ArrowUpRight aria-hidden className={styles.icon} />
          {labels.payable}
        </span>
        <AmountText paise={payablePaise} direction="payable" size="lg" />
      </Card>
    </section>
  );
}
