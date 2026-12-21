import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import styles from './AppShell.module.scss';

export interface AppShellProps {
  children: ReactNode;
  /** Bottom navigation (usually <BottomNav />). */
  nav?: ReactNode;
  className?: string;
}

/** Page frame: scrolling main content with room for the fixed bottom navigation. */
export function AppShell({ children, nav, className }: AppShellProps) {
  return (
    <div className={cn(styles.shell, className)} data-has-nav={nav ? true : undefined}>
      <main id="main" className={styles.main}>
        {children}
      </main>
      {nav}
    </div>
  );
}
