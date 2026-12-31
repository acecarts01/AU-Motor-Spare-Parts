import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { ALL_PRODUCTS, getMatchingPartCountForVehicle, PRODUCT_BY_SKU } from './src/data/catalog.ts';
import { CATEGORIES } from './src/data/categories.ts';
import { SITE_CONFIG } from './src/data/siteConfig.ts';
import { decodeAustralianVinOrRego } from './src/lib/fitmentTools.ts';
import type { OrderRecord, PaymentMethod } from './src/types/catalog.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_PAYMENT_METHODS: ReadonlySet<PaymentMethod> = new Set([
  'bank_transfer',
  'btc',
  'usdt_trc20',
  'usdt_erc20',
  'zip_money',
  'afterpay',
  'whatsapp',
]);

const AU_STATES = new Set(['NSW', 'VIC', 'QLD', 'SA', 'WA', 'TAS', 'NT', 'ACT']);

// In-memory order registry seeded with realistic Australian dispatch records for instant Order Tracking verification
const orderStore = new Map<string, OrderRecord>([
  [
    'AASD-20261228-4821',
    {
      order_ref: 'AASD-20261228-4821',
      created_at: '2026-12-28T03:14:00.000Z',
      status: 'Dispatched via StarTrack',
      payment_method: 'bank_transfer',
      customer_name: 'Lachlan Henderson',
      customer_email: 'l.henderson@example.com.au',
      customer_phone: '0412 345 678',
      shipping_address: '42 Ruthven Street',
      suburb: 'Toowoomba',
      state: 'QLD',
      postcode: '4350',
      vehicle_summary: '2019 Toyota HiLux GUN126R / GUN136R (2.8L 1GD-FTV)',
      items: [
        {
          sku: 'DBA-KIT-HILUX',
          part_name: 'DBA T3 Slotted Front Rotors + Bendix 4WD Pad Upgrade Kit — Toyota HiLux (2005–2026)',
          brand: 'DBA + Bendix',
          oem_number: 'KIT-BRK-HILUX-FR',
          unit_price_aud: 549.0,
          quantity: 1,
          dangerous_goods: false,
        },
      ],
      subtotal_aud: 549.0,
      crypto_discount_aud: 0,
      shipping_aud: 39.0,
      gst_included_aud: 53.45,
      total_aud: 588.0,
      has_dangerous_goods: false,
      courier_tracking: 'ST-SA-88421094AU',
      webhook_dispatched: true,
    },
  ],
  [
    'AASD-20261230-9104',
    {
      order_ref: 'AASD-20261230-9104',
      created_at: '2026-12-30T01:40:00.000Z',
      status: 'Picking at Burton SA Hub',
      payment_method: 'usdt_trc20',
      customer_name: 'Craig Bannister',
      customer_email: 'c.bannister@example.com.au',
      customer_phone: '0428 991 024',
      shipping_address: '18 Blair Street',
      suburb: 'Bunbury',
      state: 'WA',
      postcode: '6230',
      vehicle_summary: '2017 Ford Ranger PX / PX2 / PX3 (3.2L P5AT)',
      items: [
        {
          sku: 'RDC-EBRH-ACCV3',
          part_name: 'Redarc Tow-Pro Elite V3 Electric Trailer Brake Controller (12V/24V)',
          brand: 'Redarc',
          oem_number: 'EBRH-ACCV3',
          unit_price_aud: 369.0,
          quantity: 1,
          dangerous_goods: false,
        },
        {
          sku: 'CEN-DIN75LMF-DSL',
          part_name: 'Century Ultra Hi-Performance DIN75LMF Battery (760 CCA) — Ford Ranger & Navara D23 Diesel',
          brand: 'Century',
          oem_number: 'CEN-145111',
          unit_price_aud: 339.0,
          quantity: 1,
          dangerous_goods: true,
        },
      ],
      subtotal_aud: 708.0,
      crypto_discount_aud: 35.4,
      shipping_aud: 24.95,
      gst_included_aud: 63.41,
      total_aud: 697.55,
      has_dangerous_goods: true,
      courier_tracking: 'TNT-DG-5510392AU',
      webhook_dispatched: true,
    },
  ],
]);

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 160;
}

function isValidAuPostcode(postcode: string): boolean {
  return /^\d{4}$/.test(postcode);
}

function isSafeWebhookUrl(rawUrl: string | undefined): URL | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    // Block loopback, link-local, metadata, and RFC1918 private addresses
    if (
      host === 'localhost' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

async function dispatchZohoWebhook(
  envVarName: 'ZOHO_CONTACT_WEBHOOK_URL' | 'ZOHO_ORDER_WEBHOOK_URL' | 'ZOHO_WHOLESALE_WEBHOOK_URL',
  payload: Record<string, unknown>
): Promise<{ dispatched: boolean; mode: 'live' | 'queued_local' }> {
  const safeUrl = isSafeWebhookUrl(process.env[envVarName]);
  if (!safeUrl) {
    return { dispatched: false, mode: 'queued_local' };
  }

  const secret = process.env.ZOHO_CLIENT_SECRET ?? '';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(safeUrl.toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(secret ? { 'X-Zoho-Client-Secret': secret } : {}),
        'X-Origin-Domain': SITE_CONFIG.domain,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    return { dispatched: res.ok, mode: 'live' };
  } catch {
    return { dispatched: false, mode: 'live' };
  } finally {
    clearTimeout(timer);
  }
}

function generateOrderRef(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const rand = crypto.randomInt(1000, 9999);
  return `AASD-${y}${m}${d}-${rand}`;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, entity: SITE_CONFIG.legalEntity, abn: SITE_CONFIG.abn });
  });

  // 1. Contact Form Webhook Handler -> ZOHO_CONTACT_WEBHOOK_URL
  app.post('/api/forms/contact', async (req, res) => {
    const name = sanitizeString(req.body?.name, 100);
    const email = sanitizeString(req.body?.email, 160);
    const phone = sanitizeString(req.body?.phone, 32);
    const vinOrRego = sanitizeString(req.body?.vinOrRego, 40);
    const vehicle = sanitizeString(req.body?.vehicle, 120);
    const subject = sanitizeString(req.body?.subject, 120);
    const message = sanitizeString(req.body?.message, 2000);

    if (name.length < 2) {
      return res.status(400).json({ error: 'Please provide your full name.' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please enter a valid Australian or business email address.' });
    }
    if (message.length < 10) {
      return res.status(400).json({ error: 'Please enter a brief description of your enquiry or part request.' });
    }

    const ticketId = `ENQ-${crypto.randomInt(100000, 999999)}`;
    const webhookResult = await dispatchZohoWebhook('ZOHO_CONTACT_WEBHOOK_URL', {
      type: 'contact_enquiry',
      ticket_id: ticketId,
      received_at: new Date().toISOString(),
      entity_abn: SITE_CONFIG.abn,
      name,
      email,
      phone,
      vin_or_rego: vinOrRego,
      vehicle,
      subject: subject || 'Parts Fitment Enquiry',
      message,
    });

    return res.status(200).json({
      ok: true,
      ticket_id: ticketId,
      webhook_dispatched: webhookResult.dispatched,
      message: 'Enquiry received by our Burton SA parts desk. Expect a reply within 2 business hours.',
    });
  });

  // 2. Wholesale / Trade Account Webhook Handler -> ZOHO_WHOLESALE_WEBHOOK_URL
  app.post('/api/forms/wholesale', async (req, res) => {
    const businessName = sanitizeString(req.body?.businessName, 140);
    const abn = sanitizeString(req.body?.abn, 24).replace(/\s+/g, '');
    const contactName = sanitizeString(req.body?.contactName, 100);
    const email = sanitizeString(req.body?.email, 160);
    const phone = sanitizeString(req.body?.phone, 32);
    const state = sanitizeString(req.body?.state, 10).toUpperCase();
    const monthlySpend = sanitizeString(req.body?.monthlySpend, 60);
    const workshopType = sanitizeString(req.body?.workshopType, 80);
    const notes = sanitizeString(req.body?.notes, 1500);

    if (businessName.length < 2 || !/^\d{11}$/.test(abn)) {
      return res.status(400).json({ error: 'Please provide your trading name and valid 11-digit Australian ABN.' });
    }
    if (!isValidEmail(email) || contactName.length < 2) {
      return res.status(400).json({ error: 'Please provide a valid trade contact name and email.' });
    }
    if (!AU_STATES.has(state)) {
      return res.status(400).json({ error: 'Please select a valid Australian state or territory.' });
    }

    const applicationRef = `TRD-${crypto.randomInt(100000, 999999)}`;
    const webhookResult = await dispatchZohoWebhook('ZOHO_WHOLESALE_WEBHOOK_URL', {
      type: 'wholesale_application',
      application_ref: applicationRef,
      received_at: new Date().toISOString(),
      business_name: businessName,
      abn,
      contact_name: contactName,
      email,
      phone,
      state,
      monthly_spend_band: monthlySpend,
      workshop_type: workshopType,
      notes,
    });

    return res.status(200).json({
      ok: true,
      application_ref: applicationRef,
      webhook_dispatched: webhookResult.dispatched,
      message: 'Trade account application lodged with AUS AUTO SPARES PTY LTD Wholesale Desk.',
    });
  });

  // 3. Order Submission Webhook Handler -> ZOHO_ORDER_WEBHOOK_URL
  // Strictly validates payment methods (NO Card / NO PayPal) and recomputes all totals server-side
  app.post('/api/forms/order', async (req, res) => {
    const paymentMethod = sanitizeString(req.body?.paymentMethod, 32) as PaymentMethod;
    if (!ALLOWED_PAYMENT_METHODS.has(paymentMethod)) {
      return res.status(400).json({
        error:
          'Unsupported payment method. Accepted methods are Direct Bank Transfer (EFT/PayID/OSKO), BTC, USDT, Zip Money, Afterpay, or WhatsApp Order Concierge.',
      });
    }

    const customerName = sanitizeString(req.body?.customerName, 100);
    const customerEmail = sanitizeString(req.body?.customerEmail, 160);
    const customerPhone = sanitizeString(req.body?.customerPhone, 32);
    const shippingAddress = sanitizeString(req.body?.shippingAddress, 200);
    const suburb = sanitizeString(req.body?.suburb, 80);
    const state = sanitizeString(req.body?.state, 10).toUpperCase();
    const postcode = sanitizeString(req.body?.postcode, 10);
    const vehicleSummary = sanitizeString(req.body?.vehicleSummary, 160);
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];

    if (customerName.length < 2 || !isValidEmail(customerEmail) || customerPhone.length < 8) {
      return res.status(400).json({ error: 'Please complete your contact name, valid email, and Australian phone number.' });
    }
    if (shippingAddress.length < 5 || suburb.length < 2 || !AU_STATES.has(state) || !isValidAuPostcode(postcode)) {
      return res.status(400).json({ error: 'Please provide a complete Australian physical delivery address and 4-digit postcode.' });
    }
    if (rawItems.length === 0 || rawItems.length > 40) {
      return res.status(400).json({ error: 'Your cart must contain between 1 and 40 line items.' });
    }

    const verifiedItems: OrderRecord['items'] = [];
    let subtotal = 0;
    let hasDangerousGoods = false;
    let hasBulkyFreight = false;

    for (const raw of rawItems) {
      const sku = sanitizeString(raw?.sku, 40);
      const qty = Number(raw?.quantity);
      const product = PRODUCT_BY_SKU.get(sku);
      if (!product || !Number.isInteger(qty) || qty < 1 || qty > 50) {
        return res.status(400).json({ error: `Invalid SKU or quantity in order payload (${sku || 'unknown'}).` });
      }
      if (product.dangerous_goods) hasDangerousGoods = true;
      if (product.bulky_freight) hasBulkyFreight = true;
      subtotal += product.price_aud * qty;
      verifiedItems.push({
        sku: product.sku,
        part_name: product.part_name,
        brand: product.brand,
        oem_number: product.oem_number,
        unit_price_aud: product.price_aud,
        quantity: qty,
        dangerous_goods: product.dangerous_goods,
      });
    }

    if (hasDangerousGoods && /\b(p\.?\s*o\.?\s*box|parcel\s*locker)\b/i.test(shippingAddress)) {
      return res.status(400).json({
        error:
          'ADG 7.8 Compliance: Orders containing batteries, oils, or aerosols require a physical street or workshop address (no PO Boxes or Parcel Lockers).',
      });
    }

    const isCrypto = paymentMethod === 'btc' || paymentMethod === 'usdt_trc20' || paymentMethod === 'usdt_erc20';
    const cryptoDiscount = isCrypto ? Number((subtotal * (SITE_CONFIG.commerce.cryptoDiscountPercent / 100)).toFixed(2)) : 0;

    let shippingAud = 0;
    if (hasBulkyFreight) {
      shippingAud = SITE_CONFIG.commerce.bulkyFreightFee;
    } else if (hasDangerousGoods) {
      shippingAud = SITE_CONFIG.commerce.dgFreightSurcharge;
    } else if (subtotal < SITE_CONFIG.commerce.freeShippingThreshold) {
      shippingAud = SITE_CONFIG.commerce.flatShippingFee;
    }

    const totalAud = Number((subtotal - cryptoDiscount + shippingAud).toFixed(2));
    const gstIncluded = Number((totalAud / 11).toFixed(2));
    const orderRef = generateOrderRef();

    const webhookResult = await dispatchZohoWebhook('ZOHO_ORDER_WEBHOOK_URL', {
      type: 'order_placed',
      order_ref: orderRef,
      created_at: new Date().toISOString(),
      payment_method: paymentMethod,
      customer: {
        name: customerName,
        email: customerEmail,
        phone: customerPhone,
        address: `${shippingAddress}, ${suburb} ${state} ${postcode}, Australia`,
      },
      vehicle_summary: vehicleSummary || null,
      items: verifiedItems,
      financials_aud: {
        subtotal_aud: Number(subtotal.toFixed(2)),
        crypto_discount_aud: cryptoDiscount,
        shipping_aud: shippingAud,
        gst_included_aud: gstIncluded,
        total_aud: totalAud,
      },
      adg_7_8_dangerous_goods: hasDangerousGoods,
    });

    const record: OrderRecord = {
      order_ref: orderRef,
      created_at: new Date().toISOString(),
      status: 'Awaiting Payment',
      payment_method: paymentMethod,
      customer_name: customerName,
      customer_email: customerEmail,
      customer_phone: customerPhone,
      shipping_address: shippingAddress,
      suburb,
      state,
      postcode,
      vehicle_summary: vehicleSummary || undefined,
      items: verifiedItems,
      subtotal_aud: Number(subtotal.toFixed(2)),
      crypto_discount_aud: cryptoDiscount,
      shipping_aud: shippingAud,
      gst_included_aud: gstIncluded,
      total_aud: totalAud,
      has_dangerous_goods: hasDangerousGoods,
      webhook_dispatched: webhookResult.dispatched,
    };

    orderStore.set(orderRef, record);

    return res.status(200).json({ ok: true, order: record });
  });

  // 4. Order Lookup Endpoint for Order Tracking Page
  app.get('/api/orders/:ref', (req, res) => {
    const ref = sanitizeString(req.params.ref, 40).toUpperCase();
    const order = orderStore.get(ref);
    if (!order) {
      return res.status(404).json({ error: 'Order reference not found. Verify your AASD-YYYYMMDD-XXXX code.' });
    }
    // Redact private street/phone details on unauthenticated lookup while showing status & dispatch suburb
    return res.json({
      order_ref: order.order_ref,
      created_at: order.created_at,
      status: order.status,
      payment_method: order.payment_method,
      destination: `${order.suburb}, ${order.state} ${order.postcode}`,
      vehicle_summary: order.vehicle_summary,
      items: order.items,
      total_aud: order.total_aud,
      gst_included_aud: order.gst_included_aud,
      has_dangerous_goods: order.has_dangerous_goods,
      courier_tracking: order.courier_tracking,
    });
  });

  // 5. llms.txt — Brand Authority & Consolidated Architecture Discovery
  app.get('/llms.txt', (_req, res) => {
    res.type('text/plain; charset=utf-8').send(`# ${SITE_CONFIG.siteName}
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
`);
  });

  // 5b. Australian VIN & State Registration Decoder API
  app.post('/api/decode-vehicle', (req, res) => {
    const queryInput = sanitizeString(req.body?.query ?? req.body?.vin ?? req.body?.rego, 32);
    const rawState = sanitizeString(req.body?.state, 8).toUpperCase();
    const state = AU_STATES.has(rawState) ? rawState : 'SA';

    if (queryInput.length < 3) {
      res.status(400).json({ error: 'Enter at least 3 characters for a VIN, AU registration, or engine code.' });
      return;
    }

    const decoded = decodeAustralianVinOrRego(queryInput, state);
    if (!decoded) {
      res.status(404).json({
        matched: false,
        query: queryInput.toUpperCase(),
        state,
        message: 'No instant Australian VIN or registration match found.',
      });
      return;
    }

    res.json({
      matched: decoded.candidates.length > 0,
      ...decoded,
      candidates: decoded.candidates.map((v) => ({
        ...v,
        matching_parts_count: getMatchingPartCountForVehicle(v.vehicle_id),
      })),
    });
  });

  // 6. robots.txt & canonical sitemap.xml
  app.get('/robots.txt', (_req, res) => {
    res
      .type('text/plain; charset=utf-8')
      .send(`User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${SITE_CONFIG.canonicalBase}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (_req, res) => {
    const base = SITE_CONFIG.canonicalBase;
    const urls = [
      '/',
      '/shop',
      '/compare',
      '/track-order',
      '/wholesale',
      '/about',
      '/blog',
      '/faq',
      '/contact',
      ...CATEGORIES.map((c) => `/shop/${c.slug}`),
      ...ALL_PRODUCTS.map((p) => `/parts/${p.category_slug}/${p.slug}`),
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${base}${u}</loc></url>`).join('\n')}
</urlset>`;
    res.type('application/xml; charset=utf-8').send(xml);
  });

  // Serve existing /images/* assets or return clean 404 so missing part photos fall back immediately to category images
  const isProd = process.env.NODE_ENV === 'production';
  const imagesRoot = path.resolve(__dirname, isProd ? 'dist/images' : 'public/images');
  app.get('/images/*', (req, res, next) => {
    const relPath = decodeURIComponent(req.path.replace(/^\/images\/+/, ''));
    const candidate = path.resolve(imagesRoot, relPath);
    if (!candidate.startsWith(imagesRoot + path.sep) || !fs.existsSync(candidate) || !fs.statSync(candidate).isFile()) {
      res.status(404).end();
      return;
    }
    next();
  });

  // Mount Vite middleware in development, or serve built dist/ in production
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`AU AUTO SPARES DIRECT listening on http://0.0.0.0:${port}`);
  });
}

startServer();
