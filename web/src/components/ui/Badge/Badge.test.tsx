import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Badge } from './Badge';

describe('Badge', () => {
  it('renders text with its tone', () => {
    render(<Badge tone="warning">Due</Badge>);
    expect(screen.getByText('Due')).toHaveAttribute('data-tone', 'warning');
  });

  it('defaults to neutral', () => {
    render(<Badge>New</Badge>);
    expect(screen.getByText('New')).toHaveAttribute('data-tone', 'neutral');
  });
});
