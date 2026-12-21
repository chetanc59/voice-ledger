import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import styles from './VisuallyHidden.module.scss';

export type VisuallyHiddenProps = HTMLAttributes<HTMLSpanElement>;

/** Hidden on screen, read by screen readers. */
export function VisuallyHidden({ className, ...rest }: VisuallyHiddenProps) {
  return <span className={cn(styles.root, className)} {...rest} />;
}
