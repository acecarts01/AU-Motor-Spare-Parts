import { AlertTriangle, Check, Scale, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { getFitmentForProductAndVehicle } from '../data/catalog';
import type { Product } from '../types/catalog';
import { PartImage } from './PartImage';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { navigate, activeVehicle, addToCart, compareSkus, toggleCompare, getEffectiveProduct } =
    useStore();
  const effective = getEffectiveProduct(product);
  const fitment = getFitmentForProductAndVehicle(effective.sku, activeVehicle?.vehicle_id);
  const isCompared = compareSkus.includes(effective.sku);
  const canonicalUrl = `/parts/${effective.category_slug}/${effective.slug}`;

  return (
    <article className="group flex flex-col border border-slate-200 bg-white transition-all duration-150 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
      {/* Product Image — 4:3 Uniform Aspect Ratio */}
      <a
        href={canonicalUrl}
        onClick={(e) => {
          e.preventDefault();
          navigate(canonicalUrl);
        }}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-slate-100"
      >
        <PartImage
          sku={effective.sku}
          primarySrc={effective.images[0]}
          categorySlug={effective.category_slug}
          alt={`${effective.brand} ${effective.part_name}`}
          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
        />
      </a>

      {/* Card Body — Clean Zero-Pill Typography */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="truncate font-semibold uppercase tracking-wide text-slate-600">
            {effective.brand}
          </span>
          <span className="shrink-0 font-mono text-[11px] text-slate-500">{effective.sku}</span>
        </div>

        <a
          href={canonicalUrl}
          onClick={(e) => {
            e.preventDefault();
            navigate(canonicalUrl);
          }}
          className="mt-1.5 line-clamp-2 text-[15px] font-semibold leading-snug text-slate-900 group-hover:text-amber-700"
        >
          {effective.part_name}
        </a>

        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
          <span className="font-mono">OEM {effective.oem_number}</span>
          <span aria-hidden="true">·</span>
          <span className={effective.in_stock ? 'text-emerald-700 font-medium' : 'text-rose-700 font-semibold'}>
            {effective.in_stock
              ? effective.stock_qty !== undefined
                ? `In Stock (${effective.stock_qty} AU)`
                : 'In Stock (AU)'
              : 'Out of Stock'}
          </span>
        </div>

        {/* Fitment Confirmation or ADG 7.8 Text Indicator (Unboxed, never hue-only) */}
        <div className="mt-2.5 min-h-[20px] space-y-1">
          {fitment && (
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">Confirmed Fit · {fitment.position}</span>
            </div>
          )}
          {effective.dangerous_goods && (
            <div className="flex items-center gap-1.5 text-xs font-medium text-amber-800">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>ADG 7.8 Road Freight</span>
            </div>
          )}
          {!effective.in_stock && effective.restock_note && (
            <div className="truncate text-[11px] text-slate-500">{effective.restock_note}</div>
          )}
        </div>

        {/* Price Baseline & Actions */}
        <div className="mt-auto flex items-end justify-between gap-2 border-t border-slate-100 pt-3.5">
          <div>
            <div className="font-mono text-lg font-semibold text-amber-700 tabular-nums">
              ${effective.price_aud.toFixed(2)}
            </div>
            <div className="text-[11px] text-slate-500">AUD incl. GST</div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => toggleCompare(effective.sku)}
              aria-label={`Compare ${effective.part_name}`}
              title={isCompared ? 'Remove from comparison' : 'Add to comparison'}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-sm border transition-colors ${
                isCompared
                  ? 'border-amber-700 bg-amber-50 text-amber-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400 hover:text-slate-900'
              }`}
            >
              <Scale className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              disabled={!effective.in_stock}
              onClick={() => addToCart(effective.sku, 1)}
              className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-sm bg-amber-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-amber-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{effective.in_stock ? 'Add' : 'Sold Out'}</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
