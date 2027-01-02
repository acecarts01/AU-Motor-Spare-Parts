import { Check, ShoppingBag, Trash2 } from 'lucide-react';
import { useEffect } from 'react';
import { PartImage } from '../components/PartImage';
import { useStore } from '../context/StoreContext';
import {
  getCompatibilityMatrix,
  getFitmentForProductAndVehicle,
  PRODUCT_BY_SKU,
} from '../data/catalog';
import { applySeoMetadata } from '../lib/seo';
import type { Product } from '../types/catalog';

export function ComparePage() {
  const {
    compareSkus,
    toggleCompare,
    clearCompare,
    addToCart,
    setCartOpen,
    activeVehicle,
    navigate,
  } = useStore();

  useEffect(() => {
    applySeoMetadata({
      title: 'Compare Automotive Parts & OEM Specs — AU AUTO SPARES DIRECT',
      description:
        'Compare up to 4 car spare parts side-by-side by OEM cross-reference, AUD GST-inclusive price, warranty, ADG 7.8 status, and verified Australian vehicle fitment.',
      canonicalPath: '/compare',
    });
  }, []);

  const products: Product[] = compareSkus
    .map((sku) => PRODUCT_BY_SKU.get(sku))
    .filter((p): p is Product => Boolean(p));

  const allSpecKeys = Array.from(
    new Set(products.flatMap((p) => Object.keys(p.specs_json)))
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold text-amber-800">Side-by-Side Technical Comparison</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            Compare Selected Parts ({products.length} / 4)
          </h1>
        </div>
        {products.length > 0 && (
          <button
            type="button"
            onClick={clearCompare}
            className="text-xs font-semibold text-slate-600 underline hover:text-rose-600"
          >
            Clear all compared parts
          </button>
        )}
      </div>

      {products.length === 0 ? (
        <div className="my-14 rounded-lg border border-slate-200 bg-slate-50 p-10 text-center">
          <p className="text-base font-semibold text-slate-900">No parts selected for comparison</p>
          <p className="mt-1.5 max-w-md mx-auto text-sm text-slate-600">
            Click the scale icon on any product card in the shop to compare OEM numbers, specifications, warranty terms, and AUD pricing side-by-side.
          </p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="mt-6 rounded-sm bg-amber-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-amber-700"
          >
            Browse Catalog
          </button>
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto border border-slate-200">
          <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="w-44 p-4 font-semibold text-slate-600">Attribute</th>
                {products.map((p) => (
                  <th key={p.sku} className="w-64 p-4 align-top">
                    <div className="aspect-[4/3] w-full overflow-hidden border border-slate-200 bg-white">
                      <PartImage
                        sku={p.sku}
                        primarySrc={p.images[0]}
                        categorySlug={p.category_slug}
                        alt={p.part_name}
                      />
                    </div>
                    <div className="mt-3 font-mono text-[11px] text-slate-500">
                      {p.brand} · {p.sku}
                    </div>
                    <a
                      href={`/parts/${p.category_slug}/${p.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(`/parts/${p.category_slug}/${p.slug}`);
                      }}
                      className="mt-1 block text-sm font-semibold text-slate-900 hover:text-amber-700"
                    >
                      {p.part_name}
                    </a>
                    <div className="mt-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          addToCart(p.sku, 1);
                          setCartOpen(true);
                        }}
                        className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded bg-amber-500 px-3 text-xs font-semibold text-white hover:bg-amber-700"
                      >
                        <ShoppingBag className="h-3.5 w-3.5" />
                        <span>Add</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleCompare(p.sku)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded border border-slate-300 bg-white text-slate-500 hover:text-rose-600"
                        aria-label={`Remove ${p.sku}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              <tr>
                <td className="p-4 font-semibold text-slate-700">Price (AUD incl. GST)</td>
                {products.map((p) => (
                  <td key={p.sku} className="p-4 font-mono text-base font-bold text-slate-900 tabular-nums">
                    ${p.price_aud.toFixed(2)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-700">Crypto Price (5% Off)</td>
                {products.map((p) => (
                  <td key={p.sku} className="p-4 font-mono font-semibold text-emerald-700 tabular-nums">
                    ${(p.price_aud * 0.95).toFixed(2)} AUD
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-700">OEM Number</td>
                {products.map((p) => (
                  <td key={p.sku} className="p-4 font-mono text-slate-800">
                    {p.oem_number}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-700">Active Garage Fitment</td>
                {products.map((p) => {
                  const fit = getFitmentForProductAndVehicle(p.sku, activeVehicle?.vehicle_id);
                  return (
                    <td key={p.sku} className="p-4">
                      {!activeVehicle ? (
                        <span className="text-slate-400">Select vehicle above</span>
                      ) : fit ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                          <Check className="h-3.5 w-3.5" /> Confirmed ({fit.position})
                        </span>
                      ) : (
                        <span className="text-rose-700">Does not match active car</span>
                      )}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-700">Supported Variants</td>
                {products.map((p) => (
                  <td key={p.sku} className="p-4 font-mono tabular-nums text-slate-700">
                    {getCompatibilityMatrix(p.sku).length} AU engine variants
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-700">Freight / ADG 7.8</td>
                {products.map((p) => (
                  <td key={p.sku} className="p-4 text-slate-700">
                    {p.dangerous_goods
                      ? 'ADG 7.8 Road Freight Only ($24.95)'
                      : p.bulky_freight
                      ? 'Bulky Road Freight ($39.00)'
                      : 'Standard AU Express (Free > $199)'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-700">Warranty &amp; Weight</td>
                {products.map((p) => (
                  <td key={p.sku} className="p-4 font-mono text-slate-700 tabular-nums">
                    {p.warranty_months} Months · {p.weight_kg} kg
                  </td>
                ))}
              </tr>
              {allSpecKeys.map((key) => (
                <tr key={key}>
                  <td className="p-4 font-semibold text-slate-700">{key}</td>
                  {products.map((p) => (
                    <td key={p.sku} className="p-4 text-slate-600">
                      {p.specs_json[key] ?? '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
