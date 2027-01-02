import type { Metadata } from 'next';
import { FaqClient } from './faq-client';

export const metadata: Metadata = {
  title: 'FAQ — Frequently Asked Questions',
  description: 'Common questions about ordering, shipping, fitment, returns and warranties at AU Auto Spares Direct.',
  alternates: { canonical: '/faq/' },
};

export default function FaqPage() {
  return <FaqClient />;
}
