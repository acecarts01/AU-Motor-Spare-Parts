// Server only: importing this from a client component would ship the whole keyword list to browsers.
import { CATEGORY_BY_SLUG } from '../data/categories';
import pageSeo from '../data/pageSeo.json';
import { PRODUCTS } from '../data/products';
import { SITE_CONFIG } from '../data/siteConfig';
import type { Product } from '../data/types';
import type { PageSeo } from './pageSeoTypes';

type Pick = { primary?: string; supporting: string[] };
const data = pageSeo as Record<'categories' | 'subcategories' | 'brands' | 'products', Record<string, Pick>>;

const ACRONYMS = ['DBA', 'NGK', 'UHF', 'GME', 'LED', 'DPF', 'EGR', 'ABS', 'MAF', 'AC', 'CV', 'VE', 'VF', 'ARB', 'TJM', 'KYB', '4WD', 'ATF', 'CVT', 'OEM', '12V'];
const CASING = new Map(
  [...PRODUCTS.flatMap((p) => p.brand.split(' ')), ...ACRONYMS].map((w) => [w.toLowerCase(), w])
);

const titleCase = (kw: string) =>
  kw
    .split(' ')
    .map((w) => CASING.get(w) ?? w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

const list = (items: string[]) =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;

export const HOME_SEO: PageSeo = {
  title: 'Toyota Spare Parts Near Me | Car Parts Store Near Me — AU Auto Spares Direct',
  description:
    'Shop auto car spare parts, Japanese car parts, Ford spare parts and more. Free shipping over $199. Trusted by 1,240+ customers. AU Auto Spares Direct — your Australian car parts store.',
  h1: 'Toyota spare parts near me, delivered Australia-wide.',
};

export function getCategorySeo(slug: string): PageSeo | undefined {
  const cat = CATEGORY_BY_SLUG.get(slug);
  const pick = data.categories[slug];
  if (!cat || !pick?.primary) return undefined;
  const main = titleCase(pick.primary);
  const more = pick.supporting.map(titleCase);
  return {
    title: `${main} | ${SITE_CONFIG.siteName}`,
    description: `Shop ${list([main, ...more.slice(0, 2)])} online. Free shipping over $${SITE_CONFIG.commerce.freeShippingThreshold}, dispatched from SA & QLD.`,
    h1: `${cat.name}: ${main}`,
    intro: more.length ? `${cat.description} Also shop ${list(more)}.` : cat.description,
  };
}

function listingSeo(pick: Pick | undefined, fallback: string, intro: string): PageSeo {
  const main = pick?.primary ? titleCase(pick.primary) : fallback;
  const more = (pick?.supporting ?? []).map(titleCase);
  return {
    title: `${main} | ${SITE_CONFIG.siteName}`,
    description: `Shop ${list([main, ...more.slice(0, 2)])} online. Free shipping over $${SITE_CONFIG.commerce.freeShippingThreshold}, dispatched from SA & QLD.`,
    h1: main,
    intro: more.length ? `${intro} Also shop ${list(more)}.` : intro,
  };
}

export function getSubcategorySeo(categorySlug: string, slug: string, name: string): PageSeo {
  return listingSeo(
    data.subcategories[`${categorySlug}/${slug}`],
    `${name} Australia`,
    `${name} in our ${CATEGORY_BY_SLUG.get(categorySlug)?.name ?? ''} range, listed with verified Australian vehicle fitment.`
  );
}

export function getBrandSeo(slug: string, name: string): PageSeo {
  return listingSeo(data.brands[slug], `${name} Parts Australia`, `${name} parts stocked by ${SITE_CONFIG.siteName}, listed with verified Australian vehicle fitment.`);
}

export function getProductSeo(product: Product): PageSeo {
  const pick = data.products[product.slug];
  const price = `$${product.price_aud.toFixed(2)} AUD incl. GST`;
  const shipping = `Free shipping over $${SITE_CONFIG.commerce.freeShippingThreshold}.`;
  if (!pick?.primary) {
    return {
      title: `${product.part_name} | ${SITE_CONFIG.siteName}`,
      description: `Buy ${product.part_name}. OEM ${product.oem_number}. ${price}. ${shipping}`,
      h1: product.part_name,
    };
  }
  const main = titleCase(pick.primary);
  const more = pick.supporting.slice(0, 2).map(titleCase);
  return {
    title: `${main} | ${product.brand} ${product.sku}`,
    description: `${main}: ${product.brand} OEM ${product.oem_number}, ${price}. ${more.length ? `For shoppers after ${list(more)}. ` : ''}${shipping}`,
    h1: product.part_name,
    intro: `Shopping for ${list([main, ...pick.supporting.map(titleCase)])}? This ${product.brand} part is listed with verified vehicle fitment below.`,
  };
}
