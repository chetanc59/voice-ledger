import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Select } from './Select';

const options = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिन्दी' },
];

describe('Select', () => {
  it('renders a labelled combobox with options', () => {
    render(<Select label="Language" options={options} defaultValue="en" hint="App language" />);
    const select = screen.getByRole('combobox', { name: 'Language' });
    expect(select).toHaveAccessibleDescription('App language');
    expect(screen.getAllByRole('option')).toHaveLength(2);
  });

  it('calls onChange with the chosen value', () => {
    const onChange = vi.fn();
    render(<Select label="Language" options={options} defaultValue="en" onChange={onChange} />);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'hi' } });
    expect(onChange).toHaveBeenCalledOnce();
    expect(screen.getByRole('combobox')).toHaveValue('hi');
  });

  it('shows errors', () => {
    render(
      <Select
        label="Language"
        options={options}
        error="Pick one"
        placeholder="Choose"
        defaultValue=""
      />,
    );
    expect(screen.getByRole('combobox')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Pick one');
  });
});
