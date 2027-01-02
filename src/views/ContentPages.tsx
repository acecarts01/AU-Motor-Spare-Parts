import { ArrowLeft, ArrowRight, ChevronDown, Mail, MapPin, MessageSquare, Phone, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AbnVerificationTrigger } from '../components/AbnVerificationTrigger';
import { TrustpilotSlider } from '../components/TrustpilotSlider';
import { useStore } from '../context/StoreContext';
import { getCatalogStats } from '../data/catalog';
import { BLOG_ARTICLES, FAQ_ITEMS } from '../data/content';
import { SITE_CONFIG } from '../data/siteConfig';
import { applySeoMetadata, buildFaqSchema } from '../lib/seo';
import { persistEnquiryToFirestore } from '../lib/storefrontDb';

export function AboutPage() {
  const stats = getCatalogStats();

  useEffect(() => {
    applySeoMetadata({
      title: 'About AUS AUTO SPARES PTY LTD (ABN-Verified) — AU AUTO SPARES DIRECT',
      description:
        'ABN-verified Australian automotive parts supplier operated by AUS AUTO SPARES PTY LTD from 316-322 Diment Road, Burton, SA 5110 with nationwide dispatch.',
      canonicalPath: '/about',
    });
  }, []);

  return (
    <div>
      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <p className="text-xs font-semibold text-amber-800">ABN-Verified Australian Proprietary Company</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Built for precision vehicle fitment across Australia.
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-600">
          <strong>{SITE_CONFIG.siteName}</strong> is operated by{' '}
          <strong>{SITE_CONFIG.legalEntity}</strong>, an ABN-verified Australian business operating from our primary distribution warehouse at{' '}
          <strong>{SITE_CONFIG.registeredAddress.formatted}</strong>. We engineer our online catalog around a single consolidated relational SKU schema so Australian motorists and workshops never wade through duplicate listings or mismatched international part numbers.
        </p>

        <div className="mt-10 grid grid-cols-1 gap-6 border-y border-slate-200 py-8 md:grid-cols-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Registered Entity</div>
            <div className="mt-1.5 text-sm font-bold text-slate-900">{SITE_CONFIG.legalEntity}</div>
            <div className="mt-1.5 text-xs">
              <AbnVerificationTrigger label="ABN Verified · Click to View Details" variant="light" />
            </div>
            <div className="mt-1.5 text-xs text-slate-500">{SITE_CONFIG.asicStatus}</div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Registered Office &amp; Dispatch</div>
            <div className="mt-1.5 text-sm font-bold text-slate-900">Burton, South Australia</div>
            <div className="mt-1 text-xs text-slate-600">{SITE_CONFIG.registeredAddress.formatted}</div>
            <div className="mt-1 text-xs text-slate-500">East Coast Hub: Brisbane, QLD 4000</div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Catalog Scale</div>
            <div className="mt-1.5 font-mono text-sm font-bold text-slate-900 tabular-nums">
              {stats.totalSkus} Consolidated SKUs · {stats.totalFitments.toLocaleString()}+ Fitments
            </div>
            <div className="mt-1 text-xs text-slate-600">
              Covering {stats.totalVehicles} popular Australian engine variants across 12 core systems
            </div>
          </div>
        </div>

        <div className="mt-10 space-y-4 text-sm leading-relaxed text-slate-600">
          <h2 className="font-display text-xl font-bold text-slate-900">
            Regulatory Compliance: ADR, ACCC &amp; ADG 7.8
          </h2>
          <p>{SITE_CONFIG.compliance.fitmentAdvisory}</p>
          <p>{SITE_CONFIG.compliance.adgNotice}</p>
        </div>
      </section>

      <TrustpilotSlider />
    </div>
  );
}

export function BlogPage({ articleSlug }: { articleSlug?: string }) {
  const { navigate } = useStore();
  const article = articleSlug ? BLOG_ARTICLES.find((a) => a.slug === articleSlug) : null;

  useEffect(() => {
    if (article) {
      applySeoMetadata({
        title: `${article.title} — AU AUTO SPARES DIRECT`,
        description: article.excerpt,
        canonicalPath: `/blog/${article.slug}`,
      });
    } else {
      applySeoMetadata({
        title: 'Australian Automotive Servicing & 4x4 Guides — AU AUTO SPARES DIRECT',
        description:
          'Technical guides on Toyota HiLux 1GD-FTV DPF servicing, caravan towing brake upgrades, and ADG 7.8 battery freight compliance in Australia.',
        canonicalPath: '/blog',
      });
    }
  }, [article]);

  if (article) {
    return (
      <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => navigate('/blog')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 hover:text-amber-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Technical Guides</span>
        </button>

        <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="font-semibold text-amber-800">{article.category}</span>
          <span aria-hidden="true">·</span>
          <span>{article.publishedDate}</span>
          <span aria-hidden="true">·</span>
          <span>{article.readMinutes} min read</span>
        </div>

        <h1 className="mt-2 font-display text-3xl font-bold leading-tight text-slate-900">
          {article.title}
        </h1>
        <p className="mt-3 text-sm text-slate-500">
          By <strong className="text-slate-800">{article.author}</strong> — {article.authorRole}
        </p>

        <div className="mt-6 aspect-[16/9] overflow-hidden border border-slate-200 bg-slate-100">
          <img
            src={article.image}
            alt={article.title}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </div>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700">
          <p className="text-base font-medium text-slate-800">{article.excerpt}</p>
          {article.sections.map((sec) => (
            <section key={sec.heading}>
              <h2 className="font-display text-lg font-bold text-slate-900">{sec.heading}</h2>
              <p className="mt-2">{sec.body}</p>
            </section>
          ))}
        </div>
      </article>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-semibold text-amber-800">Australian Technical Resource Centre</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">
          Workshop Guides &amp; Fitment Advisories
        </h1>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
        {BLOG_ARTICLES.map((post) => (
          <article
            key={post.slug}
            className="group flex flex-col border border-slate-200 bg-white transition-all hover:-translate-y-0.5 hover:border-slate-300"
          >
            <a
              href={`/blog/${post.slug}`}
              onClick={(e) => {
                e.preventDefault();
                navigate(`/blog/${post.slug}`);
              }}
              className="aspect-[4/3] overflow-hidden bg-slate-100"
            >
              <img
                src={post.image}
                alt={post.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
              />
            </a>
            <div className="flex flex-1 flex-col p-5">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-semibold text-amber-800">{post.category}</span>
                <span aria-hidden="true">·</span>
                <span>{post.readMinutes} min read</span>
              </div>
              <a
                href={`/blog/${post.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(`/blog/${post.slug}`);
                }}
                className="mt-2 font-display text-lg font-bold leading-snug text-slate-900 group-hover:text-amber-700"
              >
                {post.title}
              </a>
              <p className="mt-2 flex-1 text-xs leading-relaxed text-slate-600">{post.excerpt}</p>
              <button
                type="button"
                onClick={() => navigate(`/blog/${post.slug}`)}
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-slate-900 group-hover:text-amber-700"
              >
                <span>Read guide</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function FaqPage() {
  const [openIndex, setOpenIndex] = useState<number>(0);

  useEffect(() => {
    applySeoMetadata({
      title: 'FAQ — Fitment, EFT/Crypto Payment & ADG 7.8 Freight | AU AUTO SPARES DIRECT',
      description:
        'Answers on Australian vehicle fitment verification, EFT/PayID/Crypto/BNPL payments, ADG 7.8 battery road freight, and ACCC statutory warranty rights.',
      canonicalPath: '/faq',
      jsonLd: [buildFaqSchema()],
    });
  }, []);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-semibold text-amber-800">Customer &amp; Compliance FAQ</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">
          Frequently Asked Questions
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Clear answers on OEM fitment checks, direct payment rails, ADR compliance, and ADG 7.8 road freight across Australia.
        </p>
      </div>

      <div className="mt-8 divide-y divide-slate-200 border-y border-slate-200">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={item.question} className="py-4">
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                className="flex w-full items-center justify-between gap-4 text-left"
                aria-expanded={isOpen}
              >
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-amber-800">
                    {item.category}
                  </div>
                  <div className="mt-0.5 text-sm font-semibold text-slate-900 sm:text-base">
                    {item.question}
                  </div>
                </div>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${
                    isOpen ? 'rotate-180 text-slate-900' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              {isOpen && (
                <p className="mt-3 pr-8 text-sm leading-relaxed text-slate-600">{item.answer}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ContactPage() {
  const { activeVehicleLabel, storefrontSettings } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [vinOrRego, setVinOrRego] = useState('');
  const [vehicle, setVehicle] = useState(activeVehicleLabel ?? '');
  const [subject, setSubject] = useState('VIN / OEM Fitment Verification');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ticketId, setTicketId] = useState<string | null>(null);

  useEffect(() => {
    applySeoMetadata({
      title: 'Contact Australian Parts Desk — AU AUTO SPARES DIRECT',
      description:
        'Contact AUS AUTO SPARES PTY LTD in Burton, SA 5110 for VIN/Rego fitment checks, OEM cross-references, and nationwide freight quotes.',
      canonicalPath: '/contact',
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/forms/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          phone,
          vinOrRego,
          vehicle,
          subject,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not submit enquiry.');
      } else {
        try {
          await persistEnquiryToFirestore({
            ticket_id: data.ticket_id,
            name,
            email,
            phone,
            vin_or_rego: vinOrRego,
            vehicle,
            subject,
            message,
          });
        } catch (persistErr) {
          console.error('Enquiry Firestore persistence warning:', persistErr);
        }
        setTicketId(data.ticket_id);
      }
    } catch {
      setError(
        `Network error sending enquiry. Please message us on WhatsApp or call ${storefrontSettings.phoneDisplay}.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="text-xs font-semibold text-amber-800">Australian Parts Desk</p>
          <h1 className="mt-2 font-display text-3xl font-bold text-slate-900">
            Contact &amp; VIN Fitment Check
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Speak directly with our South Australian automotive parts technicians. Include your 17-digit VIN or Australian registration &amp; state for same-day OEM verification.
          </p>

          <div className="mt-8 space-y-4 border-t border-slate-200 pt-6 text-sm">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <div>
                <div className="font-semibold text-slate-900">{SITE_CONFIG.legalEntity}</div>
                <div className="text-xs text-slate-600">{SITE_CONFIG.registeredAddress.formatted}</div>
                <div className="mt-1 text-xs">
                  <AbnVerificationTrigger label="ABN Verified · Click to View Details" variant="light" />
                </div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <div>
                <div className="font-semibold text-slate-900">{storefrontSettings.phoneDisplay}</div>
                <div className="text-xs text-slate-500">{storefrontSettings.businessHours}</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <div>
                <div className="font-semibold text-slate-900">WhatsApp Concierge</div>
                <div className="font-mono text-xs text-slate-600">{storefrontSettings.whatsappNumber}</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <div>
                <div className="font-semibold text-slate-900">{storefrontSettings.salesEmail}</div>
                <div className="text-xs text-slate-500">Support: {storefrontSettings.supportEmail}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7">
          {ticketId ? (
            <div className="space-y-4 py-8 text-center">
              <ShieldCheck className="mx-auto h-10 w-10 text-emerald-600" aria-hidden="true" />
              <h2 className="font-display text-xl font-bold text-slate-900">Enquiry Received</h2>
              <p className="text-sm text-slate-600">
                Support ticket <strong className="font-mono text-slate-900">{ticketId}</strong> has been logged with our Burton SA parts desk.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900">Send a Parts Enquiry</h2>
              {error && (
                <div className="rounded-sm border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800">
                  {error}
                </div>
              )}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-10 w-full rounded-sm border border-slate-300 px-3 text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Email *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-10 w-full rounded-sm border border-slate-300 px-3 text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">AU Phone / Mobile</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="h-10 w-full rounded-sm border border-slate-300 px-3 text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">VIN or Rego + State (Optional)</label>
                  <input
                    type="text"
                    value={vinOrRego}
                    onChange={(e) => setVinOrRego(e.target.value)}
                    placeholder="e.g., S123ABC (SA) or 17-digit VIN"
                    className="h-10 w-full rounded-sm border border-slate-300 px-3 font-mono text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Vehicle / Engine Code</label>
                <input
                  type="text"
                  value={vehicle}
                  onChange={(e) => setVehicle(e.target.value)}
                  placeholder="e.g., 2019 Toyota HiLux GUN126R 2.8L 1GD-FTV"
                  className="h-10 w-full rounded-sm border border-slate-300 px-3 text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Topic</label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="h-10 w-full rounded-sm border border-slate-300 bg-white px-3 text-sm focus:border-amber-500 focus:outline-none"
                >
                  <option>VIN / OEM Fitment Verification</option>
                  <option>Order &amp; Payment Reference Support</option>
                  <option>ADG 7.8 Battery / Bulky Freight Quote</option>
                  <option>Warranty or Return Assessment</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Message *</label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="List the part SKU, OEM number, or symptoms so our technicians can cross-reference accurately..."
                  className="w-full rounded-sm border border-slate-300 p-3 text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="h-11 w-full rounded-sm bg-amber-500 text-sm font-semibold text-white transition-colors hover:bg-amber-700 disabled:opacity-60"
              >
                {submitting ? 'Dispatching to Parts Desk...' : 'Send Enquiry'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
