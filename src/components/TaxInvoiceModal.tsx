import { Printer, X } from 'lucide-react';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useStore } from '../context/StoreContext';
import { SITE_CONFIG } from '../data/siteConfig';
import type { OrderRecord, PaymentMethod } from '../types/catalog';

export interface PrintableInvoiceData {
  order_ref: string;
  created_at: string;
  status: string;
  payment_method: PaymentMethod;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  shipping_address?: string;
  destination: string;
  vehicle_summary?: string;
  items: OrderRecord['items'];
  subtotal_aud: number;
  crypto_discount_aud: number;
  shipping_aud: number;
  gst_included_aud: number;
  total_aud: number;
  has_dangerous_goods: boolean;
  courier_tracking?: string;
}

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  bank_transfer: 'Direct Bank Transfer (EFT / PayID / OSKO)',
  btc: 'Cryptocurrency — Bitcoin (BTC, 5% Discount)',
  usdt_trc20: 'Cryptocurrency — USDT TRC20 (5% Discount)',
  usdt_erc20: 'Cryptocurrency — USDT ERC20 (5% Discount)',
  zip_money: 'Zip Money (Australian BNPL)',
  afterpay: 'Afterpay (Australian BNPL)',
  whatsapp: 'Direct WhatsApp Order Concierge',
};

export function TaxInvoiceModal({
  invoice,
  onClose,
}: {
  invoice: PrintableInvoiceData;
  onClose: () => void;
}) {
  const { storefrontSettings } = useStore();
  const formattedDate = new Date(invoice.created_at).toLocaleDateString('en-AU', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  useEffect(() => {
    document.body.classList.add('printing-tax-invoice');
    return () => {
      document.body.classList.remove('printing-tax-invoice');
    };
  }, []);

  return createPortal(
    <div
      className="tax-invoice-overlay fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-[1px] sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={`Australian GST Tax Invoice ${invoice.order_ref}`}
    >
      <div className="tax-invoice-sheet w-full max-w-3xl bg-white shadow-2xl">
        {/* Action Bar (Hidden in Print) */}
        <div className="no-print flex items-center justify-between border-b border-slate-200 bg-slate-900 px-6 py-3.5 text-white">
          <div className="font-mono text-xs font-semibold">
            TAX INVOICE · {invoice.order_ref}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-amber-500 px-4 text-xs font-semibold text-white hover:bg-amber-400"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-300 hover:bg-slate-800 hover:text-white"
              aria-label="Close tax invoice"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Printable ATO-Compliant Australian Tax Invoice Document */}
        <div className="p-6 text-slate-900 sm:p-10">
          {/* Top Supplier & Document Header */}
          <div className="flex flex-col justify-between gap-6 border-b-2 border-slate-900 pb-6 sm:flex-row">
            <div>
              <div className="font-display text-xl font-bold tracking-tight text-slate-900">
                {SITE_CONFIG.siteName}
              </div>
              <div className="mt-1 text-xs font-semibold text-slate-800">
                {SITE_CONFIG.legalEntity}
              </div>
              <div className="mt-0.5 font-mono text-xs text-slate-600">
                ABN {SITE_CONFIG.abn} · ACN {SITE_CONFIG.acn}
              </div>
              <div className="mt-1 text-xs text-slate-600">
                {SITE_CONFIG.registeredAddress.formatted}
              </div>
              <div className="mt-0.5 text-xs text-slate-600">
                {storefrontSettings.phoneDisplay} · {storefrontSettings.salesEmail}
              </div>
            </div>

            <div className="text-left sm:text-right">
              <div className="font-display text-2xl font-bold tracking-tight text-slate-900">
                TAX INVOICE
              </div>
              <div className="mt-1 font-mono text-sm font-semibold text-amber-800">
                {invoice.order_ref}
              </div>
              <div className="mt-1 text-xs text-slate-600">Date Issued: {formattedDate}</div>
              <div className="mt-0.5 text-xs font-semibold text-slate-800">
                Status: {invoice.status}
              </div>
              {invoice.courier_tracking && (
                <div className="mt-0.5 font-mono text-xs text-slate-600">
                  Connote: {invoice.courier_tracking}
                </div>
              )}
            </div>
          </div>

          {/* Buyer & Dispatch Metadata */}
          <div className="mt-6 grid grid-cols-1 gap-6 border-b border-slate-200 pb-6 text-xs sm:grid-cols-2">
            <div>
              <div className="font-semibold uppercase tracking-wide text-slate-500">
                Bill / Ship To
              </div>
              {invoice.customer_name && (
                <div className="mt-1 text-sm font-semibold text-slate-900">
                  {invoice.customer_name}
                </div>
              )}
              {invoice.shipping_address && (
                <div className="mt-0.5 text-slate-700">{invoice.shipping_address}</div>
              )}
              <div className="mt-0.5 text-slate-700">{invoice.destination}, Australia</div>
              {invoice.customer_email && (
                <div className="mt-0.5 text-slate-600">{invoice.customer_email}</div>
              )}
              {invoice.customer_phone && (
                <div className="font-mono text-slate-600">{invoice.customer_phone}</div>
              )}
            </div>

            <div>
              <div className="font-semibold uppercase tracking-wide text-slate-500">
                Payment &amp; Fitment Reference
              </div>
              <div className="mt-1 font-semibold text-slate-900">
                {PAYMENT_LABELS[invoice.payment_method] ?? invoice.payment_method}
              </div>
              {invoice.vehicle_summary && (
                <div className="mt-1 text-slate-700">
                  Vehicle: <span className="font-medium">{invoice.vehicle_summary}</span>
                </div>
              )}
              <div className="mt-1 text-slate-600">
                Freight Class:{' '}
                {invoice.has_dangerous_goods
                  ? 'ADG 7.8 Licensed Road Express'
                  : 'Standard Australian Express / StarTrack'}
              </div>
            </div>
          </div>

          {/* Itemized Line Items */}
          <div className="mt-6 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-300 bg-slate-50 text-slate-600">
                  <th className="px-3 py-2.5 font-semibold">SKU / OEM</th>
                  <th className="px-3 py-2.5 font-semibold">Part Description</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Qty</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Unit AUD</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Line Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {invoice.items.map((item) => (
                  <tr key={item.sku}>
                    <td className="whitespace-nowrap px-3 py-3 align-top font-mono">
                      <div className="font-semibold text-slate-900">{item.sku}</div>
                      <div className="text-[11px] text-slate-500">OEM {item.oem_number}</div>
                    </td>
                    <td className="px-3 py-3 align-top">
                      <div className="font-medium text-slate-900">{item.part_name}</div>
                      <div className="text-[11px] text-slate-500">
                        {item.brand}
                        {item.dangerous_goods ? ' · ADG 7.8 Road Freight' : ''}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right align-top font-mono tabular-nums">
                      {item.quantity}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right align-top font-mono tabular-nums">
                      ${item.unit_price_aud.toFixed(2)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right align-top font-mono font-semibold tabular-nums">
                      ${(item.unit_price_aud * item.quantity).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Financial Totals & ATO GST Statement */}
          <div className="mt-6 flex flex-col justify-between gap-6 border-t border-slate-200 pt-6 sm:flex-row">
            {/* Live Payment Settlement Instructions */}
            <div className="max-w-sm space-y-1.5 text-xs text-slate-600">
              <div className="font-semibold text-slate-900">Direct Settlement Instructions</div>
              {invoice.payment_method === 'bank_transfer' ? (
                <div className="space-y-0.5 font-mono text-[11px]">
                  <div>Account: {storefrontSettings.eftAccountName}</div>
                  <div>
                    BSB: {storefrontSettings.eftBsb} · Acc: {storefrontSettings.eftAccountNumber}
                  </div>
                  <div>PayID (OSKO): {storefrontSettings.eftPayId}</div>
                  <div className="font-semibold text-slate-900">
                    Reference: {invoice.order_ref}
                  </div>
                </div>
              ) : invoice.payment_method === 'btc' ||
                invoice.payment_method === 'usdt_trc20' ||
                invoice.payment_method === 'usdt_erc20' ? (
                <div className="space-y-0.5 font-mono text-[11px] break-all">
                  <div>
                    Wallet:{' '}
                    {invoice.payment_method === 'btc'
                      ? storefrontSettings.btcWallet
                      : invoice.payment_method === 'usdt_trc20'
                      ? storefrontSettings.usdtTrc20Wallet
                      : storefrontSettings.usdtErc20Wallet}
                  </div>
                  <div>Quote Ref {invoice.order_ref} on WhatsApp after broadcast.</div>
                </div>
              ) : (
                <p className="text-[11px]">
                  Quote reference <strong className="font-mono">{invoice.order_ref}</strong> for{' '}
                  {PAYMENT_LABELS[invoice.payment_method]} settlement via {storefrontSettings.salesEmail}.
                </p>
              )}
            </div>

            <div className="w-full space-y-1.5 font-mono text-xs tabular-nums sm:w-64">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal (incl. GST)</span>
                <span>${invoice.subtotal_aud.toFixed(2)}</span>
              </div>
              {invoice.crypto_discount_aud > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Crypto Discount (5%)</span>
                  <span>-${invoice.crypto_discount_aud.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Australian Freight</span>
                <span>{invoice.shipping_aud === 0 ? 'FREE' : `$${invoice.shipping_aud.toFixed(2)}`}</span>
              </div>
              <div className="flex justify-between border-t border-slate-300 pt-2 text-base font-bold text-slate-900">
                <span>TOTAL AUD</span>
                <span>${invoice.total_aud.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[11px] text-slate-500">
                <span>Includes 10% Australian GST</span>
                <span>${invoice.gst_included_aud.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Statutory Compliance Footer */}
          <div className="mt-8 border-t border-slate-200 pt-4 text-[10px] leading-relaxed text-slate-500">
            <p>
              This document is a Tax Invoice for Australian GST purposes issued by{' '}
              <strong>{SITE_CONFIG.legalEntity}</strong> (ABN {SITE_CONFIG.abn}). Goods come with guarantees that cannot be excluded under the Australian Consumer Law (ACCC).
            </p>
            <p className="mt-1">{SITE_CONFIG.compliance.fitmentAdvisory}</p>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
