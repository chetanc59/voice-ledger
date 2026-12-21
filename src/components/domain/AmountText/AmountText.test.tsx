import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AmountText } from './AmountText';

describe('AmountText', () => {
  it('formats paise with Indian grouping', () => {
    render(<AmountText paise={12_500_050} data-testid="amt" />);
    expect(screen.getByTestId('amt')).toHaveTextContent('₹1,25,000.50');
  });

  it('sets the direction and an accessible prefix', () => {
    render(
      <AmountText paise={50_000} direction="payable" srLabel="You will give" data-testid="amt" />,
    );
    const el = screen.getByTestId('amt');
    expect(el).toHaveAttribute('data-direction', 'payable');
    expect(el).toHaveTextContent('You will give: ₹500');
  });

  it('rejects negative paise', () => {
    expect(() => render(<AmountText paise={-1} />)).toThrow(RangeError);
  });
});
