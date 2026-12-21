import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import { formatInr, type FormatInrOptions } from '@voice-ledger/shared';
import { VisuallyHidden } from '@/components/ui/VisuallyHidden';
import styles from './AmountText.module.scss';

export type AmountDirection = 'receivable' | 'payable' | 'neutral';

export interface AmountTextProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** Integer paise, never negative. Direction carries the sign. */
  paise: number;
  direction?: AmountDirection;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  paiseDisplay?: FormatInrOptions['paise'];
  /**
   * Screen-reader prefix such as "You will get", so meaning is not carried by colour alone.
   */
  srLabel?: string;
}

/** Formats integer paise as INR with Indian grouping (₹1,25,000.50), coloured by direction. */
export function AmountText({
  paise,
  direction = 'neutral',
  size = 'md',
  paiseDisplay,
  srLabel,
  className,
  ...rest
}: AmountTextProps) {
  return (
    <span
      className={cn(styles.root, className)}
      data-direction={direction}
      data-size={size}
      {...rest}
    >
      {srLabel && <VisuallyHidden>{`${srLabel}: `}</VisuallyHidden>}
      {formatInr(paise, { paise: paiseDisplay })}
    </span>
  );
}
