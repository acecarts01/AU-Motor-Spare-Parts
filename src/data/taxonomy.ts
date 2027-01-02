import { CATEGORIES } from './categories';
import { PRODUCTS } from './products';

export const slugify = (s: string) =>
  s.replace(/\([^)]*\)/g, ' ').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const BRAND_ALIASES: Record<string, string> = { 'Roadsafe 4WD': 'Roadsafe' };

// A combo kit such as "DBA + Bendix" belongs to both brands.
export const brandsOf = (brand: string) => brand.split(' + ').map((b) => BRAND_ALIASES[b] ?? b);

export const BRANDS = [...new Set(PRODUCTS.flatMap((p) => brandsOf(p.brand)))]
  .sort((a, b) => a.localeCompare(b))
  .map((name) => ({ name, slug: slugify(name) }));

export const BRAND_BY_SLUG = new Map(BRANDS.map((b) => [b.slug, b]));

export const SUBCATEGORIES = CATEGORIES.flatMap((c) =>
  c.subcategories
    .filter((name) => PRODUCTS.some((p) => p.category_slug === c.slug && p.subcategory_id === name))
    .map((name) => ({ categorySlug: c.slug, name, slug: slugify(name) }))
);

export const subcategoryPath = (categorySlug: string, name: string) => `/shop/${categorySlug}/${slugify(name)}`;
