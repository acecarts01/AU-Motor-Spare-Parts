import { SITE_CONFIG } from '@/src/data/siteConfig';

export function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 160;
}

export function isValidAuPostcode(postcode: string): boolean {
  return /^\d{4}$/.test(postcode);
}

export const AU_STATES = new Set(['NSW', 'VIC', 'QLD', 'SA', 'WA', 'TAS', 'NT', 'ACT']);

export const ALLOWED_PAYMENT_METHODS = new Set([
  'bank_transfer',
  'btc',
  'usdt_trc20',
  'usdt_erc20',
  'zip_money',
  'afterpay',
  'whatsapp',
]);

function isSafeWebhookUrl(rawUrl: string | undefined): URL | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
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

export async function dispatchZohoWebhook(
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

export function generateOrderRef(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const rand = crypto.getRandomValues(new Uint16Array(1))[0] % 9000 + 1000;
  return `AASD-${y}${m}${d}-${rand}`;
}
