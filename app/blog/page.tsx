import type { Metadata } from 'next';
import { BlogClient } from './blog-client';

export const metadata: Metadata = {
  title: 'Blog — Car Parts Guides & News',
  description: 'Expert guides on car parts, maintenance tips, 4x4 upgrades and Australian vehicle compliance. AU Auto Spares Direct blog.',
  alternates: { canonical: '/blog/' },
};

export default function BlogPage() {
  return <BlogClient />;
}
