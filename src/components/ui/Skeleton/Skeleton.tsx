import type { CSSProperties, HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import styles from './Skeleton.module.scss';

export interface SkeletonProps extends HTMLAttributes<HTMLSpanElement> {
  shape?: 'text' | 'rect' | 'circle';
  /** Any CSS length, e.g. "60%" or "var(--size-avatar)". */
  width?: CSSProperties['width'];
  height?: CSSProperties['height'];
}

/** Loading placeholder. Decorative: announce loading with a Spinner label or aria-busy. */
export function Skeleton({
  shape = 'text',
  width,
  height,
  className,
  style,
  ...rest
}: SkeletonProps) {
  return (
    <span
      aria-hidden
      className={cn(styles.root, className)}
      data-shape={shape}
      style={{ width, height, ...style }}
      {...rest}
    />
  );
}
