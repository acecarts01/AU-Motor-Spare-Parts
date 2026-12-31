import { SITE_CONFIG } from '../data/siteConfig';

export interface PostcodeDeliveryEstimate {
  postcode: string;
  state: 'SA' | 'NSW' | 'ACT' | 'VIC' | 'QLD' | 'WA' | 'TAS' | 'NT';
  zoneLabel: string;
  etaBusinessDays: string;
  carrier: string;
  shippingFeeAud: number;
  isFreeEligible: boolean;
  dispatchCutOffNote: string;
}

export function estimateAustralianDelivery(
  rawPostcode: string,
  options: {
    priceAud: number;
    dangerousGoods: boolean;
    bulkyFreight?: boolean;
  }
): PostcodeDeliveryEstimate | null {
  const cleaned = rawPostcode.replace(/\D/g, '').slice(0, 4);
  if (cleaned.length !== 4) return null;
  const code = Number(cleaned);
  if (!Number.isFinite(code)) return null;

  let state: PostcodeDeliveryEstimate['state'] | null = null;
  let zoneLabel = '';
  let standardDays = '2–4 business days';
  let roadDays = '3–5 business days';

  if (code >= 5000 && code <= 5199) {
    state = 'SA';
    zoneLabel = 'Metro Adelaide & Northern Suburbs (SA Hub)';
    standardDays = 'Next Business Day (1 day)';
    roadDays = '1–2 business days';
  } else if (code >= 5200 && code <= 5999) {
    state = 'SA';
    zoneLabel = 'Regional South Australia';
    standardDays = '1–2 business days';
    roadDays = '2–3 business days';
  } else if ((code >= 3000 && code <= 3207) || (code >= 8000 && code <= 8999)) {
    state = 'VIC';
    zoneLabel = 'Metro Melbourne (VIC)';
    standardDays = '1–2 business days';
    roadDays = '2–3 business days';
  } else if (code >= 3208 && code <= 3999) {
    state = 'VIC';
    zoneLabel = 'Regional Victoria';
    standardDays = '2–3 business days';
    roadDays = '3–4 business days';
  } else if ((code >= 2000 && code <= 2234) || (code >= 1000 && code <= 1999)) {
    state = 'NSW';
    zoneLabel = 'Metro Sydney (NSW)';
    standardDays = '2–3 business days';
    roadDays = '3–4 business days';
  } else if ((code >= 2600 && code <= 2618) || (code >= 2900 && code <= 2920) || (code >= 200 && code <= 299)) {
    state = 'ACT';
    zoneLabel = 'Canberra & ACT';
    standardDays = '2–3 business days';
    roadDays = '3–4 business days';
  } else if (code >= 2235 && code <= 2999) {
    state = 'NSW';
    zoneLabel = 'Regional New South Wales';
    standardDays = '2–4 business days';
    roadDays = '3–5 business days';
  } else if ((code >= 4000 && code <= 4209) || (code >= 9000 && code <= 9999)) {
    state = 'QLD';
    zoneLabel = 'Metro Brisbane & SE Queensland';
    standardDays = '2–3 business days';
    roadDays = '3–5 business days';
  } else if (code >= 4210 && code <= 4999) {
    state = 'QLD';
    zoneLabel = 'Regional & North Queensland';
    standardDays = '3–5 business days';
    roadDays = '4–6 business days';
  } else if (code >= 6000 && code <= 6214) {
    state = 'WA';
    zoneLabel = 'Metro Perth (WA)';
    standardDays = '3–4 business days';
    roadDays = '4–6 business days';
  } else if (code >= 6215 && code <= 6999) {
    state = 'WA';
    zoneLabel = 'Regional Western Australia';
    standardDays = '4–7 business days';
    roadDays = '5–8 business days';
  } else if (code >= 7000 && code <= 7999) {
    state = 'TAS';
    zoneLabel = code <= 7199 ? 'Hobart & Southern Tasmania' : 'Launceston & Regional Tasmania';
    standardDays = '3–4 business days';
    roadDays = '4–6 business days';
  } else if (code >= 800 && code <= 999) {
    state = 'NT';
    zoneLabel = code <= 832 ? 'Darwin Metro (NT)' : 'Regional Northern Territory';
    standardDays = '4–6 business days';
    roadDays = '5–8 business days';
  }

  if (!state) return null;

  const isAdg = Boolean(options.dangerousGoods);
  const isBulky = Boolean(options.bulkyFreight);
  const isFreeEligible = !isAdg && !isBulky && options.priceAud >= SITE_CONFIG.commerce.freeShippingThreshold;
  const shippingFeeAud = isBulky
    ? SITE_CONFIG.commerce.bulkyFreightFee
    : isAdg
      ? SITE_CONFIG.commerce.dgFreightSurcharge
      : isFreeEligible
        ? 0
        : SITE_CONFIG.commerce.flatShippingFee;

  const carrier = isBulky
    ? 'TNT / StarTrack Commercial Tailgate Road'
    : isAdg
      ? 'StarTrack ADG 7.8 Compliant Road Freight'
      : 'AusPost Express / StarTrack Air & Linehaul';

  return {
    postcode: cleaned,
    state,
    zoneLabel,
    etaBusinessDays: isAdg || isBulky ? roadDays : standardDays,
    carrier,
    shippingFeeAud,
    isFreeEligible,
    dispatchCutOffNote: 'Same-day dispatch from Burton, SA 5110 on cleared orders before 2:00 PM ACST',
  };
}
