import { NextRequest, NextResponse } from 'next/server';
import { sanitizeString, AU_STATES } from '@/app/api/_helpers';
import { getMatchingPartCountForVehicle } from '@/src/data/catalog';
import { decodeAustralianVinOrRego } from '@/src/lib/fitmentTools';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));

  const queryInput = sanitizeString(body?.query ?? body?.vin ?? body?.rego, 32);
  const rawState = sanitizeString(body?.state, 8).toUpperCase();
  const state = AU_STATES.has(rawState) ? rawState : 'SA';

  if (queryInput.length < 3) {
    return NextResponse.json({ error: 'Enter at least 3 characters for a VIN, AU registration, or engine code.' }, { status: 400 });
  }

  const decoded = decodeAustralianVinOrRego(queryInput, state);
  if (!decoded) {
    return NextResponse.json(
      {
        matched: false,
        query: queryInput.toUpperCase(),
        state,
        message: 'No instant Australian VIN or registration match found.',
      },
      { status: 404 }
    );
  }

  return NextResponse.json({
    matched: decoded.candidates.length > 0,
    ...decoded,
    candidates: decoded.candidates.map((v: any) => ({
      ...v,
      matching_parts_count: getMatchingPartCountForVehicle(v.vehicle_id),
    })),
  });
}
