import { useEffect, useState } from 'react';
import { getProductFallbackImage } from '../data/catalog';

interface PartImageProps {
  sku?: string;
  primarySrc?: string;
  categorySlug: string;
  alt: string;
  className?: string;
}

/**
 * Automatic 3-tier part image renderer:
 * 1. Attempts canonical part photo `/images/parts/{sku}.webp` (or `primarySrc`)
 * 2. Automatically falls back to `/images/categories/{category-slug}.webp` if the part photo is missing
 * 3. Renders a clean vector placeholder if both image layers fail
 */
export function PartImage({
  sku,
  primarySrc,
  categorySlug,
  alt,
  className = 'h-full w-full object-cover',
}: PartImageProps) {
  const canonicalPartSrc = primarySrc ?? (sku ? `/images/parts/${sku}.webp` : undefined);
  const categoryFallbackSrc = getProductFallbackImage(categorySlug);
  const [stage, setStage] = useState<'part' | 'category' | 'svg'>(
    canonicalPartSrc ? 'part' : 'category'
  );

  useEffect(() => {
    setStage(canonicalPartSrc ? 'part' : 'category');
  }, [canonicalPartSrc, categoryFallbackSrc]);

  if (stage === 'svg') {
    return (
      <div
        className="flex h-full w-full flex-col items-center justify-center bg-slate-100 px-4 text-center text-slate-500"
        data-canonical-src={canonicalPartSrc}
        data-fallback-src={categoryFallbackSrc}
      >
        <svg
          className="mb-2 h-8 w-8 text-slate-400"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2v2M12 20v2M2 12h2M20 12h2" />
        </svg>
        <span className="font-mono text-xs uppercase tracking-wider text-slate-500">
          {sku ?? categorySlug}
        </span>
      </div>
    );
  }

  const activeSrc = stage === 'part' && canonicalPartSrc ? canonicalPartSrc : categoryFallbackSrc;

  return (
    <img
      // A server-rendered image can fail before React attaches onError; reloading it fires the event again.
      ref={(el) => {
        if (el?.complete && el.naturalWidth === 0) el.src = activeSrc;
      }}
      src={activeSrc}
      alt={alt}
      data-canonical-src={canonicalPartSrc}
      data-fallback-src={categoryFallbackSrc}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => {
        setStage((prev) => (prev === 'part' ? 'category' : 'svg'));
      }}
      className={className}
    />
  );
}
