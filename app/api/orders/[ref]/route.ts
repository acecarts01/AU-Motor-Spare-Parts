import { NextRequest, NextResponse } from 'next/server';
import { sanitizeString } from '@/app/api/_helpers';
import type { OrderRecord } from '@/src/types/catalog';

const seedOrders = new Map<string, OrderRecord>([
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

type Props = { params: Promise<{ ref: string }> };

export async function GET(_req: NextRequest, { params }: Props) {
  const { ref } = await params;
  const cleanRef = sanitizeString(ref, 40).toUpperCase();
  const order = seedOrders.get(cleanRef);
  if (!order) {
    return NextResponse.json({ error: 'Order reference not found. Verify your AASD-YYYYMMDD-XXXX code.' }, { status: 404 });
  }
  return NextResponse.json({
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
}
