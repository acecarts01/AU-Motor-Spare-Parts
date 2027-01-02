import type { Metadata } from 'next';
import { AboutClient } from './about-client';

export const metadata: Metadata = {
  title: 'About Us',
  description: 'AU Auto Spares Direct — Australian-owned auto parts supplier dispatching from Burton SA and Brisbane QLD. ABN 43 649 658 579.',
  alternates: { canonical: '/about/' },
};

export default function AboutPage() {
  return <AboutClient />;
}
