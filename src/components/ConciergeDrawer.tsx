import { Mail, MessageSquare, Phone, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function ConciergeDrawer() {
  const { isConciergeOpen, setConciergeOpen, activeVehicleLabel, storefrontSettings, navigate } =
    useStore();

  const cleanWa = storefrontSettings.whatsappNumber.replace(/[^\d]/g, '');
  const phoneHref = `tel:${storefrontSettings.phoneDisplay.replace(/[^\d+]/g, '')}`;
  const waMessage = encodeURIComponent(
    activeVehicleLabel
      ? `Hi AU AUTO SPARES DIRECT, I need fitment help for my ${activeVehicleLabel}.`
      : 'Hi AU AUTO SPARES DIRECT, I need assistance verifying an OEM part fitment.'
  );

  return (
    <>
      {/* Subtle Native Concierge Trigger (Bottom Right, non-blocking) */}
      {!isConciergeOpen && (
        <button
          type="button"
          onClick={() => setConciergeOpen(true)}
          className="no-print fixed bottom-5 right-5 z-30 inline-flex h-11 items-center gap-2 rounded-lg border border-slate-700 bg-amber-600 px-4 text-xs font-semibold text-white shadow-lg transition-colors hover:bg-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          aria-label="Open Australian Parts Desk Contact Drawer"
        >
          <MessageSquare className="h-4 w-4 text-amber-400" aria-hidden="true" />
          <span>Parts Desk</span>
        </button>
      )}

      {isConciergeOpen && (
        <div
          className="no-print fixed bottom-5 right-5 z-40 w-[calc(100vw-2.5rem)] max-w-sm rounded-xl border border-slate-200 bg-white shadow-2xl"
          role="dialog"
          aria-label="Australian Parts Desk Support"
        >
          <div className="flex items-center justify-between rounded-t-xl bg-slate-900 px-4 py-3.5 text-white">
            <div>
              <div className="font-display text-sm font-bold">Australian Parts Desk</div>
              <div className="text-[11px] text-slate-300">Burton SA · VIN &amp; OEM Verification</div>
            </div>
            <button
              type="button"
              onClick={() => setConciergeOpen(false)}
              className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
              aria-label="Close parts desk drawer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-3 p-4 text-xs">
            <p className="leading-relaxed text-slate-600">
              Have a VIN, Australian rego plate, or OEM part number? Reach our trade counter directly — zero automated bots.
            </p>

            <a
              href={`https://wa.me/${cleanWa}?text=${waMessage}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 rounded-lg border border-slate-200 p-3 transition-colors hover:border-emerald-500 hover:bg-emerald-50/40"
            >
              <MessageSquare className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <div>
                <div className="font-semibold text-slate-900">WhatsApp Concierge</div>
                <div className="font-mono text-slate-500">{storefrontSettings.whatsappNumber}</div>
              </div>
            </a>

            <a
              href={phoneHref}
              className="flex items-center gap-3 rounded-lg border border-slate-200 p-3 transition-colors hover:border-amber-500 hover:bg-amber-50/40"
            >
              <Phone className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <div>
                <div className="font-semibold text-slate-900">Call Parts Desk</div>
                <div className="font-mono text-slate-500">{storefrontSettings.phoneDisplay}</div>
              </div>
            </a>

            <a
              href={`mailto:${storefrontSettings.supportEmail}`}
              className="flex items-center gap-3 rounded-lg border border-slate-200 p-3 transition-colors hover:border-amber-500 hover:bg-amber-50/40"
            >
              <Mail className="h-4 w-4 shrink-0 text-slate-600" aria-hidden="true" />
              <div>
                <div className="font-semibold text-slate-900">Email Support</div>
                <div className="font-mono text-slate-500">{storefrontSettings.supportEmail}</div>
              </div>
            </a>

            <button
              type="button"
              onClick={() => {
                setConciergeOpen(false);
                navigate('/contact');
              }}
              className="w-full rounded-sm bg-amber-600 py-2.5 text-center font-semibold text-white hover:bg-amber-700"
            >
              Open Full Fitment Enquiry Form
            </button>

            <div className="pt-1 text-center text-[11px] text-slate-400">
              {storefrontSettings.businessHours}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
