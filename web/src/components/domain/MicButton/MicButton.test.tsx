import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MicButton, type MicState } from './MicButton';

const labels: Record<MicState, string> = {
  idle: 'Tap and speak',
  recording: 'Listening',
  processing: 'Understanding',
  error: 'Try again',
};

describe('MicButton', () => {
  it('is an unpressed button when idle', () => {
    const onClick = vi.fn();
    render(<MicButton labels={labels} onClick={onClick} />);
    const button = screen.getByRole('button', { name: 'Tap and speak' });
    expect(button).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('sets aria-pressed while recording', () => {
    render(<MicButton labels={labels} state="recording" />);
    expect(screen.getByRole('button', { name: 'Listening' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('is busy and disabled while processing', () => {
    render(<MicButton labels={labels} state="processing" />);
    const button = screen.getByRole('button', { name: 'Understanding' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('shows the error caption', () => {
    render(<MicButton labels={labels} state="error" />);
    expect(screen.getByRole('button')).toHaveAttribute('data-state', 'error');
    expect(screen.getByText('Try again')).toBeInTheDocument();
  });
});
