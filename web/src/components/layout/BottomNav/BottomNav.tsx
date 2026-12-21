'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import styles from './BottomNav.module.scss';

export interface BottomNavItem {
  href: string;
  label: string;
  /** Rendered element, e.g. <House />. Elements (not components) can cross the server boundary. */
  icon: ReactNode;
  /** Match nested routes too (default true, except for "/"). */
  matchNested?: boolean;
}

export interface BottomNavProps {
  items: BottomNavItem[];
  /** Accessible name of the navigation landmark. */
  label: string;
  className?: string;
}

function isActive(pathname: string, item: BottomNavItem): boolean {
  if (pathname === item.href) return true;
  const nested = item.matchNested ?? item.href !== '/';
  return nested && pathname.startsWith(`${item.href}/`);
}

export function BottomNav({ items, label, className }: BottomNavProps) {
  const pathname = usePathname() ?? '/';

  return (
    <nav aria-label={label} className={cn(styles.nav, className)}>
      <ul className={styles.list}>
        {items.map((item) => {
          const active = isActive(pathname, item);
          return (
            <li key={item.href} className={styles.item}>
              <Link
                href={item.href}
                className={styles.link}
                aria-current={active ? 'page' : undefined}
              >
                <span className={styles.icon} aria-hidden>
                  {item.icon}
                </span>
                <span className={styles.label}>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
