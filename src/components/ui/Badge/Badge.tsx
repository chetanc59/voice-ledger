import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import styles from './Badge.module.scss';

export type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export function Badge({ tone = 'neutral', className, ...rest }: BadgeProps) {
  return <span className={cn(styles.root, className)} data-tone={tone} {...rest} />;
}
