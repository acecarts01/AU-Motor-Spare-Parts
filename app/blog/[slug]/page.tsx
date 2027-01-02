import type { Metadata } from 'next';
import { BlogArticleClient } from './blog-article-client';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const title = slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  return {
    title: `${title} — Blog`,
    alternates: { canonical: `/blog/${slug}/` },
  };
}

export default async function BlogArticlePage({ params }: Props) {
  const { slug } = await params;
  return <BlogArticleClient slug={slug} />;
}
