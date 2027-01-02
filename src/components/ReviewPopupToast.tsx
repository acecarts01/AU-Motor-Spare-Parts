import { CheckCircle2, Star, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { TRUSTPILOT_REVIEWS, TRUSTPILOT_SUMMARY } from '../data/reviews';

const POPUP_INTERVAL_MS = 3 * 60 * 1000; // Every 3 minutes (180,000ms)
const AUTO_HIDE_MS = 12_000; // Auto-dismiss after 12s if not hovered
const MUTE_STORAGE_KEY = 'aasd_reviews_popup_muted_v1';

export function ReviewPopupToast() {
  const { pathname, navigate } = useStore();
  const [visible, setVisible] = useState(false);
  const [reviewIdx, setReviewIdx] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [muted, setMuted] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(MUTE_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  const hideTimerRef = useRef<number | null>(null);

  // Schedule strictly every 3 minutes (NO arrival popup on initial mount)
  useEffect(() => {
    if (muted) return;
    const interval = window.setInterval(() => {
      // Do not interrupt operations inside /admin
      if (window.location.pathname.startsWith('/admin')) return;
      setReviewIdx((prev) => (prev + 1) % TRUSTPILOT_REVIEWS.length);
      setVisible(true);
    }, POPUP_INTERVAL_MS);

    return () => window.clearInterval(interval);
  }, [muted]);

  // Auto-hide after 12 seconds unless hovered or focused
  useEffect(() => {
    if (!visible) return;
    if (hovered) {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      return;
    }
    hideTimerRef.current = window.setTimeout(() => {
      setVisible(false);
    }, AUTO_HIDE_MS);

    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, [visible, hovered, reviewIdx]);

  if (!visible || muted || pathname.startsWith('/admin')) return null;

  const review = TRUSTPILOT_REVIEWS[reviewIdx];

  const handleMute = () => {
    setVisible(false);
    setMuted(true);
    try {
      sessionStorage.setItem(MUTE_STORAGE_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  const handleReadAll = () => {
    setVisible(false);
    const normalized = pathname.replace(/\/+$/, '') || '/';
    if (normalized !== '/') {
      navigate('/');
      window.setTimeout(() => {
        document.getElementById('trustpilot-heading')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }, 120);
    } else {
      document.getElementById('trustpilot-heading')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }
  };

  return (
    <aside
      role="status"
      aria-live="polite"
      aria-label="Verified Australian customer review"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setHovered(true)}
      onBlurCapture={() => setHovered(false)}
      className="no-print fixed bottom-5 left-5 z-30 w-[calc(100vw-2.5rem)] max-w-xs border border-slate-200 bg-white p-4 shadow-xl"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-0.5" aria-label={`${review.rating} out of 5 stars`}>
            {Array.from({ length: 5 }).map((_, i) => (
              <span
                key={i}
                className={`inline-flex h-4 w-4 items-center justify-center ${
                  i < review.rating ? 'bg-[#00B67A] text-white' : 'bg-slate-200 text-slate-400'
                }`}
              >
                <Star className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
              </span>
            ))}
          </div>
          <span className="font-mono text-[11px] font-bold text-slate-900 tabular-nums">
            {TRUSTPILOT_SUMMARY.score.toFixed(1)}★ Trustpilot
          </span>
        </div>

        <button
          type="button"
          onClick={() => setVisible(false)}
          aria-label="Dismiss review notification"
          className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <p className="mt-2 font-display text-xs font-bold leading-snug text-slate-900">
        “{review.title}”
      </p>
      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-600">
        {review.body}
      </p>

      <div className="mt-2.5 border-t border-slate-100 pt-2">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
            <CheckCircle2 className="h-3 w-3 text-[#00B67A]" aria-hidden="true" />
            <span>{review.author}</span>
          </span>
          <span className="font-mono text-[10px] text-slate-500">{review.location}</span>
        </div>
        <div className="mt-0.5 truncate font-mono text-[10px] text-amber-800">
          {review.vehicle} · {review.partPurchased}
        </div>
      </div>

      <div className="mt-2.5 flex items-center justify-between text-[11px]">
        <button
          type="button"
          onClick={handleReadAll}
          className="font-semibold text-amber-800 hover:text-amber-950 hover:underline"
        >
          View {TRUSTPILOT_SUMMARY.totalCount.toLocaleString()}+ Reviews →
        </button>
        <button
          type="button"
          onClick={handleMute}
          className="text-slate-400 hover:text-slate-700"
        >
          Mute
        </button>
      </div>
    </aside>
  );
}
