import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Stack } from './Stack';

describe('Stack', () => {
  it('lays out children with direction and gap', () => {
    render(
      <Stack direction="horizontal" gap={2} justify="between" data-testid="stack">
        <span>a</span>
        <span>b</span>
      </Stack>,
    );
    const stack = screen.getByTestId('stack');
    expect(stack).toHaveAttribute('data-direction', 'horizontal');
    expect(stack).toHaveClass('gap2');
    expect(stack.children).toHaveLength(2);
  });

  it('can render a list', () => {
    render(
      <Stack as="ul" aria-label="Items">
        <li>One</li>
      </Stack>,
    );
    expect(screen.getByRole('list', { name: 'Items' })).toBeInTheDocument();
  });
});
