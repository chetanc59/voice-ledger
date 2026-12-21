import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ToastProvider, useToast } from './Toast';

function Trigger({ tone }: { tone?: 'info' | 'success' | 'danger' }) {
  const { show } = useToast();
  return (
    <button type="button" onClick={() => show({ message: 'Saved', tone, duration: 1000 })}>
      Show
    </button>
  );
}

describe('Toast', () => {
  it('shows a status message and dismisses it', () => {
    render(
      <ToastProvider dismissLabel="Dismiss">
        <Trigger tone="success" />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Show' }));
    expect(screen.getByRole('status')).toHaveTextContent('Saved');
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('uses role="alert" for errors and auto-dismisses', () => {
    vi.useFakeTimers();
    render(
      <ToastProvider dismissLabel="Dismiss">
        <Trigger tone="danger" />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Show' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Saved');
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    vi.useRealTimers();
  });

  it('throws outside the provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Trigger />)).toThrow(/ToastProvider/);
  });
});
