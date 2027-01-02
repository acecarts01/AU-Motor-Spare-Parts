import type { Metadata } from 'next';
import { ShopPageClient } from './shop-client';

export const metadata: Metadata = {
  title: 'Shop All Car Parts & Accessories',
  description:
    'Browse our full range of auto spare parts — brakes, filters, suspension, batteries, 4x4 accessories and more. Free shipping over $199 Australia-wide.',
  alternates: { canonical: '/shop/' },
};

export default function ShopPage() {
  return <ShopPageClient />;
}
