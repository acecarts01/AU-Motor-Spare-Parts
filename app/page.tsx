import type { Metadata } from 'next';
import { HOME_SEO } from '@/src/lib/pageSeo';
import { HomePageClient } from './home-client';

export const metadata: Metadata = {
  title: HOME_SEO.title,
  description: HOME_SEO.description,
  alternates: { canonical: '/' },
};

export default function HomePage() {
  return <HomePageClient seo={HOME_SEO} />;
}
