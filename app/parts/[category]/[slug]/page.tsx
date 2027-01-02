import type { Metadata } from 'next';
import { ALL_PRODUCTS, PRODUCT_BY_SLUG } from '@/src/data/catalog';
import { ProductDetailClient } from './product-client';

type Props = { params: Promise<{ category: string; slug: string }> };

export async function generateStaticParams() {
  return ALL_PRODUCTS.map((p) => ({
    category: p.category_slug,
    slug: p.slug,
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category, slug } = await params;
  const product = PRODUCT_BY_SLUG.get(slug);
  if (!product) {
    return { title: 'Product Not Found' };
  }
  return {
    title: `${product.part_name} — ${product.brand}`,
    description: `Buy ${product.part_name} by ${product.brand}. OEM ${product.oem_number}. $${product.price_aud.toFixed(2)} AUD incl. GST. Free shipping over $199. AU Auto Spares Direct.`,
    alternates: { canonical: `/parts/${category}/${slug}/` },
  };
}

export default async function ProductPage({ params }: Props) {
  const { category, slug } = await params;
  return <ProductDetailClient categorySlug={category} slug={slug} />;
}
