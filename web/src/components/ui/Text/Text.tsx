import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import styles from './Text.module.scss';

export type TextTone =
  'default' | 'muted' | 'subtle' | 'primary' | 'danger' | 'success' | 'inherit';
export type TextWeight = 'regular' | 'medium' | 'bold';

export interface TextProps extends HTMLAttributes<HTMLElement> {
  as?: 'p' | 'span' | 'div' | 'label' | 'strong' | 'small';
  variant?: 'body' | 'bodyLarge' | 'small' | 'caption';
  tone?: TextTone;
  weight?: TextWeight;
  align?: 'start' | 'center' | 'end';
  truncate?: boolean;
}

export function Text({
  as: Tag = 'p',
  variant = 'body',
  tone = 'default',
  weight,
  align,
  truncate,
  className,
  ...rest
}: TextProps) {
  return (
    <Tag
      className={cn(styles.text, truncate && styles.truncate, className)}
      data-variant={variant}
      data-tone={tone}
      data-weight={weight}
      data-align={align}
      {...rest}
    />
  );
}

export interface HeadingProps extends HTMLAttributes<HTMLHeadingElement> {
  /** Semantic level (h1-h4). */
  level?: 1 | 2 | 3 | 4;
  /** Visual size; defaults from the level so the outline and look can differ. */
  size?: 'sm' | 'md' | 'lg' | 'xl';
  tone?: TextTone;
  align?: 'start' | 'center' | 'end';
}

const DEFAULT_SIZE = { 1: 'xl', 2: 'lg', 3: 'md', 4: 'sm' } as const;

export function Heading({
  level = 2,
  size,
  tone = 'default',
  align,
  className,
  ...rest
}: HeadingProps) {
  const Tag = `h${level}` as const;
  return (
    <Tag
      className={cn(styles.heading, className)}
      data-size={size ?? DEFAULT_SIZE[level]}
      data-tone={tone}
      data-align={align}
      {...rest}
    />
  );
}
