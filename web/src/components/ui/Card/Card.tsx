import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import styles from './Card.module.scss';

export interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'section' | 'article' | 'li';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  elevation?: 'flat' | 'raised';
  tone?: 'default' | 'muted' | 'primary';
}

export function Card({
  as: Tag = 'div',
  padding = 'md',
  elevation = 'flat',
  tone = 'default',
  className,
  ...rest
}: CardProps) {
  return (
    <Tag
      className={cn(styles.root, className)}
      data-padding={padding}
      data-elevation={elevation}
      data-tone={tone}
      {...rest}
    />
  );
}
