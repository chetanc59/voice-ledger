import { fireEvent, render, screen } from '@testing-library/react';
import { Inbox } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';
import { EmptyState } from './EmptyState';

describe('EmptyState', () => {
  it('renders title, description and a working action', () => {
    const onClick = vi.fn();
    render(
      <EmptyState
        icon={<Inbox />}
        title="No entries yet"
        description="Speak your first entry"
        action={
          <button type="button" onClick={onClick}>
            Start
          </button>
        }
      />,
    );
    expect(screen.getByRole('heading', { name: 'No entries yet' })).toBeInTheDocument();
    expect(screen.getByText('Speak your first entry')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});
