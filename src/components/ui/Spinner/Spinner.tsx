import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import { VisuallyHidden } from '../VisuallyHidden';
import styles from './Spinner.module.scss';

export interface SpinnerProps extends HTMLAttributes<HTMLSpanElement> {
  size?: 'sm' | 'md' | 'lg';
  /** Announced to screen readers. Omit when a parent already announces busy state. */
  label?: string;
}

export function Spinner({ size = 'md', label, className, ...rest }: SpinnerProps) {
  return (
    <span
      className={cn(styles.root, className)}
      data-size={size}
      role={label ? 'status' : undefined}
      aria-hidden={label ? undefined : true}
      {...rest}
    >
      <span className={styles.circle} />
      {label && <VisuallyHidden>{label}</VisuallyHidden>}
    </span>
  );
}
