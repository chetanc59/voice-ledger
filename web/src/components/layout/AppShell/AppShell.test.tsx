import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AppShell } from './AppShell';

describe('AppShell', () => {
  it('renders main content and the navigation slot', () => {
    render(
      <AppShell nav={<nav aria-label="Main">nav</nav>}>
        <p>Page</p>
      </AppShell>,
    );
    expect(screen.getByRole('main')).toHaveTextContent('Page');
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
  });
});
