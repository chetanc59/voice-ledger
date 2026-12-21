import { fireEvent, render, screen } from '@testing-library/react';
import { X } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';
import { IconButton } from './IconButton';

describe('IconButton', () => {
  it('uses the label as its accessible name and hides the icon', () => {
    const { container } = render(<IconButton label="Close" icon={<X />} />);
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
    expect(container.querySelector('svg')?.closest('[aria-hidden]')).not.toBeNull();
  });

  it('calls onClick', () => {
    const onClick = vi.fn();
    render(<IconButton label="Close" icon={<X />} onClick={onClick} variant="primary" />);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});
