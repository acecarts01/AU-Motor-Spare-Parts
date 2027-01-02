import { ArrowRight, ChevronDown, Menu, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { CATEGORIES } from '../data/categories';
import { SITE_CONFIG } from '../data/siteConfig';

const NAV_LINKS = [
  { label: 'Shop', href: '/shop' },
  { label: 'Compare', href: '/compare' },
  { label: 'Track Order', href: '/track-order' },
  { label: 'Wholesale', href: '/wholesale' },
  { label: 'Contact', href: '/contact' },
];

export function Header() {
  const { pathname, navigate, cartCount, setCartOpen, compareSkus } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileShopExpanded, setMobileShopExpanded] = useState(false);
  const [shopDropdownOpen, setShopDropdownOpen] = useState(false);

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    setShopDropdownOpen(false);
    navigate(href);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark + Precision Emblem */}
        <a
          href="/"
          onClick={(e) => handleLink(e, '/')}
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
        >
          <svg
            className="h-7 w-7 shrink-0"
            viewBox="0 0 64 64"
            fill="none"
            aria-hidden="true"
          >
            <rect width="64" height="64" rx="10" fill="#0F172A" />
            <path
              d="M32 13L36 17.5L42 16.5L43.5 22L49 25L47.5 31L51 35.5L46.5 40L47.5 45.5L41.5 47L38.5 52.5L32.5 51L27.5 54.5L23 50L17 51L15.5 45.5L10 42.5L11.5 36.5L8 32L12.5 27.5L11.5 21.5L17.5 20L20.5 14.5L26.5 16L32 13Z"
              stroke="#D97706"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <circle cx="30" cy="33" r="9" stroke="#FFFFFF" strokeWidth="3.5" />
            <circle cx="30" cy="33" r="3" fill="#D97706" />
          </svg>
          <span className="font-display text-base font-bold tracking-tight text-white sm:text-lg">
            {SITE_CONFIG.siteName}
          </span>
        </a>

        {/* Zone 2: 5 Concise Single-Line Navigation Links (Shop Hover Dropdown) */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-7 md:flex"
        >
          {NAV_LINKS.map((link) => {
            const isShop = link.href === '/shop';
            const isActive = isShop
              ? pathname.startsWith('/shop') || pathname.startsWith('/parts')
              : pathname === link.href;

            if (isShop) {
              return (
                <div
                  key={link.href}
                  className="relative flex h-14 items-center"
                  onMouseEnter={() => setShopDropdownOpen(true)}
                  onMouseLeave={() => setShopDropdownOpen(false)}
                  onFocus={() => setShopDropdownOpen(true)}
                  onBlur={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                      setShopDropdownOpen(false);
                    }
                  }}
                >
                  <a
                    href={link.href}
                    onClick={(e) => handleLink(e, link.href)}
                    aria-haspopup="menu"
                    aria-expanded={shopDropdownOpen}
                    className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap py-1 text-sm font-medium transition-colors ${
                      isActive
                        ? 'text-amber-400 underline decoration-amber-500 decoration-2 underline-offset-8'
                        : 'text-slate-300 hover:text-white hover:underline hover:decoration-slate-500 hover:underline-offset-8'
                    }`}
                  >
                    <span>{link.label}</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-150 ${
                        shopDropdownOpen ? 'rotate-180 text-amber-400' : 'text-slate-500'
                      }`}
                      aria-hidden="true"
                    />
                  </a>

                  {shopDropdownOpen && (
                    <div
                      role="menu"
                      aria-label="Shop categories"
                      className="absolute left-0 top-full z-50 w-[680px] -translate-x-12 border border-slate-200 bg-white p-5 shadow-xl"
                    >
                      <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
                        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          12 Consolidated Part Categories
                        </span>
                        <a
                          href="/shop"
                          onClick={(e) => handleLink(e, '/shop')}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 hover:text-amber-950"
                        >
                          <span>Shop All 520 Parts</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </div>

                      <div className="grid grid-cols-3 gap-x-4 gap-y-1.5">
                        {CATEGORIES.map((cat) => (
                          <a
                            key={cat.id}
                            role="menuitem"
                            href={`/shop/${cat.slug}`}
                            onClick={(e) => handleLink(e, `/shop/${cat.slug}`)}
                            className="group flex flex-col rounded-md px-2.5 py-2 transition-colors hover:bg-slate-50"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-slate-900 group-hover:text-amber-800">
                                {cat.shortName}
                              </span>
                              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                                {cat.targetSkuCount}
                              </span>
                            </div>
                            <span className="mt-0.5 truncate text-[11px] text-slate-500">
                              {cat.subcategories.slice(0, 2).join(', ')}
                            </span>
                          </a>
                        ))}
                      </div>

                      <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                        <span className="text-slate-500">
                          All SKUs verified for Australian vehicles · AUD incl. 10% GST
                        </span>
                        <a
                          href="/shop/service-filtration"
                          onClick={(e) => handleLink(e, '/shop/service-filtration')}
                          className="font-semibold text-slate-900 hover:text-amber-800"
                        >
                          Logbook Service Kits →
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              );
            }

            return (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => handleLink(e, link.href)}
                className={`shrink-0 whitespace-nowrap py-1 text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-amber-400 underline decoration-amber-500 decoration-2 underline-offset-8'
                    : 'text-slate-300 hover:text-white hover:underline hover:decoration-slate-500 hover:underline-offset-8'
                }`}
              >
                {link.label}
                {link.href === '/compare' && compareSkus.length > 0 ? ` (${compareSkus.length})` : ''}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action (Cart) + Mobile Nav Trigger */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-sm bg-amber-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2"
            aria-label={`Open shopping cart with ${cartCount} items`}
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span className="tabular-nums">Cart ({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-sm border border-slate-700 text-slate-300 hover:bg-slate-800 md:hidden"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="max-h-[75vh] overflow-y-auto border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <nav className="flex flex-col space-y-1">
            <div>
              <div className="flex min-h-[44px] items-center justify-between rounded-md px-3">
                <a
                  href="/shop"
                  onClick={(e) => handleLink(e, '/shop')}
                  className="text-sm font-semibold text-slate-900"
                >
                  Shop All Parts (520)
                </a>
                <button
                  type="button"
                  onClick={() => setMobileShopExpanded((v) => !v)}
                  aria-label="Toggle shop categories"
                  aria-expanded={mobileShopExpanded}
                  className="inline-flex h-8 w-8 items-center justify-center rounded border border-slate-200 text-slate-600"
                >
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${mobileShopExpanded ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              </div>
              {mobileShopExpanded && (
                <div className="mb-2 ml-3 grid grid-cols-1 gap-0.5 border-l border-slate-200 pl-3">
                  {CATEGORIES.map((cat) => (
                    <a
                      key={cat.id}
                      href={`/shop/${cat.slug}`}
                      onClick={(e) => handleLink(e, `/shop/${cat.slug}`)}
                      className="flex min-h-[38px] items-center justify-between rounded px-2 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    >
                      <span>{cat.shortName}</span>
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                        {cat.targetSkuCount}
                      </span>
                    </a>
                  ))}
                </div>
              )}
            </div>

            {[
              ...NAV_LINKS.filter((l) => l.href !== '/shop'),
              { label: 'My Garage & Orders', href: '/account' },
              { label: 'About Us', href: '/about' },
              { label: 'Technical Blog', href: '/blog' },
              { label: 'FAQ', href: '/faq' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleLink(e, item.href)}
                className="flex min-h-[44px] items-center justify-between rounded-md px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
              >
                <span>{item.label}</span>
                {item.href === '/compare' && compareSkus.length > 0 && (
                  <span className="font-mono text-xs text-amber-700 tabular-nums">
                    {compareSkus.length} selected
                  </span>
                )}
              </a>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
