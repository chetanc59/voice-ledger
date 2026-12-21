import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import styles from './PageHeader.module.scss';

export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  /** Shows a back link when set. */
  back?: { href: string; label: string };
  /** Right-aligned actions (IconButtons etc.). */
  actions?: ReactNode;
  className?: string;
}

/** Sticky page title bar with optional back link and actions. */
export function PageHeader({ title, subtitle, back, actions, className }: PageHeaderProps) {
  return (
    <header className={cn(styles.header, className)}>
      <div className={styles.inner}>
        {back && (
          <Link href={back.href} className={styles.back} aria-label={back.label} title={back.label}>
            <ArrowLeft aria-hidden />
          </Link>
        )}
        <div className={styles.titles}>
          <h1 className={styles.title}>{title}</h1>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        </div>
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
    </header>
  );
}
