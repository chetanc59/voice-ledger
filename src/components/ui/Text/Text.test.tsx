import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Heading, Text } from './Text';

describe('Text', () => {
  it('renders a paragraph with variant and tone', () => {
    render(
      <Text variant="small" tone="muted">
        Hello
      </Text>,
    );
    const el = screen.getByText('Hello');
    expect(el.tagName).toBe('P');
    expect(el).toHaveAttribute('data-variant', 'small');
    expect(el).toHaveAttribute('data-tone', 'muted');
  });

  it('supports other elements', () => {
    render(<Text as="span">Inline</Text>);
    expect(screen.getByText('Inline').tagName).toBe('SPAN');
  });
});

describe('Heading', () => {
  it('renders the semantic level with a default size', () => {
    render(<Heading level={1}>Title</Heading>);
    const heading = screen.getByRole('heading', { level: 1, name: 'Title' });
    expect(heading).toHaveAttribute('data-size', 'xl');
  });

  it('lets size differ from level', () => {
    render(
      <Heading level={3} size="lg">
        Section
      </Heading>,
    );
    expect(screen.getByRole('heading', { level: 3 })).toHaveAttribute('data-size', 'lg');
  });
});
