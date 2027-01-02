import type { Metadata } from 'next';
import { CATEGORIES } from '@/src/data/categories';
import { getCategorySeo } from '@/src/lib/pageSeo';
import { SUBCATEGORIES } from '@/src/data/taxonomy';
import { CategoryPageClient } from './category-client';

type Props = { params: Promise<{ category: string }> };

export async function generateStaticParams() {
  return CATEGORIES.map((cat) => ({ category: cat.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  const seo = getCategorySeo(category);
  const cat = CATEGORIES.find((c) => c.slug === category);
  const name = cat?.name ?? category;
  return {
    title: seo ? { absolute: seo.title } : `${name} — Car Parts & Accessories`,
    description: seo?.description ?? `Shop ${name.toLowerCase()} for all major Australian vehicles. Quality brands, fast dispatch from SA & QLD. Free shipping over $199.`,
    alternates: { canonical: `/shop/${category}/` },
  };
}

export default async function CategoryPage({ params }: Props) {
  const { category } = await params;
  const links = SUBCATEGORIES.filter((s) => s.categorySlug === category).map((s) => ({
    label: s.name,
    href: `/shop/${category}/${s.slug}/`,
  }));
  return <CategoryPageClient categorySlug={category} seo={getCategorySeo(category)} links={links} />;
}
