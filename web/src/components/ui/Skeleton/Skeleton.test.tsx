import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Skeleton } from './Skeleton';

describe('Skeleton', () => {
  it('is decorative and accepts size props', () => {
    const { container } = render(<Skeleton shape="rect" width="60%" />);
    const el = container.firstElementChild as HTMLElement;
    expect(el).toHaveAttribute('aria-hidden', 'true');
    expect(el).toHaveAttribute('data-shape', 'rect');
    expect(el.style.width).toBe('60%');
  });
});
