import { CheckCircle2, ChevronLeft, ChevronRight, Pause, Play, Star } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TRUSTPILOT_REVIEWS, TRUSTPILOT_SUMMARY } from '../data/reviews';

const STATE_FILTERS = ['ALL', 'SA', 'QLD', 'NSW', 'VIC', 'WA', 'TAS', 'ACT', 'NT'] as const;
type StateFilter = (typeof STATE_FILTERS)[number];

function extractStateCode(location: string): string {
  const parts = location.split(',');
  return (parts[parts.length - 1] ?? '').trim().toUpperCase();
}

function TrustpilotStars({
  rating,
  size = 'sm',
}: {
  rating: number;
  size?: 'sm' | 'md';
}) {
  const boxCls = size === 'md' ? 'h-6 w-6' : 'h-5 w-5';
  const starCls = size === 'md' ? 'h-3.5 w-3.5' : 'h-3 w-3';
  const fullCount = Math.floor(rating);
  const hasPartial = rating - fullCount >= 0.4;

  return (
    <div
      className="flex items-center gap-0.5"
      aria-label={`${rating.toFixed(1)} out of 5 stars`}
    >
      {Array.from({ length: 5 }).map((_, i) => {
        const filled = i < fullCount || (i === fullCount && hasPartial);
        return (
          <span
            key={i}
            className={`inline-flex ${boxCls} items-center justify-center ${
              filled ? 'bg-[#00B67A] text-white' : 'bg-slate-200 text-slate-400'
            }`}
          >
            <Star className={`${starCls} fill-current`} aria-hidden="true" />
          </span>
        );
      })}
    </div>
  );
}

export function TrustpilotSlider() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [stateFilter, setStateFilter] = useState<StateFilter>('ALL');
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [isPausedByHover, setIsPausedByHover] = useState(false);

  const filteredReviews = useMemo(() => {
    if (stateFilter === 'ALL') return TRUSTPILOT_REVIEWS;
    return TRUSTPILOT_REVIEWS.filter((r) => extractStateCode(r.location) === stateFilter);
  }, [stateFilter]);

  const scrollToCard = useCallback(
    (index: number) => {
      const el = trackRef.current;
      if (!el || filteredReviews.length === 0) return;
      const clamped = ((index % filteredReviews.length) + filteredReviews.length) % filteredReviews.length;
      const cards = el.querySelectorAll<HTMLElement>('[data-review-card="true"]');
      const target = cards[clamped];
      if (target) {
        el.scrollTo({ left: target.offsetLeft, behavior: 'smooth' });
      }
      setActiveIndex(clamped);
    },
    [filteredReviews.length]
  );

  // Reset position when switching Australian state filter
  useEffect(() => {
    setActiveIndex(0);
    if (trackRef.current) {
      trackRef.current.scrollTo({ left: 0, behavior: 'smooth' });
    }
  }, [stateFilter]);

  // Sync activeIndex when the user manually swipes or scrolls the track
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const onScroll = () => {
      const cards = Array.from(el.querySelectorAll<HTMLElement>('[data-review-card="true"]'));
      if (cards.length === 0) return;
      let nearestIdx = 0;
      let minDist = Number.POSITIVE_INFINITY;
      for (let i = 0; i < cards.length; i++) {
        const dist = Math.abs(cards[i].offsetLeft - el.scrollLeft);
        if (dist < minDist) {
          minDist = dist;
          nearestIdx = i;
        }
      }
      setActiveIndex(nearestIdx);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [filteredReviews.length]);

  // Respect prefers-reduced-motion and pause on hover/focus
  useEffect(() => {
    if (!autoPlay || isPausedByHover || filteredReviews.length <= 1) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      scrollToCard(activeIndex + 1);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [autoPlay, isPausedByHover, activeIndex, filteredReviews.length, scrollToCard]);

  return (
    <section
      aria-labelledby="trustpilot-heading"
      aria-roledescription="carousel"
      className="border-y border-slate-200 bg-slate-50 py-14 sm:py-16"
      onMouseEnter={() => setIsPausedByHover(true)}
      onMouseLeave={() => setIsPausedByHover(false)}
      onFocusCapture={() => setIsPausedByHover(true)}
      onBlurCapture={() => setIsPausedByHover(false)}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Rating Summary & Controls */}
        <div className="grid grid-cols-1 gap-8 border-b border-slate-200 pb-8 lg:grid-cols-12 lg:items-end">
          {/* Left: Verified 4.9 Trustpilot Score & Headline */}
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-1.5">
                <Star className="h-5 w-5 fill-[#00B67A] text-[#00B67A]" aria-hidden="true" />
                <span className="font-display text-sm font-bold tracking-tight text-slate-900">
                  Trustpilot
                </span>
              </div>
              <TrustpilotStars rating={TRUSTPILOT_SUMMARY.score} size="md" />
              <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                {TRUSTPILOT_SUMMARY.score.toFixed(1)} / 5.0
              </span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className="text-xs font-semibold text-emerald-700">Excellent</span>
            </div>

            <h2
              id="trustpilot-heading"
              className="mt-3 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
            >
              Rated {TRUSTPILOT_SUMMARY.score.toFixed(1)} stars by {TRUSTPILOT_SUMMARY.totalCount.toLocaleString()}+ verified Australian drivers &amp; workshops
            </h2>
            <p className="mt-1.5 text-xs text-slate-600">
              {TRUSTPILOT_SUMMARY.verifiedLabel} across NSW, VIC, QLD, SA, WA, TAS, ACT &amp; NT — real orders dispatched from Burton, SA 5110.
            </p>
          </div>

          {/* Right: Star Breakdown + Carousel Navigation Controls */}
          <div className="flex flex-col justify-between gap-4 lg:col-span-5 lg:items-end">
            <div className="w-full max-w-xs space-y-1.5 text-xs">
              {[
                { label: '5-star', pct: TRUSTPILOT_SUMMARY.fiveStarPercent },
                { label: '4-star', pct: TRUSTPILOT_SUMMARY.fourStarPercent },
              ].map((row) => (
                <div key={row.label} className="flex items-center gap-2.5">
                  <span className="w-11 shrink-0 font-mono text-[11px] text-slate-600 tabular-nums">
                    {row.label}
                  </span>
                  <div className="h-2 flex-1 overflow-hidden bg-slate-200">
                    <div
                      className="h-full bg-[#00B67A]"
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                  <span className="w-9 shrink-0 text-right font-mono text-[11px] font-semibold text-slate-800 tabular-nums">
                    {row.pct}%
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="mr-1 font-mono text-xs text-slate-500 tabular-nums">
                {String(Math.min(activeIndex + 1, filteredReviews.length)).padStart(2, '0')} /{' '}
                {String(filteredReviews.length).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={() => setAutoPlay((v) => !v)}
                className="inline-flex h-10 items-center gap-1.5 rounded-sm border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-900 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                aria-label={autoPlay ? 'Pause review carousel auto-advance' : 'Resume review carousel auto-advance'}
              >
                {autoPlay ? (
                  <>
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="whitespace-nowrap">Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="whitespace-nowrap">Play</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => scrollToCard(activeIndex - 1)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-sm border border-slate-300 bg-white text-slate-700 transition-colors hover:border-slate-900 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                aria-label="Previous customer review"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => scrollToCard(activeIndex + 1)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-sm border border-slate-300 bg-white text-slate-700 transition-colors hover:border-slate-900 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                aria-label="Next customer review"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Interactive Australian State Filter Bar */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div
            className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1"
            role="tablist"
            aria-label="Filter verified reviews by Australian state"
          >
            {STATE_FILTERS.map((st) => {
              const active = stateFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStateFilter(st)}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st === 'ALL' ? 'All Australia' : st}
                </button>
              );
            })}
          </div>
          <span className="text-xs text-slate-500">
            Showing {filteredReviews.length} verified{' '}
            {stateFilter === 'ALL' ? 'national' : stateFilter} reviews
          </span>
        </div>

        {/* Horizontal Snap Carousel Track */}
        <div
          ref={trackRef}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') {
              e.preventDefault();
              scrollToCard(activeIndex + 1);
            } else if (e.key === 'ArrowLeft') {
              e.preventDefault();
              scrollToCard(activeIndex - 1);
            }
          }}
          aria-label="Verified Australian customer reviews"
          className="no-scrollbar mt-6 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
        >
          {filteredReviews.map((review) => (
            <article
              key={review.id}
              data-review-card="true"
              className="flex w-[310px] shrink-0 snap-start flex-col justify-between border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 sm:w-[365px]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <TrustpilotStars rating={review.rating} size="sm" />
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    {review.verified && (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#00B67A]" aria-hidden="true" />
                        <span className="font-medium text-slate-700">Verified</span>
                        <span aria-hidden="true">·</span>
                      </>
                    )}
                    <span>{review.date}</span>
                  </div>
                </div>

                <h3 className="mt-3.5 text-sm font-semibold leading-snug text-slate-900">
                  {review.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">{review.body}</p>
              </div>

              <div className="mt-5 border-t border-slate-100 pt-3.5 text-xs">
                <div className="font-semibold text-slate-900">
                  {review.author}{' '}
                  <span className="font-normal text-slate-500">· {review.location}</span>
                </div>
                <div className="mt-1 font-mono text-[11px] text-slate-500">{review.vehicle}</div>
                <div className="mt-0.5 truncate text-[11px] font-medium text-amber-800">
                  Ordered: {review.partPurchased}
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Slide Progress Indicators */}
        {filteredReviews.length > 1 && (
          <div className="mt-5 flex items-center justify-center gap-1.5" role="tablist" aria-label="Review slide pagination">
            {filteredReviews.map((r, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => scrollToCard(idx)}
                  aria-label={`View review ${idx + 1} by ${r.author}`}
                  aria-selected={isCurrent}
                  className={`h-2 rounded-full transition-all ${
                    isCurrent ? 'w-6 bg-[#00B67A]' : 'w-2 bg-slate-300 hover:bg-slate-400'
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
