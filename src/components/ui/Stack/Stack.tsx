import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import styles from './Stack.module.scss';

/** Keys of the spacing scale in _tokens.scss. */
export type SpaceToken = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 8 | 10 | 12 | 16;

export interface StackProps extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'section' | 'ul' | 'ol' | 'nav' | 'header' | 'footer' | 'form' | 'main';
  direction?: 'vertical' | 'horizontal';
  gap?: SpaceToken;
  align?: 'start' | 'center' | 'end' | 'stretch' | 'baseline';
  justify?: 'start' | 'center' | 'end' | 'between';
  wrap?: boolean;
}

export function Stack({
  as: Tag = 'div',
  direction = 'vertical',
  gap = 4,
  align,
  justify,
  wrap = false,
  className,
  ...rest
}: StackProps) {
  return (
    <Tag
      className={cn(styles.root, styles[`gap${gap}`], wrap && styles.wrap, className)}
      data-direction={direction}
      data-align={align}
      data-justify={justify}
      {...rest}
    />
  );
}
