'use client';

import { ShopPage } from '@/src/views/ShopPage';

export function CategoryPageClient({ categorySlug }: { categorySlug: string }) {
  return <ShopPage categorySlug={categorySlug} />;
}
