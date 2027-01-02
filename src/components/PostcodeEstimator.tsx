import { Clock, MapPin, Truck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { estimateAustralianDelivery, type PostcodeDeliveryEstimate } from '../lib/auShipping';

interface PostcodeEstimatorProps {
  priceAud: number;
  dangerousGoods: boolean;
  bulkyFreight?: boolean;
}

const POSTCODE_STORAGE_KEY = 'aasd_au_postcode_v1';

export function PostcodeEstimator({
  priceAud,
  dangerousGoods,
  bulkyFreight,
}: PostcodeEstimatorProps) {
  const [postcode, setPostcode] = useState('');
  const [estimate, setEstimate] = useState<PostcodeDeliveryEstimate | null>(null);
  const [invalidInput, setInvalidInput] = useState(false);

  useEffect(() => {
    try {
      setPostcode(window.localStorage.getItem(POSTCODE_STORAGE_KEY) || '');
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (postcode.length === 4) {
      const res = estimateAustralianDelivery(postcode, {
        priceAud,
        dangerousGoods,
        bulkyFreight,
      });
      setEstimate(res);
      setInvalidInput(res === null);
    } else {
      setEstimate(null);
      setInvalidInput(false);
    }
  }, [postcode, priceAud, dangerousGoods, bulkyFreight]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = postcode.replace(/\D/g, '').slice(0, 4);
    const res = estimateAustralianDelivery(cleaned, {
      priceAud,
      dangerousGoods,
      bulkyFreight,
    });
    setEstimate(res);
    setInvalidInput(res === null);
    if (res) {
      try {
        window.localStorage.setItem(POSTCODE_STORAGE_KEY, cleaned);
      } catch {
        // ignore storage errors
      }
    }
  };

  return (
    <div className="mt-5 rounded-sm border border-slate-200 bg-slate-50 p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-semibold text-slate-900">
          <MapPin className="h-4 w-4 text-amber-700" aria-hidden="true" />
          <span>Australian Postcode Delivery ETA &amp; Freight</span>
        </div>
        <span className="font-mono text-[11px] text-slate-500">Hub: Burton, SA 5110</span>
      </div>

      <form onSubmit={handleSubmit} className="mt-2.5 flex gap-2">
        <input
          type="text"
          inputMode="numeric"
          maxLength={4}
          value={postcode}
          onChange={(e) => setPostcode(e.target.value.replace(/\D/g, '').slice(0, 4))}
          placeholder="Enter 4-digit AU Postcode (e.g., 5000, 3000, 4000, 6000)"
          aria-label="Australian delivery postcode"
          className="h-9 flex-1 rounded border border-slate-300 bg-white px-3 font-mono text-xs text-slate-900 focus:border-amber-500 focus:outline-none"
        />
        <button
          type="submit"
          className="h-9 rounded bg-amber-600 px-3.5 text-xs font-semibold text-white hover:bg-amber-700"
        >
          Check ETA
        </button>
      </form>

      {invalidInput && (
        <p className="mt-2 text-[11px] text-rose-700">
          Enter a valid 4-digit Australian postcode (0800–7999).
        </p>
      )}

      {estimate && (
        <div className="mt-3 space-y-2 border-t border-slate-200 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-semibold text-slate-900">
                {estimate.zoneLabel} ({estimate.postcode})
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-slate-600">
                <Truck className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                <span>{estimate.carrier}</span>
              </div>
            </div>
            <div className="text-right font-mono tabular-nums">
              <div className="text-sm font-bold text-slate-900">
                {estimate.shippingFeeAud === 0
                  ? 'FREE Shipping'
                  : `$${estimate.shippingFeeAud.toFixed(2)} AUD`}
              </div>
              <div className="font-semibold text-emerald-700">Est. {estimate.etaBusinessDays}</div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <span>{estimate.dispatchCutOffNote}</span>
          </div>
        </div>
      )}
    </div>
  );
}
