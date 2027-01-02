import { FAQ_ITEMS } from '../data/content';
import { SITE_CONFIG } from '../data/siteConfig';
import { TRUSTPILOT_SUMMARY } from '../data/reviews';
import type { Product } from '../types/catalog';

interface SeoMetaOptions {
  title: string;
  description: string;
  canonicalPath: string;
  jsonLd?: Record<string, unknown>[];
}

export function buildOrganizationAndLocalBusinessSchema(): Record<string, unknown>[] {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: SITE_CONFIG.siteName,
      legalName: SITE_CONFIG.legalEntity,
      url: SITE_CONFIG.canonicalBase,
      email: SITE_CONFIG.contact.salesEmail,
      telephone: SITE_CONFIG.contact.phoneDisplay,
      address: {
        '@type': 'PostalAddress',
        streetAddress: SITE_CONFIG.registeredAddress.street,
        addressLocality: SITE_CONFIG.registeredAddress.suburb,
        addressRegion: SITE_CONFIG.registeredAddress.state,
        postalCode: SITE_CONFIG.registeredAddress.postcode,
        addressCountry: 'AU',
      },
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: TRUSTPILOT_SUMMARY.score,
        reviewCount: TRUSTPILOT_SUMMARY.totalCount,
        bestRating: 5,
        worstRating: 1,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'AutoPartsStore',
      name: `${SITE_CONFIG.siteName} — ${SITE_CONFIG.legalEntity}`,
      url: SITE_CONFIG.canonicalBase,
      telephone: SITE_CONFIG.contact.phoneDisplay,
      email: SITE_CONFIG.contact.salesEmail,
      priceRange: '$$',
      currenciesAccepted: 'AUD',
      paymentAccepted: 'Bank Transfer, PayID, OSKO, Bitcoin, USDT, Zip Money, Afterpay',
      areaServed: {
        '@type': 'Country',
        name: 'Australia',
      },
      address: {
        '@type': 'PostalAddress',
        streetAddress: SITE_CONFIG.registeredAddress.street,
        addressLocality: SITE_CONFIG.registeredAddress.suburb,
        addressRegion: SITE_CONFIG.registeredAddress.state,
        postalCode: SITE_CONFIG.registeredAddress.postcode,
        addressCountry: 'AU',
      },
      openingHoursSpecification: [
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
          opens: '07:30',
          closes: '17:30',
        },
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: ['Saturday'],
          opens: '08:30',
          closes: '13:00',
        },
      ],
    },
  ];
}

export function buildProductSchema(product: Product, canonicalUrl: string): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${product.brand} ${product.part_name}`,
    sku: product.sku,
    mpn: product.oem_number,
    image: `${SITE_CONFIG.canonicalBase}${product.images[0] ?? `/images/categories/${product.category_slug}.webp`}`,
    description: product.description,
    brand: {
      '@type': 'Brand',
      name: product.brand,
    },
    offers: {
      '@type': 'Offer',
      url: canonicalUrl,
      priceCurrency: 'AUD',
      price: product.price_aud.toFixed(2),
      availability: product.in_stock
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: {
        '@type': 'Organization',
        name: SITE_CONFIG.legalEntity,
      },
    },
  };
}

export function buildFaqSchema(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_ITEMS.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

export function applySeoMetadata({ title, description, canonicalPath, jsonLd }: SeoMetaOptions): void {
  if (typeof document === 'undefined') return;
  document.title = title;

  const setMeta = (attr: 'name' | 'property', key: string, content: string) => {
    let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  };

  setMeta('name', 'description', description);
  setMeta('property', 'og:title', title);
  setMeta('property', 'og:description', description);
  setMeta('name', 'twitter:title', title);
  setMeta('name', 'twitter:description', description);

  // Strip query parameters to guarantee strict canonical URL hygiene
  const bare = canonicalPath.split('?')[0] || '/';
  const cleanPath = bare.endsWith('/') ? bare : `${bare}/`;
  const canonicalUrl = `${SITE_CONFIG.canonicalBase}${cleanPath.startsWith('/') ? cleanPath : `/${cleanPath}`}`;

  let canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonicalLink) {
    canonicalLink = document.createElement('link');
    canonicalLink.setAttribute('rel', 'canonical');
    document.head.appendChild(canonicalLink);
  }
  canonicalLink.setAttribute('href', canonicalUrl);
  setMeta('property', 'og:url', canonicalUrl);

  // Replace dynamic JSON-LD structured data scripts safely via textContent (no raw HTML injection)
  document.querySelectorAll('script[data-aasd-jsonld="true"]').forEach((n) => n.remove());
  const schemas = [...buildOrganizationAndLocalBusinessSchema(), ...(jsonLd ?? [])];
  for (const schema of schemas) {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute('data-aasd-jsonld', 'true');
    script.textContent = JSON.stringify(schema);
    document.head.appendChild(script);
  }
}
