import type { Metadata } from 'next';
import { WholesaleClient } from './wholesale-client';

export const metadata: Metadata = {
  title: 'Wholesale & Trade Accounts',
  description: 'Trade pricing for workshops, fleet managers and resellers. Apply for a wholesale account at AU Auto Spares Direct.',
  alternates: { canonical: '/wholesale/' },
};

export default function WholesalePage() {
  return <WholesaleClient />;
}
