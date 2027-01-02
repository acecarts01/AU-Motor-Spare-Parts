import { CheckCircle2, Package, Printer, Search, Truck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CryptoQrPaymentPanel } from '../components/CryptoQrPaymentPanel';
import { TaxInvoiceModal } from '../components/TaxInvoiceModal';
import { useStore } from '../context/StoreContext';
import { applySeoMetadata } from '../lib/seo';
import { lookupOrderInFirestore } from '../lib/storefrontDb';
import type { PaymentMethod } from '../types/catalog';

interface TrackedOrderResponse {
  order_ref: string;
  created_at: string;
  status: string;
  payment_method: PaymentMethod;
  destination: string;
  vehicle_summary?: string;
  items: Array<{
    sku: string;
    part_name: string;
    brand: string;
    oem_number: string;
    unit_price_aud: number;
    quantity: number;
    dangerous_goods: boolean;
  }>;
  subtotal_aud?: number;
  crypto_discount_aud?: number;
  shipping_aud?: number;
  total_aud: number;
  gst_included_aud: number;
  has_dangerous_goods: boolean;
  courier_tracking?: string;
}

const STAGES = [
  'Awaiting Payment',
  'Payment Verified',
  'Picking at Burton SA Hub',
  'Dispatched via StarTrack',
  'Delivered',
];

export function TrackOrderPage() {
  const { searchParams } = useStore();
  const initialRef = searchParams.get('ref') ?? '';

  const [orderRefInput, setOrderRefInput] = useState(initialRef);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<TrackedOrderResponse | null>(null);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);

  useEffect(() => {
    applySeoMetadata({
      title: 'Track Your Auto Parts Order — AU AUTO SPARES DIRECT',
      description:
        'Check real-time dispatch and StarTrack / TNT road freight status for your AU AUTO SPARES DIRECT order dispatched from Burton, SA 5110.',
      canonicalPath: '/track-order',
    });
  }, []);

  const lookupOrder = async (refToLookup: string) => {
    const cleaned = refToLookup.trim().toUpperCase();
    if (!cleaned) return;
    setLoading(true);
    setError(null);
    try {
      // 1. Check persisted Firestore order_lookups first
      try {
        const fsOrder = await lookupOrderInFirestore(cleaned);
        if (fsOrder) {
          setOrder(fsOrder);
          setLoading(false);
          return;
        }
      } catch {
        // Fall through to server lookup if Firestore offline or sample ref
      }

      // 2. Fall back to Express API (covers seeded sample references)
      const res = await fetch(`/api/orders/${encodeURIComponent(cleaned)}`);
      const data = await res.json();
      if (!res.ok) {
        setOrder(null);
        setError(data.error || 'Order reference not found.');
      } else {
        setOrder(data as TrackedOrderResponse);
      }
    } catch {
      setError('Unable to reach order tracking service. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialRef) {
      setOrderRefInput(initialRef);
      lookupOrder(initialRef);
    }
  }, [initialRef]);

  const currentStageIdx = order ? Math.max(0, STAGES.indexOf(order.status)) : -1;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-semibold text-amber-800">AusPost Express · StarTrack · TNT Road Freight</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
          Track Your Australian Parts Order
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Enter the <span className="font-mono">AASD-YYYYMMDD-XXXX</span> reference generated at checkout to verify payment clearing and dispatch status from our Burton, SA 5110 warehouse.
        </p>
      </div>

      {/* Lookup Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          lookupOrder(orderRefInput);
        }}
        className="mt-8 flex flex-col gap-3 sm:flex-row"
      >
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={orderRefInput}
            onChange={(e) => setOrderRefInput(e.target.value)}
            placeholder="e.g., AASD-20261228-4821"
            className="h-12 w-full rounded-sm border border-slate-300 bg-white pl-10 pr-4 font-mono text-sm uppercase focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="h-12 rounded-sm bg-amber-600 px-6 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
        >
          {loading ? 'Searching...' : 'Track Order'}
        </button>
      </form>

      {/* Quick Sample References */}
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <span>Sample dispatch records:</span>
        {['AASD-20261228-4821', 'AASD-20261230-9104'].map((ref) => (
          <button
            key={ref}
            type="button"
            onClick={() => {
              setOrderRefInput(ref);
              lookupOrder(ref);
            }}
            className="font-mono font-semibold text-amber-800 underline hover:text-amber-950"
          >
            {ref}
          </button>
        ))}
      </div>

      {error && (
        <div className="mt-6 rounded-sm border border-rose-200 bg-rose-50 p-4 text-xs font-medium text-rose-800">
          {error}
        </div>
      )}

      {order && (
        <div className="mt-8 space-y-6 border border-slate-200 bg-white p-6">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-center">
            <div>
              <div className="font-mono text-xs text-slate-500">Order Reference</div>
              <div className="font-mono text-xl font-bold text-slate-900">{order.order_ref}</div>
            </div>
            <div className="flex flex-wrap items-center gap-4 sm:justify-end">
              <div className="text-left sm:text-right">
                <div className="text-xs text-slate-500">Current Status</div>
                <div className="text-sm font-semibold text-amber-800">{order.status}</div>
              </div>
              <button
                type="button"
                onClick={() => setShowInvoiceModal(true)}
                className="inline-flex h-10 items-center gap-1.5 rounded-sm border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-900 hover:border-slate-900"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Print GST Tax Invoice</span>
              </button>
            </div>
          </div>

          {/* Progress Steps */}
          <ol className="grid grid-cols-1 gap-3 sm:grid-cols-5">
            {STAGES.map((stage, idx) => {
              const completed = idx <= currentStageIdx;
              return (
                <li
                  key={stage}
                  className={`rounded-sm border p-3 text-xs ${
                    completed
                      ? 'border-amber-500 bg-amber-50/50 text-slate-900'
                      : 'border-slate-200 bg-slate-50 text-slate-400'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-semibold">
                    <CheckCircle2
                      className={`h-3.5 w-3.5 shrink-0 ${completed ? 'text-amber-700' : 'text-slate-300'}`}
                      aria-hidden="true"
                    />
                    <span className="font-mono">0{idx + 1}</span>
                  </div>
                  <div className="mt-1 font-medium leading-snug">{stage}</div>
                </li>
              );
            })}
          </ol>

          <div className="grid grid-cols-1 gap-4 border-y border-slate-200 py-5 text-xs sm:grid-cols-3">
            <div className="flex items-start gap-2">
              <Truck className="mt-0.5 h-4 w-4 text-amber-700" aria-hidden="true" />
              <div>
                <div className="font-semibold text-slate-900">Destination</div>
                <div className="text-slate-600">{order.destination}</div>
                {order.courier_tracking && (
                  <div className="mt-0.5 font-mono text-amber-800">Connote: {order.courier_tracking}</div>
                )}
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Package className="mt-0.5 h-4 w-4 text-amber-700" aria-hidden="true" />
              <div>
                <div className="font-semibold text-slate-900">Freight Classification</div>
                <div className="text-slate-600">
                  {order.has_dangerous_goods ? 'ADG 7.8 Licensed Road Express' : 'Standard Australian Express'}
                </div>
              </div>
            </div>
            <div>
              <div className="font-semibold text-slate-900">Order Total</div>
              <div className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                ${order.total_aud.toFixed(2)} AUD
              </div>
              <div className="text-slate-500">Incl. ${order.gst_included_aud.toFixed(2)} GST</div>
            </div>
          </div>

          {order.status === 'Awaiting Payment' &&
            (order.payment_method === 'bank_transfer' ||
              order.payment_method === 'btc' ||
              order.payment_method === 'usdt_trc20' ||
              order.payment_method === 'usdt_erc20') && (
              <div className="border-b border-slate-200 pb-6">
                <CryptoQrPaymentPanel
                  orderRef={order.order_ref}
                  paymentMethod={order.payment_method}
                  totalAud={order.total_aud}
                  cryptoDiscountAud={order.crypto_discount_aud}
                  compact
                />
              </div>
            )}

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Verified Line Items
            </h2>
            <ul className="mt-2 divide-y divide-slate-100 text-xs">
              {order.items.map((item) => (
                <li key={item.sku} className="flex items-center justify-between gap-4 py-3">
                  <div>
                    <div className="font-semibold text-slate-900">
                      {item.quantity}x {item.part_name}
                    </div>
                    <div className="font-mono text-[11px] text-slate-500">
                      {item.brand} · SKU {item.sku} · OEM {item.oem_number}
                    </div>
                  </div>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    ${(item.unit_price_aud * item.quantity).toFixed(2)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {showInvoiceModal && order && (
        <TaxInvoiceModal
          invoice={{
            order_ref: order.order_ref,
            created_at: order.created_at,
            status: order.status,
            payment_method: order.payment_method,
            destination: order.destination,
            vehicle_summary: order.vehicle_summary,
            items: order.items,
            subtotal_aud:
              order.subtotal_aud ??
              order.items.reduce((sum, i) => sum + i.unit_price_aud * i.quantity, 0),
            crypto_discount_aud: order.crypto_discount_aud ?? 0,
            shipping_aud:
              order.shipping_aud ??
              Math.max(
                0,
                Number(
                  (
                    order.total_aud -
                    order.items.reduce((sum, i) => sum + i.unit_price_aud * i.quantity, 0)
                  ).toFixed(2)
                )
              ),
            gst_included_aud: order.gst_included_aud,
            total_aud: order.total_aud,
            has_dangerous_goods: order.has_dangerous_goods,
            courier_tracking: order.courier_tracking,
          }}
          onClose={() => setShowInvoiceModal(false)}
        />
      )}
    </div>
  );
}
