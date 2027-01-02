import { NextResponse } from 'next/server';
import { SITE_CONFIG } from '@/src/data/siteConfig';

export function GET() {
  return NextResponse.json({ ok: true, entity: SITE_CONFIG.legalEntity, abn: SITE_CONFIG.abn });
}
