import type { MetadataRoute } from 'next';
import { ALL_PRODUCTS } from '@/src/data/catalog';
import { CATEGORIES } from '@/src/data/categories';
import { BRANDS, SUBCATEGORIES } from '@/src/data/taxonomy';

const BASE = 'https://auautosparesdirect.com';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date().toISOString();

  const staticPages: MetadataRoute.Sitemap = [
    { url: `${BASE}/`, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: `${BASE}/shop/`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${BASE}/about/`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${BASE}/contact/`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${BASE}/faq/`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${BASE}/blog/`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${BASE}/wholesale/`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
  ];

  const categoryPages: MetadataRoute.Sitemap = CATEGORIES.map((cat) => ({
    url: `${BASE}/shop/${cat.slug}/`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }));

  const productPages: MetadataRoute.Sitemap = ALL_PRODUCTS.map((p) => ({
    url: `${BASE}/parts/${p.category_slug}/${p.slug}/`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }));

  const listingPages: MetadataRoute.Sitemap = [
    '/brands/',
    ...BRANDS.map((b) => `/brands/${b.slug}/`),
    ...SUBCATEGORIES.map((s) => `/shop/${s.categorySlug}/${s.slug}/`),
  ].map((path) => ({ url: `${BASE}${path}`, lastModified: now, changeFrequency: 'weekly' as const, priority: 0.7 }));

  return [...staticPages, ...categoryPages, ...listingPages, ...productPages];
}
