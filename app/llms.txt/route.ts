import { NextResponse } from 'next/server';
import { ALL_PRODUCTS } from '@/src/data/catalog';
import { CATEGORIES } from '@/src/data/categories';
import { SITE_CONFIG } from '@/src/data/siteConfig';

export function GET() {
  const text = `# ${SITE_CONFIG.siteName}
> ${SITE_CONFIG.tagline}

## Verified Australian Operating Entity
- Legal Entity: ${SITE_CONFIG.legalEntity}
- ABN: ${SITE_CONFIG.abn}
- ACN: ${SITE_CONFIG.acn}
- ASIC Status: ${SITE_CONFIG.asicStatus}
- Registered Office & Primary Warehouse: ${SITE_CONFIG.registeredAddress.formatted}
- Coverage: Australia Nationwide (NSW, VIC, QLD, SA, WA, TAS, ACT, NT)
- Currency: AUD ($) inclusive of 10% Australian GST

## Consolidated SKU + Fitment Architecture
- Total Physical Consolidated SKUs: ${ALL_PRODUCTS.length}
- Categories: ${CATEGORIES.length}
- Canonical Product URL Pattern: https://${SITE_CONFIG.domain}/parts/{category-slug}/{product-slug}
- Zero duplicate fitment URLs; vehicle compatibility is served via relational matrix tables.

## Accepted Payment Methods
- Direct Bank Transfer (EFT / PayID / OSKO)
- Cryptocurrency (BTC, USDT TRC20/ERC20 with 5% discount)
- Buy Now Pay Later (Zip Money, Afterpay)
- Direct WhatsApp Order Concierge (${SITE_CONFIG.contact.whatsappDisplay})
- Note: Credit/debit cards and PayPal are not accepted.

## Compliance
- Australian Design Rules (ADR), ACCC Australian Consumer Law, and ADG 7.8 Dangerous Goods road freight compliance.
`;

  return new NextResponse(text, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
