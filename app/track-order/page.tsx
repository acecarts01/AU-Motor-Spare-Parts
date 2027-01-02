import type { Metadata } from 'next';
import { TrackOrderClient } from './track-client';

export const metadata: Metadata = {
  title: 'Track Your Order',
  alternates: { canonical: '/track-order/' },
};

export default function TrackOrderPage() {
  return <TrackOrderClient />;
}
