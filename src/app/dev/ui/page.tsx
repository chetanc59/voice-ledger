import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Showcase } from './Showcase';

export const metadata: Metadata = { title: 'UI showcase', robots: { index: false } };

/** Component showcase for visual checks. Not available in production builds. */
export default function DevUiPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <Showcase />;
}
