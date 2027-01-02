import { NextRequest, NextResponse } from 'next/server';
import { sanitizeString, isValidEmail, dispatchZohoWebhook } from '@/app/api/_helpers';
import { SITE_CONFIG } from '@/src/data/siteConfig';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));

  const name = sanitizeString(body?.name, 100);
  const email = sanitizeString(body?.email, 160);
  const phone = sanitizeString(body?.phone, 32);
  const vinOrRego = sanitizeString(body?.vinOrRego, 40);
  const vehicle = sanitizeString(body?.vehicle, 120);
  const subject = sanitizeString(body?.subject, 120);
  const message = sanitizeString(body?.message, 2000);

  if (name.length < 2) {
    return NextResponse.json({ error: 'Please provide your full name.' }, { status: 400 });
  }
  if (!isValidEmail(email)) {
    return NextResponse.json({ error: 'Please enter a valid Australian or business email address.' }, { status: 400 });
  }
  if (message.length < 10) {
    return NextResponse.json({ error: 'Please enter a brief description of your enquiry or part request.' }, { status: 400 });
  }

  const rand = crypto.getRandomValues(new Uint32Array(1))[0] % 900000 + 100000;
  const ticketId = `ENQ-${rand}`;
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

  return NextResponse.json({
    ok: true,
    ticket_id: ticketId,
    webhook_dispatched: webhookResult.dispatched,
    message: 'Enquiry received by our Burton SA parts desk. Expect a reply within 2 business hours.',
  });
}
