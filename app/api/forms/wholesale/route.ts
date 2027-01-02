import { NextRequest, NextResponse } from 'next/server';
import { sanitizeString, isValidEmail, AU_STATES, dispatchZohoWebhook } from '@/app/api/_helpers';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));

  const businessName = sanitizeString(body?.businessName, 140);
  const abn = sanitizeString(body?.abn, 24).replace(/\s+/g, '');
  const contactName = sanitizeString(body?.contactName, 100);
  const email = sanitizeString(body?.email, 160);
  const phone = sanitizeString(body?.phone, 32);
  const state = sanitizeString(body?.state, 10).toUpperCase();
  const monthlySpend = sanitizeString(body?.monthlySpend, 60);
  const workshopType = sanitizeString(body?.workshopType, 80);
  const notes = sanitizeString(body?.notes, 1500);

  if (businessName.length < 2 || !/^\d{11}$/.test(abn)) {
    return NextResponse.json({ error: 'Please provide your trading name and valid 11-digit Australian ABN.' }, { status: 400 });
  }
  if (!isValidEmail(email) || contactName.length < 2) {
    return NextResponse.json({ error: 'Please provide a valid trade contact name and email.' }, { status: 400 });
  }
  if (!AU_STATES.has(state)) {
    return NextResponse.json({ error: 'Please select a valid Australian state or territory.' }, { status: 400 });
  }

  const rand = crypto.getRandomValues(new Uint32Array(1))[0] % 900000 + 100000;
  const applicationRef = `TRD-${rand}`;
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

  return NextResponse.json({
    ok: true,
    application_ref: applicationRef,
    webhook_dispatched: webhookResult.dispatched,
    message: 'Trade account application lodged with AUS AUTO SPARES PTY LTD Wholesale Desk.',
  });
}
