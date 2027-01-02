import type { Metadata } from 'next';
import { HomePageClient } from './home-client';

export const metadata: Metadata = {
  title: 'Toyota Spare Parts Near Me | Car Parts Store Near Me — AU Auto Spares Direct',
  description:
    'Shop auto car spare parts, Japanese car parts, Ford spare parts and more. Free shipping over $199. Trusted by 1,240+ customers. AU Auto Spares Direct — your Australian car parts store.',
  alternates: { canonical: '/' },
};

export default function HomePage() {
  return <HomePageClient />;
}
