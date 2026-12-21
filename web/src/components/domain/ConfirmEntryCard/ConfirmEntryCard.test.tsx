import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmEntryCard } from './ConfirmEntryCard';

const labels = {
  title: 'Check entry',
  confirm: 'Confirm',
  discard: 'Discard',
  transcript: 'You said',
};

describe('ConfirmEntryCard', () => {
  it('shows the draft and calls confirm/discard', () => {
    const onConfirm = vi.fn();
    const onDiscard = vi.fn();
    render(
      <ConfirmEntryCard
        partyName="Ramesh"
        amountPaise={50_000}
        direction="receivable"
        kindLabel="Credit given"
        transcript="Ramesh ko 500 ka maal udhaar diya"
        labels={labels}
        onConfirm={onConfirm}
        onDiscard={onDiscard}
      />,
    );
    expect(screen.getByRole('region', { name: 'Check entry' })).toBeInTheDocument();
    expect(screen.getByText('Ramesh')).toBeInTheDocument();
    expect(screen.getByText('₹500')).toBeInTheDocument();
    expect(screen.getByText(/Ramesh ko 500/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    fireEvent.click(screen.getByRole('button', { name: 'Discard' }));
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onDiscard).toHaveBeenCalledOnce();
  });

  it('disables actions while confirming', () => {
    render(
      <ConfirmEntryCard
        partyName="Sita"
        amountPaise={100}
        direction="payable"
        kindLabel="Credit taken"
        labels={labels}
        onConfirm={() => {}}
        onDiscard={() => {}}
        confirming
      />,
    );
    expect(screen.getByRole('button', { name: 'Confirm' })).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('button', { name: 'Discard' })).toBeDisabled();
  });
});
