import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BalanceSummary } from './BalanceSummary';

describe('BalanceSummary', () => {
  it('shows both totals in a labelled region', () => {
    render(
      <BalanceSummary
        receivablePaise={10_000_000}
        payablePaise={250_050}
        labels={{ title: 'Balance', receivable: 'You will get', payable: 'You will give' }}
      />,
    );
    const region = screen.getByRole('region', { name: 'Balance' });
    expect(within(region).getByText('₹1,00,000')).toBeInTheDocument();
    expect(within(region).getByText('₹2,500.50')).toBeInTheDocument();
    expect(within(region).getByText('You will get')).toBeInTheDocument();
  });
});
