import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useStore } from '../context/StoreContext';

interface AnnouncementSlide {
  id: string;
  eyebrow: string;
  text: string;
  ctaLabel: string;
  action: 'route' | 'reviews';
  href: string;
}

const SLIDES: AnnouncementSlide[] = [
  {
    id: 'crypto-discount',
    eyebrow: '5% OFF CRYPTO',
    text: 'Save an instant 5% when you pay with BTC or USDT (TRC20/ERC20) at checkout',
    ctaLabel: 'Shop Parts',
    action: 'route',
    href: '/shop',
  },
  {
    id: 'trustpilot-reviews',
    eyebrow: '4.9★ TRUSTPILOT',
    text: 'Rated Excellent across 1,240+ verified Australian driver & workshop reviews',
    ctaLabel: 'Read Reviews',
    action: 'reviews',
    href: '/#trustpilot-heading',
  },
  {
    id: 'free-au-shipping',
    eyebrow: 'FREE EXPRESS AU',
    text: 'Free standard Australian express delivery over $199 from our Burton, SA 5110 hub',
    ctaLabel: 'Browse Service Kits',
    action: 'route',
    href: '/shop/service-filtration',
  },
  {
    id: 'trade-vin-desk',
    eyebrow: 'TRADE & VIN CHECK',
    text: 'ABN-verified workshop trade accounts & same-day VIN engine fitment verification',
    ctaLabel: 'Apply Trade',
    action: 'route',
    href: '/wholesale',
  },
];

export function AnnouncementBar() {
  const { pathname, navigate } = useStore();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const normalized = pathname.replace(/\/+$/, '') || '/';
  const isHome = normalized === '/';

  useEffect(() => {
    if (!isHome || paused) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % SLIDES.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [isHome, paused]);

  if (!isHome) return null;

  const slide = SLIDES[index];

  const handleCta = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (slide.action === 'reviews') {
      const target = document.getElementById('trustpilot-heading');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }
    navigate(slide.href);
  };

  return (
    <div
      role="region"
      aria-label="Storefront highlights"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      className="no-print border-b border-slate-800 bg-slate-950 text-white"
    >
      <div className="mx-auto flex h-9 max-w-7xl items-center justify-between gap-3 px-3 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => setIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length)}
          aria-label="Previous announcement"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        <div className="flex min-w-0 flex-1 items-center justify-center gap-2.5 overflow-hidden text-center text-xs">
          <span className="shrink-0 font-mono text-[11px] font-bold tracking-wider text-sky-400">
            {slide.eyebrow}
          </span>
          <span className="hidden text-slate-600 sm:inline" aria-hidden="true">
            |
          </span>
          <p className="truncate text-slate-100">{slide.text}</p>
          <a
            href={slide.href}
            onClick={handleCta}
            className="shrink-0 whitespace-nowrap font-semibold text-sky-400 underline decoration-sky-400/60 underline-offset-4 transition-colors hover:text-white"
          >
            {slide.ctaLabel} →
          </a>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden font-mono text-[11px] text-slate-400 tabular-nums sm:inline">
            {index + 1}/{SLIDES.length}
          </span>
          <button
            type="button"
            onClick={() => setIndex((prev) => (prev + 1) % SLIDES.length)}
            aria-label="Next announcement"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
          >
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
