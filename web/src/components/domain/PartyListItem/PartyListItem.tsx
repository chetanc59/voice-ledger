import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { AmountText, type AmountDirection } from '../AmountText';
import styles from './PartyListItem.module.scss';

export interface PartyListItemProps {
  name: string;
  href: string;
  balancePaise: number;
  direction: AmountDirection;
  /** Secondary line, e.g. "Last entry 2 days ago". */
  subtitle?: string;
  /** Screen-reader prefix for the balance, e.g. "You will get". */
  balanceLabel?: string;
  className?: string;
}

function initialOf(name: string): string {
  return Array.from(name.trim())[0]?.toLocaleUpperCase() ?? '?';
}

/** A party row in a list (render inside a <ul>). The whole row is one link. */
export function PartyListItem({
  name,
  href,
  balancePaise,
  direction,
  subtitle,
  balanceLabel,
  className,
}: PartyListItemProps) {
  return (
    <li className={cn(styles.item, className)}>
      <Link href={href} className={styles.link}>
        <span className={styles.avatar} aria-hidden>
          {initialOf(name)}
        </span>
        <span className={styles.body}>
          <span className={styles.name}>{name}</span>
          {subtitle && <span className={styles.subtitle}>{subtitle}</span>}
        </span>
        <AmountText paise={balancePaise} direction={direction} srLabel={balanceLabel} />
        <ChevronRight className={styles.chevron} aria-hidden />
      </Link>
    </li>
  );
}
