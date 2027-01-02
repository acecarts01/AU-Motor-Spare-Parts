import { Check, Copy, ExternalLink, ShieldCheck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { SITE_CONFIG } from '../data/siteConfig';

interface AbnVerificationTriggerProps {
  label?: string;
  variant?: 'light' | 'dark' | 'inline';
  className?: string;
}

/**
 * Displays an interactive "ABN Verified" trigger without exposing raw ABN/ACN digits
 * directly on the page. Clicking reveals the verified ASIC / ABR registration modal.
 */
export function AbnVerificationTrigger({
  label = 'ABN Verified · Click to Verify',
  variant = 'light',
  className = '',
}: AbnVerificationTriggerProps) {
  const [open, setOpen] = useState(false);
  const [copiedField, setCopiedField] = useState<'abn' | 'acn' | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const handleCopy = (field: 'abn' | 'acn', value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedField(field);
    window.setTimeout(() => {
      setCopiedField((prev) => (prev === field ? null : prev));
    }, 1800);
  };

  const abnDigitsOnly = SITE_CONFIG.abn.replace(/\s+/g, '');

  const triggerStyles =
    variant === 'dark'
      ? 'inline-flex items-center gap-1.5 text-left font-medium text-amber-400 underline decoration-amber-400/50 underline-offset-4 transition-colors hover:text-amber-300'
      : variant === 'inline'
        ? 'inline-flex items-center gap-1 align-baseline font-semibold text-amber-800 underline decoration-amber-700/50 underline-offset-2 transition-colors hover:text-amber-950'
        : 'inline-flex items-center gap-1.5 text-left font-semibold text-emerald-700 underline decoration-emerald-600/50 underline-offset-4 transition-colors hover:text-emerald-900';

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`${triggerStyles} ${className}`}
      >
        <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="abn-verify-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-[1px]"
            onClick={() => setOpen(false)}
          >
            <div
              className="w-full max-w-md border border-slate-200 bg-white text-slate-900 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-slate-900 px-5 py-4 text-white">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-400" aria-hidden="true" />
                  <div>
                    <h2 id="abn-verify-modal-title" className="font-display text-sm font-bold">
                      ABN-Verified Australian Business
                    </h2>
                    <p className="text-[11px] text-slate-300">
                      Official ASIC &amp; Australian Business Register Details
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close ABN verification details"
                  className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Body */}
              <div className="space-y-4 p-5">
                <div className="border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
                  <strong>Active Australian Entity:</strong> Registered for 10% Australian GST with
                  full GST tax invoices issued on every order.
                </div>

                <dl className="divide-y divide-slate-100 border border-slate-200 text-xs">
                  <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                    <dt className="text-slate-500">Legal Entity</dt>
                    <dd className="text-right font-semibold text-slate-900">
                      {SITE_CONFIG.legalEntity}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                    <dt className="text-slate-500">Australian Business Number (ABN)</dt>
                    <dd className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {SITE_CONFIG.abn}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy('abn', SITE_CONFIG.abn)}
                        className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 hover:border-slate-400"
                      >
                        {copiedField === 'abn' ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" aria-hidden="true" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                    <dt className="text-slate-500">Australian Company Number (ACN)</dt>
                    <dd className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {SITE_CONFIG.acn}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy('acn', SITE_CONFIG.acn)}
                        className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 hover:border-slate-400"
                      >
                        {copiedField === 'acn' ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" aria-hidden="true" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </dd>
                  </div>

                  <div className="flex items-start justify-between gap-3 px-3.5 py-2.5">
                    <dt className="shrink-0 text-slate-500">ASIC Status</dt>
                    <dd className="text-right text-slate-700">{SITE_CONFIG.asicStatus}</dd>
                  </div>

                  <div className="flex items-start justify-between gap-3 px-3.5 py-2.5">
                    <dt className="shrink-0 text-slate-500">Registered Office</dt>
                    <dd className="text-right text-slate-700">
                      {SITE_CONFIG.registeredAddress.formatted}
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <a
                    href={`https://abr.business.gov.au/ABN/View/${abnDigitsOnly}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 hover:text-amber-950 hover:underline"
                  >
                    <span>Verify on ABR (abr.business.gov.au)</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="rounded-sm bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
