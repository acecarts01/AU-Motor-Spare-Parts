'use client';

import { ProductDetailPage } from '@/src/views/ProductDetailPage';

export function ProductDetailClient({ categorySlug, slug }: { categorySlug: string; slug: string }) {
  return <ProductDetailPage categorySlug={categorySlug} slug={slug} />;
}
