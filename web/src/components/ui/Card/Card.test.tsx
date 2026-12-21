import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Card } from './Card';

describe('Card', () => {
  it('renders children with variant attributes', () => {
    render(
      <Card padding="lg" elevation="raised" data-testid="card">
        Body
      </Card>,
    );
    const card = screen.getByTestId('card');
    expect(card).toHaveTextContent('Body');
    expect(card).toHaveAttribute('data-padding', 'lg');
    expect(card).toHaveAttribute('data-elevation', 'raised');
  });

  it('renders a semantic element and keeps aria props', () => {
    render(
      <Card as="section" aria-label="Summary">
        x
      </Card>,
    );
    expect(screen.getByRole('region', { name: 'Summary' }).tagName).toBe('SECTION');
  });
});
