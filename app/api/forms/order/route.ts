import { NextRequest, NextResponse } from 'next/server';
import {
  sanitizeString,
  isValidEmail,
  isValidAuPostcode,
  AU_STATES,
  ALLOWED_PAYMENT_METHODS,
  dispatchZohoWebhook,
  generateOrderRef,
} from '@/app/api/_helpers';
import { PRODUCT_BY_SKU } from '@/src/data/catalog';
import { SITE_CONFIG } from '@/src/data/siteConfig';
import type { OrderRecord, PaymentMethod } from '@/src/types/catalog';

const orderStore = new Map<string, OrderRecord>();

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));

  const paymentMethod = sanitizeString(body?.paymentMethod, 32) as PaymentMethod;
  if (!ALLOWED_PAYMENT_METHODS.has(paymentMethod)) {
    return NextResponse.json(
      {
        error:
          'Unsupported payment method. Accepted methods are Direct Bank Transfer (EFT/PayID/OSKO), BTC, USDT, Zip Money, Afterpay, or WhatsApp Order Concierge.',
      },
      { status: 400 }
    );
  }

  const customerName = sanitizeString(body?.customerName, 100);
  const customerEmail = sanitizeString(body?.customerEmail, 160);
  const customerPhone = sanitizeString(body?.customerPhone, 32);
  const shippingAddress = sanitizeString(body?.shippingAddress, 200);
  const suburb = sanitizeString(body?.suburb, 80);
  const state = sanitizeString(body?.state, 10).toUpperCase();
  const postcode = sanitizeString(body?.postcode, 10);
  const vehicleSummary = sanitizeString(body?.vehicleSummary, 160);
  const rawItems = Array.isArray(body?.items) ? body.items : [];

  if (customerName.length < 2 || !isValidEmail(customerEmail) || customerPhone.length < 8) {
    return NextResponse.json({ error: 'Please complete your contact name, valid email, and Australian phone number.' }, { status: 400 });
  }
  if (shippingAddress.length < 5 || suburb.length < 2 || !AU_STATES.has(state) || !isValidAuPostcode(postcode)) {
    return NextResponse.json({ error: 'Please provide a complete Australian physical delivery address and 4-digit postcode.' }, { status: 400 });
  }
  if (rawItems.length === 0 || rawItems.length > 40) {
    return NextResponse.json({ error: 'Your cart must contain between 1 and 40 line items.' }, { status: 400 });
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
      return NextResponse.json({ error: `Invalid SKU or quantity in order payload (${sku || 'unknown'}).` }, { status: 400 });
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
    return NextResponse.json(
      {
        error:
          'ADG 7.8 Compliance: Orders containing batteries, oils, or aerosols require a physical street or workshop address (no PO Boxes or Parcel Lockers).',
      },
      { status: 400 }
    );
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

  return NextResponse.json({ ok: true, order: record });
}
