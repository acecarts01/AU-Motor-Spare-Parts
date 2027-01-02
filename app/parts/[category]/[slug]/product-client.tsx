'use client';

import { ProductDetailPage } from '@/src/views/ProductDetailPage';
import type { PageSeo } from '@/src/lib/pageSeoTypes';

export function ProductDetailClient({ categorySlug, slug, seo }: { categorySlug: string; slug: string; seo?: PageSeo }) {
  return <ProductDetailPage categorySlug={categorySlug} slug={slug} seo={seo} />;
}
