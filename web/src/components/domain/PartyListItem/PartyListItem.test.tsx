import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PartyListItem } from './PartyListItem';

describe('PartyListItem', () => {
  it('renders a single link with name, balance and initial', () => {
    render(
      <ul>
        <PartyListItem
          name="रमेश"
          href="/parties/1"
          balancePaise={125_000}
          direction="receivable"
          subtitle="2 days ago"
          balanceLabel="You will get"
        />
      </ul>,
    );
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/parties/1');
    expect(link).toHaveAccessibleName(/रमेश.*You will get:\s?₹1,250/);
    expect(screen.getByRole('listitem')).toBeInTheDocument();
  });
});
