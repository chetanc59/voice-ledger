import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BottomNav } from './BottomNav';

const pathname = vi.hoisted(() => ({ current: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => pathname.current }));

const items = [
  { href: '/', label: 'Home', icon: <svg /> },
  { href: '/parties', label: 'Parties', icon: <svg /> },
  { href: '/settings', label: 'Settings', icon: <svg /> },
];

describe('BottomNav', () => {
  it('is a labelled navigation with links', () => {
    render(<BottomNav items={items} label="Main" />);
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
    expect(screen.getAllByRole('link')).toHaveLength(3);
  });

  it('marks the current page, including nested routes', () => {
    pathname.current = '/parties/123';
    render(<BottomNav items={items} label="Main" />);
    expect(screen.getByRole('link', { name: 'Parties' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current');
  });
});
