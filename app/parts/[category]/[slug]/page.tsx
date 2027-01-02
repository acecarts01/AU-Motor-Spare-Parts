import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { Metadata } from 'next';
import { ALL_PRODUCTS, PRODUCT_BY_SLUG } from '@/src/data/catalog';
import { CATEGORY_BY_SLUG } from '@/src/data/categories';
import { SITE_CONFIG } from '@/src/data/siteConfig';
import { subcategoryPath } from '@/src/data/taxonomy';
import { getProductSeo } from '@/src/lib/pageSeo';
import { buildProductSchema } from '@/src/lib/seo';
import { ProductDetailClient } from './product-client';

type Props = { params: Promise<{ category: string; slug: string }> };

export async function generateStaticParams() {
  return ALL_PRODUCTS.map((p) => ({
    category: p.category_slug,
    slug: p.slug,
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = PRODUCT_BY_SLUG.get(slug);
  if (!product) {
    return { title: 'Product Not Found' };
  }
  const seo = getProductSeo(product);
  return {
    title: { absolute: seo.title },
    description: seo.description,
    alternates: { canonical: `/parts/${product.category_slug}/${slug}/` },
  };
}

function buildJsonLd(slug: string) {
  const product = PRODUCT_BY_SLUG.get(slug);
  if (!product) return null;
  const base = SITE_CONFIG.canonicalBase;
  const url = `${base}/parts/${product.category_slug}/${product.slug}/`;
  const schema = buildProductSchema(product, url);
  const photo = product.images[0];
  // Many product photos are not uploaded yet, so never advertise a missing file.
  if (!photo || !existsSync(join(process.cwd(), 'public', photo))) {
    schema.image = `${base}/images/categories/${product.category_slug}.webp`;
  }
  const crumbs = [
    ['Home', `${base}/`],
    [CATEGORY_BY_SLUG.get(product.category_slug)?.name ?? product.category_slug, `${base}/shop/${product.category_slug}/`],
    [product.subcategory_id, `${base}${subcategoryPath(product.category_slug, product.subcategory_id)}/`],
    [product.part_name, url],
  ];
  return [
    schema,
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
    },
  ];
}

export default async function ProductPage({ params }: Props) {
  const { category, slug } = await params;
  const product = PRODUCT_BY_SLUG.get(slug);
  const jsonLd = buildJsonLd(slug);
  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
        />
      )}
      <ProductDetailClient categorySlug={category} slug={slug} seo={product ? getProductSeo(product) : undefined} />
    </>
  );
}
