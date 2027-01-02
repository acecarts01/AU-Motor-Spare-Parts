'use client';

import { HomePage as HomePageInner } from '@/src/views/HomePage';
import type { PageSeo } from '@/src/lib/pageSeoTypes';

export function HomePageClient({ seo }: { seo: PageSeo }) {
  return <HomePageInner seo={seo} />;
}
