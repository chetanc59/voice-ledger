import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import styles from './Container.module.scss';

export interface ContainerProps extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'main' | 'section';
}

/** Centres content with side padding, capped at the desktop content width. */
export function Container({ as: Tag = 'div', className, ...rest }: ContainerProps) {
  return <Tag className={cn(styles.root, className)} {...rest} />;
}
