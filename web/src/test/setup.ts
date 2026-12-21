import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// `server-only` throws outside the React Server Components bundler condition.
// Tests run server modules directly, so treat it as a no-op here.
vi.mock('server-only', () => ({}));

afterEach(() => {
  cleanup();
});
