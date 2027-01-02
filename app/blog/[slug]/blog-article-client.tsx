'use client';

import { BlogPage } from '@/src/views/ContentPages';

export function BlogArticleClient({ slug }: { slug: string }) {
  return <BlogPage articleSlug={slug} />;
}
