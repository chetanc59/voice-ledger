import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PageHeader } from './PageHeader';

describe('PageHeader', () => {
  it('renders the page title as h1', () => {
    render(<PageHeader title="Parties" subtitle="12 people" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Parties' })).toBeInTheDocument();
    expect(screen.getByText('12 people')).toBeInTheDocument();
  });

  it('renders an accessible back link and actions', () => {
    render(
      <PageHeader
        title="Ramesh"
        back={{ href: '/parties', label: 'Back' }}
        actions={<button type="button">Call</button>}
      />,
    );
    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/parties');
    expect(screen.getByRole('button', { name: 'Call' })).toBeInTheDocument();
  });
});
