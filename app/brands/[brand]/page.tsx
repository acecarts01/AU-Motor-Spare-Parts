import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CATEGORIES } from '@/src/data/categories';
import { PRODUCTS } from '@/src/data/products';
import { BRAND_BY_SLUG, BRANDS, brandsOf } from '@/src/data/taxonomy';
import { getBrandSeo } from '@/src/lib/pageSeo';
import { CategoryPageClient } from '../../shop/[category]/category-client';

type Props = { params: Promise<{ brand: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return BRANDS.map((b) => ({ brand: b.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { brand } = await params;
  const match = BRAND_BY_SLUG.get(brand);
  if (!match) return {};
  const seo = getBrandSeo(brand, match.name);
  return {
    title: { absolute: seo.title },
    description: seo.description,
    alternates: { canonical: `/brands/${brand}/` },
  };
}

export default async function BrandPage({ params }: Props) {
  const { brand } = await params;
  const match = BRAND_BY_SLUG.get(brand);
  if (!match) notFound();
  const slugs = new Set(PRODUCTS.filter((p) => brandsOf(p.brand).includes(match.name)).map((p) => p.category_slug));
  return (
    <CategoryPageClient
      key={brand}
      brand={match.name}
      seo={getBrandSeo(brand, match.name)}
      links={CATEGORIES.filter((c) => slugs.has(c.slug)).map((c) => ({ label: c.name, href: `/shop/${c.slug}/` }))}
    />
  );
}
