import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Input } from './Input';

describe('Input', () => {
  it('is labelled and described by its hint', () => {
    render(<Input label="Email" hint="We send a link" />);
    const input = screen.getByRole('textbox', { name: 'Email' });
    expect(input).toHaveAccessibleDescription('We send a link');
    expect(input).not.toHaveAttribute('aria-invalid');
  });

  it('marks errors as invalid and announces them', () => {
    render(<Input label="Email" error="Enter a valid email" />);
    expect(screen.getByRole('textbox', { name: 'Email' })).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid email');
  });

  it('handles typing and forwards refs', () => {
    const onChange = vi.fn();
    const ref = createRef<HTMLInputElement>();
    render(<Input ref={ref} label="Amount" hideLabel inputMode="numeric" onChange={onChange} />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Amount' }), { target: { value: '500' } });
    expect(onChange).toHaveBeenCalled();
    expect(ref.current?.value).toBe('500');
    expect(ref.current).toHaveAttribute('inputmode', 'numeric');
  });
});
