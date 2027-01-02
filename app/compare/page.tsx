import type { Metadata } from 'next';
import { CompareClient } from './compare-client';

export const metadata: Metadata = {
  title: 'Compare Parts',
  alternates: { canonical: '/compare/' },
};

export default function ComparePage() {
  return <CompareClient />;
}
