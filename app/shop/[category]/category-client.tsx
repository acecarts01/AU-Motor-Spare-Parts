'use client';

import { ShopPage } from '@/src/views/ShopPage';
import type { PageSeo } from '@/src/lib/pageSeoTypes';

export function CategoryPageClient({ categorySlug, seo }: { categorySlug: string; seo?: PageSeo }) {
  return <ShopPage categorySlug={categorySlug} seo={seo} />;
}
