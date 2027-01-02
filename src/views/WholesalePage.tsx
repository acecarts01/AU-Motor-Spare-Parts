import { Check, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AbnVerificationTrigger } from '../components/AbnVerificationTrigger';
import { useStore } from '../context/StoreContext';
import { SITE_CONFIG } from '../data/siteConfig';
import { applySeoMetadata } from '../lib/seo';
import { persistWholesaleToFirestore } from '../lib/storefrontDb';

const AU_STATES = ['SA', 'QLD', 'NSW', 'VIC', 'WA', 'TAS', 'ACT', 'NT'];

export function WholesalePage() {
  const { storefrontSettings } = useStore();
  const [businessName, setBusinessName] = useState('');
  const [abn, setAbn] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [state, setState] = useState('SA');
  const [workshopType, setWorkshopType] = useState('Independent Mechanical Workshop');
  const [monthlySpend, setMonthlySpend] = useState('$2,500 - $7,500 AUD');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [applicationRef, setApplicationRef] = useState<string | null>(null);

  useEffect(() => {
    applySeoMetadata({
      title: 'Wholesale & Trade Auto Parts Accounts — AU AUTO SPARES DIRECT',
      description:
        'Apply for a trade account with AUS AUTO SPARES PTY LTD, an ABN-verified Australian supplier. Tiered mechanical workshop pricing, VIN cross-referencing, and national pallet freight.',
      canonicalPath: '/wholesale',
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/forms/wholesale', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName,
          abn,
          contactName,
          email,
          phone,
          state,
          workshopType,
          monthlySpend,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not lodge trade application.');
      } else {
        try {
          await persistWholesaleToFirestore({
            application_ref: data.application_ref,
            business_name: businessName,
            abn,
            contact_name: contactName,
            email,
            phone,
            state,
            workshop_type: workshopType,
            monthly_spend: monthlySpend,
            notes,
          });
        } catch (persistErr) {
          console.error('Wholesale Firestore persistence warning:', persistErr);
        }
        setApplicationRef(data.application_ref);
      }
    } catch {
      setError(`Network error submitting trade application. Please call ${storefrontSettings.phoneDisplay}.`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="text-xs font-semibold text-amber-800">B2B Trade &amp; Fleet Supply</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900">
            Australian Mechanical Workshop &amp; Fleet Accounts
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Direct wholesale supply from {SITE_CONFIG.legalEntity} (an ABN-verified Australian business) covering service kits, heavy-duty 4x4 brakes, diesel filtration, batteries, and commercial fleet consumables.
          </p>

          <ul className="mt-6 space-y-3 text-sm text-slate-700">
            {[
              'Tiered trade discounts across all 520 consolidated SKUs',
              'Dedicated VIN & Rego cross-reference desk in Burton, SA',
              'Same-day StarTrack & TNT linehaul + palletised ADG 7.8 battery dispatch',
              'Clean GST tax invoicing with EFT/OSKO & 5% crypto settlement options',
            ].map((benefit) => (
              <li key={benefit} className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>

          <div className="mt-8 space-y-1 border-t border-slate-200 pt-5 text-xs text-slate-600">
            <div className="font-mono font-semibold text-slate-900">{SITE_CONFIG.legalEntity}</div>
            <div>
              <AbnVerificationTrigger label="ABN Verified · Click to Verify Entity" variant="light" />
            </div>
            <div className="font-mono">{SITE_CONFIG.registeredAddress.formatted}</div>
          </div>
        </div>

        <div className="border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7">
          {applicationRef ? (
            <div className="space-y-4 py-8 text-center">
              <ShieldCheck className="mx-auto h-10 w-10 text-emerald-600" aria-hidden="true" />
              <h2 className="font-display text-xl font-bold text-slate-900">
                Trade Application Lodged
              </h2>
              <p className="text-sm text-slate-600">
                Reference <strong className="font-mono text-slate-900">{applicationRef}</strong> has been dispatched to our wholesale desk. Our trade manager will verify your ABN and respond within 1 business day.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Apply for Trade Pricing
              </h2>

              {error && (
                <div className="rounded-sm border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Business / Trading Name *</label>
                  <input
                    type="text"
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="e.g., Northern Suburbs Diesel Pty Ltd"
                    className="h-10 w-full rounded-sm border border-slate-300 px-3 text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">11-Digit Australian ABN *</label>
                  <input
                    type="text"
                    required
                    value={abn}
                    onChange={(e) => setAbn(e.target.value)}
                    placeholder="XX XXX XXX XXX"
                    className="h-10 w-full rounded-sm border border-slate-300 px-3 font-mono text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Primary Contact Name *</label>
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="h-10 w-full rounded-sm border border-slate-300 px-3 text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Trade Email *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-10 w-full rounded-sm border border-slate-300 px-3 text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Phone / Mobile *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="h-10 w-full rounded-sm border border-slate-300 px-3 text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">State / Territory *</label>
                  <select
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="h-10 w-full rounded-sm border border-slate-300 bg-white px-3 text-sm focus:border-amber-500 focus:outline-none"
                  >
                    {AU_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Business Type</label>
                  <select
                    value={workshopType}
                    onChange={(e) => setWorkshopType(e.target.value)}
                    className="h-10 w-full rounded-sm border border-slate-300 bg-white px-3 text-sm focus:border-amber-500 focus:outline-none"
                  >
                    <option>Independent Mechanical Workshop</option>
                    <option>4x4 &amp; Suspension Fitter</option>
                    <option>Auto Electrical Specialist</option>
                    <option>Commercial / Mining Fleet Operator</option>
                    <option>Regional Parts Reseller</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Est. Monthly Parts Spend</label>
                  <select
                    value={monthlySpend}
                    onChange={(e) => setMonthlySpend(e.target.value)}
                    className="h-10 w-full rounded-sm border border-slate-300 bg-white px-3 text-sm focus:border-amber-500 focus:outline-none"
                  >
                    <option>$1,000 - $2,500 AUD</option>
                    <option>$2,500 - $7,500 AUD</option>
                    <option>$7,500 - $20,000 AUD</option>
                    <option>$20,000+ AUD</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Primary Vehicle Fleet / Parts Focus</label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Toyota HiLux / Ford Ranger fleet servicing, brake & clutch rebuilds..."
                  className="w-full rounded-sm border border-slate-300 p-3 text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="h-11 w-full rounded-sm bg-amber-500 text-sm font-semibold text-white transition-colors hover:bg-amber-700 disabled:opacity-60"
              >
                {submitting ? 'Submitting to Wholesale Desk...' : 'Submit Trade Account Application'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
