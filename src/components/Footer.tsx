import { useStore } from '../context/StoreContext';
import { CATEGORIES } from '../data/categories';
import { SITE_CONFIG } from '../data/siteConfig';
import { AbnVerificationTrigger } from './AbnVerificationTrigger';

export function Footer() {
  const { navigate, storefrontSettings } = useStore();

  const handleNav = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <footer className="border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: Verified Operating Entity */}
          <div className="space-y-3">
            <div className="font-display text-base font-bold text-white">
              {SITE_CONFIG.siteName}
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              {SITE_CONFIG.tagline}. Nationwide Australian delivery across NSW, VIC, QLD, SA, WA, TAS, ACT &amp; NT.
            </p>
            <div className="space-y-1.5 border-t border-slate-800 pt-3 font-mono text-[11px] text-slate-400">
              <div className="font-semibold text-slate-200">{SITE_CONFIG.legalEntity}</div>
              <div>
                <AbnVerificationTrigger label="ABN-Verified Entity (Click to View)" variant="dark" className="font-sans text-[11px]" />
              </div>
              <div>{SITE_CONFIG.registeredAddress.formatted}</div>
              <div>{storefrontSettings.phoneDisplay} · {storefrontSettings.salesEmail}</div>
            </div>
          </div>

          {/* Column 2: Top Part Categories */}
          <div>
            <h3 className="text-xs font-semibold tracking-wider text-white uppercase">
              Part Categories
            </h3>
            <ul className="mt-3.5 space-y-2 text-xs">
              {CATEGORIES.slice(0, 7).map((c) => (
                <li key={c.id}>
                  <a
                    href={`/shop/${c.slug}`}
                    onClick={(e) => handleNav(e, `/shop/${c.slug}`)}
                    className="text-slate-400 transition-colors hover:text-amber-400"
                  >
                    {c.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: More Categories & Tools */}
          <div>
            <h3 className="text-xs font-semibold tracking-wider text-white uppercase">
              More Spares &amp; Tools
            </h3>
            <ul className="mt-3.5 space-y-2 text-xs">
              {CATEGORIES.slice(7).map((c) => (
                <li key={c.id}>
                  <a
                    href={`/shop/${c.slug}`}
                    onClick={(e) => handleNav(e, `/shop/${c.slug}`)}
                    className="text-slate-400 transition-colors hover:text-amber-400"
                  >
                    {c.name}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href="/compare"
                  onClick={(e) => handleNav(e, '/compare')}
                  className="text-slate-400 transition-colors hover:text-amber-400"
                >
                  Part Comparison Tool
                </a>
              </li>
              <li>
                <a
                  href="/brands"
                  onClick={(e) => handleNav(e, '/brands')}
                  className="text-slate-400 transition-colors hover:text-amber-400"
                >
                  All Part Brands
                </a>
              </li>
              <li>
                <a
                  href="/track-order"
                  onClick={(e) => handleNav(e, '/track-order')}
                  className="text-slate-400 transition-colors hover:text-amber-400"
                >
                  Order Tracking
                </a>
              </li>
              <li>
                <a
                  href="/account"
                  onClick={(e) => handleNav(e, '/account')}
                  className="text-slate-400 transition-colors hover:text-amber-400"
                >
                  My Garage &amp; Orders
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: Company & Compliance */}
          <div>
            <h3 className="text-xs font-semibold tracking-wider text-white uppercase">
              Company &amp; Support
            </h3>
            <ul className="mt-3.5 space-y-2 text-xs">
              <li>
                <a href="/about" onClick={(e) => handleNav(e, '/about')} className="text-slate-400 hover:text-amber-400">
                  About &amp; ABN Verification
                </a>
              </li>
              <li>
                <a href="/wholesale" onClick={(e) => handleNav(e, '/wholesale')} className="text-slate-400 hover:text-amber-400">
                  Wholesale &amp; Trade Accounts
                </a>
              </li>
              <li>
                <a href="/blog" onClick={(e) => handleNav(e, '/blog')} className="text-slate-400 hover:text-amber-400">
                  Technical Guides &amp; Blog
                </a>
              </li>
              <li>
                <a href="/faq" onClick={(e) => handleNav(e, '/faq')} className="text-slate-400 hover:text-amber-400">
                  FAQ &amp; ADG 7.8 Shipping Rules
                </a>
              </li>
              <li>
                <a href="/contact" onClick={(e) => handleNav(e, '/contact')} className="text-slate-400 hover:text-amber-400">
                  Contact Parts Desk
                </a>
              </li>
              <li>
                <a href="/admin" onClick={(e) => handleNav(e, '/admin')} className="text-slate-400 hover:text-amber-400">
                  Admin Operations Portal
                </a>
              </li>
            </ul>

            <div className="mt-5 border-t border-slate-800 pt-3.5 text-[11px] leading-relaxed text-slate-400">
              <strong className="text-slate-200">Accepted Payments:</strong> EFT / PayID / OSKO, BTC &amp; USDT (5% Off), Zip Money, Afterpay, WhatsApp Concierge.
            </div>
          </div>
        </div>

        {/* Mandatory Australian Compliance & Regulatory Advisory */}
        <div className="mt-10 border-t border-slate-800 pt-6 text-[11px] leading-relaxed text-slate-400">
          <p>{SITE_CONFIG.compliance.fitmentAdvisory}</p>
          <p className="mt-2">{SITE_CONFIG.compliance.privacyNotice}</p>
        </div>

        {/* Copyright Row */}
        <div className="mt-6 flex flex-col items-start justify-between gap-2 border-t border-slate-900 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>
              © {new Date().getFullYear()} {SITE_CONFIG.legalEntity} (ABN-Verified Australian Business). All prices in AUD inclusive of 10% GST.
            </span>
          </div>
          <div className="font-mono text-[11px]">
            {SITE_CONFIG.domain} · ADR · ACCC · ADG 7.8 Compliant
          </div>
        </div>
      </div>
    </footer>
  );
}
