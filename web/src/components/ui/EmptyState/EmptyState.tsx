import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Heading, Text } from '../Text';
import styles from './EmptyState.module.scss';

export interface EmptyStateProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title: string;
  description?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  headingLevel?: 2 | 3;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  headingLevel = 2,
  className,
  ...rest
}: EmptyStateProps) {
  return (
    <div className={cn(styles.root, className)} {...rest}>
      {icon && (
        <span className={styles.icon} aria-hidden>
          {icon}
        </span>
      )}
      <Heading level={headingLevel} size="sm" align="center">
        {title}
      </Heading>
      {description && (
        <Text tone="muted" align="center" className={styles.description}>
          {description}
        </Text>
      )}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}
