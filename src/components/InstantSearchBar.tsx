import { ArrowRight, CheckCircle2, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { ALL_PRODUCTS, getFitmentForProductAndVehicle } from '../data/catalog';
import { PartImage } from './PartImage';

interface InstantSearchBarProps {
  placeholder?: string;
  compact?: boolean;
  onSubmitSearch?: (query: string) => void;
}

export function InstantSearchBar({
  placeholder = 'Instant search 520+ parts by SKU, OEM #, Brand, or Part Name...',
  compact = false,
  onSubmitSearch,
}: InstantSearchBarProps) {
  const { navigate, activeVehicle, getEffectiveProduct } = useStore();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    const tokens = q.split(/\s+/).filter(Boolean);

    const scored: Array<{ product: ReturnType<typeof getEffectiveProduct>; score: number; fits: boolean }> = [];
    for (const raw of ALL_PRODUCTS) {
      const skuL = raw.sku.toLowerCase();
      const oemL = raw.oem_number.toLowerCase();
      const nameL = raw.part_name.toLowerCase();
      const brandL = raw.brand.toLowerCase();
      const subL = raw.subcategory_id.toLowerCase();
      const haystack = `${skuL} ${oemL} ${nameL} ${brandL} ${subL}`;

      if (!tokens.every((t) => haystack.includes(t))) continue;

      let score = 1;
      if (skuL === q || oemL === q) score += 100;
      else if (skuL.startsWith(q) || oemL.startsWith(q)) score += 60;
      else if (nameL.includes(q)) score += 30;
      if (brandL.startsWith(q)) score += 20;

      const fits = activeVehicle
        ? Boolean(getFitmentForProductAndVehicle(raw.sku, activeVehicle.vehicle_id))
        : false;
      if (fits) score += 15;

      scored.push({ product: getEffectiveProduct(raw), score, fits });
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 6);
  }, [query, activeVehicle, getEffectiveProduct]);

  const handleSelectProduct = (categorySlug: string, slug: string) => {
    setOpen(false);
    setQuery('');
    setActiveIdx(-1);
    navigate(`/parts/${categorySlug}/${slug}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || matches.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % matches.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => (i <= 0 ? matches.length - 1 : i - 1));
    } else if (e.key === 'Enter' && activeIdx >= 0) {
      e.preventDefault();
      const chosen = matches[activeIdx];
      if (chosen) handleSelectProduct(chosen.product.category_slug, chosen.product.slug);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeIdx >= 0 && matches[activeIdx]) {
      const chosen = matches[activeIdx].product;
      handleSelectProduct(chosen.category_slug, chosen.slug);
      return;
    }
    if (onSubmitSearch) {
      onSubmitSearch(query);
      setOpen(false);
    } else if (query.trim()) {
      setOpen(false);
      navigate(`/shop?q=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <form onSubmit={handleFormSubmit} className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <input
          type="text"
          role="combobox"
          aria-expanded={open && matches.length > 0}
          aria-autocomplete="list"
          aria-label="Instant SKU, OEM number, and part search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActiveIdx(-1);
            if (onSubmitSearch) onSubmitSearch(e.target.value);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={`${
            compact ? 'h-9' : 'h-10'
          } w-full rounded-sm border border-slate-300 bg-white pl-9 pr-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500`}
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setOpen(false);
              if (onSubmitSearch) onSubmitSearch('');
            }}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-slate-400 hover:text-slate-700"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </form>

      {open && query.trim().length >= 2 && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-sm border border-slate-200 bg-white shadow-xl"
        >
          {matches.length === 0 ? (
            <div className="p-4 text-xs text-slate-600">
              No exact SKU or OEM matches for <strong className="font-mono">“{query}”</strong>. Try part keywords or message our Burton SA Parts Desk.
            </div>
          ) : (
            <>
              <ul className="divide-y divide-slate-100">
                {matches.map(({ product, fits }, idx) => (
                  <li key={product.sku} role="option" aria-selected={idx === activeIdx}>
                    <button
                      type="button"
                      onClick={() => handleSelectProduct(product.category_slug, product.slug)}
                      className={`flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors ${
                        idx === activeIdx ? 'bg-amber-50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="h-10 w-10 shrink-0 overflow-hidden rounded border border-slate-200 bg-slate-50">
                        <PartImage
                          sku={product.sku}
                          primarySrc={product.images[0]}
                          categorySlug={product.category_slug}
                          alt={product.part_name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-semibold text-slate-900">
                          {product.part_name}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-slate-500">
                          <span className="font-semibold text-slate-700">{product.brand}</span>
                          <span>·</span>
                          <span>{product.sku}</span>
                          <span>·</span>
                          <span>OEM {product.oem_number}</span>
                          {fits && (
                            <span className="inline-flex items-center gap-0.5 font-sans font-semibold text-emerald-700">
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              Fits Garage
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="shrink-0 text-right font-mono tabular-nums">
                        <div className="text-xs font-bold text-slate-900">
                          ${product.price_aud.toFixed(2)}
                        </div>
                        <div
                          className={`text-[10px] font-semibold ${
                            product.in_stock ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {product.in_stock ? 'In Stock' : 'Out of Stock'}
                        </div>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  navigate(`/shop?q=${encodeURIComponent(query.trim())}`);
                }}
                className="flex w-full items-center justify-between border-t border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-slate-100"
              >
                <span>View all catalog results for “{query.trim()}”</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
