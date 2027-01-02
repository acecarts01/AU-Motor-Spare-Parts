import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PRODUCTS } from '@/src/data/products';
import { BRANDS, brandsOf, SUBCATEGORIES } from '@/src/data/taxonomy';
import { getSubcategorySeo } from '@/src/lib/pageSeo';
import { CategoryPageClient } from '../category-client';

type Props = { params: Promise<{ category: string; subcategory: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return SUBCATEGORIES.map((s) => ({ category: s.categorySlug, subcategory: s.slug }));
}

const find = (category: string, slug: string) =>
  SUBCATEGORIES.find((s) => s.categorySlug === category && s.slug === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category, subcategory } = await params;
  const sub = find(category, subcategory);
  if (!sub) return {};
  const seo = getSubcategorySeo(category, subcategory, sub.name);
  return {
    title: { absolute: seo.title },
    description: seo.description,
    alternates: { canonical: `/shop/${category}/${subcategory}/` },
  };
}

export default async function SubcategoryPage({ params }: Props) {
  const { category, subcategory } = await params;
  const sub = find(category, subcategory);
  if (!sub) notFound();
  const stocked = new Set(
    PRODUCTS.filter((p) => p.category_slug === category && p.subcategory_id === sub.name).flatMap((p) => brandsOf(p.brand))
  );
  return (
    <CategoryPageClient
      key={subcategory}
      categorySlug={category}
      subcategory={sub.name}
      seo={getSubcategorySeo(category, subcategory, sub.name)}
      links={BRANDS.filter((b) => stocked.has(b.name)).map((b) => ({ label: b.name, href: `/brands/${b.slug}/` }))}
    />
  );
}
