import QRCode from 'qrcode';

export interface CryptoRatesAud {
  btcAud: number; // AUD per 1 BTC
  usdtAud: number; // AUD per 1 USDT
  source: 'live' | 'indicative';
  fetchedAt: number;
}

const FALLBACK_RATES: CryptoRatesAud = {
  btcAud: 152400,
  usdtAud: 1.54,
  source: 'indicative',
  fetchedAt: Date.now(),
};

let cachedRates: CryptoRatesAud | null = null;

export async function fetchAudCryptoRates(): Promise<CryptoRatesAud> {
  const now = Date.now();
  if (cachedRates && now - cachedRates.fetchedAt < 60_000) {
    return cachedRates;
  }

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);
    const res = await fetch(
      'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,tether&vs_currencies=aud',
      { signal: controller.signal }
    );
    window.clearTimeout(timer);
    if (!res.ok) throw new Error('Rate fetch failed');
    const data = (await res.json()) as {
      bitcoin?: { aud?: number };
      tether?: { aud?: number };
    };
    const btcAud = Number(data?.bitcoin?.aud);
    const usdtAud = Number(data?.tether?.aud);
    if (Number.isFinite(btcAud) && btcAud > 1000 && Number.isFinite(usdtAud) && usdtAud > 0.5) {
      cachedRates = {
        btcAud,
        usdtAud,
        source: 'live',
        fetchedAt: now,
      };
      return cachedRates;
    }
  } catch {
    // Graceful fallback to indicative AUD rates
  }

  cachedRates = { ...FALLBACK_RATES, fetchedAt: now };
  return cachedRates;
}

export async function generateQrDataUrl(payload: string): Promise<string> {
  return QRCode.toDataURL(payload, {
    width: 196,
    margin: 1,
    color: {
      dark: '#0F172A',
      light: '#FFFFFF',
    },
    errorCorrectionLevel: 'M',
  });
}
