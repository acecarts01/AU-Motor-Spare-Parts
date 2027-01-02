import { Check, Plus, ShoppingBag } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { ALL_PRODUCTS, getCompatibilityMatrix, queryCatalog } from '../data/catalog';
import type { Product } from '../types/catalog';
import { PartImage } from './PartImage';

interface FrequentlyBoughtTogetherProps {
  baseProduct: Product;
}

const COMPLEMENTARY_CATEGORY_MAP: Record<string, string[]> = {
  'service-filtration': ['oils-fluids-chemicals', 'service-filtration', 'tools-garage-equipment'],
  'brakes': ['brakes', 'oils-fluids-chemicals', 'suspension-steering'],
  'engine-drivetrain-cooling': ['oils-fluids-chemicals', 'service-filtration', 'engine-drivetrain-cooling'],
  'batteries-auto-electrical': ['tools-garage-equipment', 'lighting-globes', 'batteries-auto-electrical'],
  'suspension-steering': ['4x4-touring-towing', 'brakes', 'suspension-steering'],
  '4x4-touring-towing': ['suspension-steering', 'lighting-globes', 'batteries-auto-electrical'],
  'exhaust-emissions': ['service-filtration', 'engine-drivetrain-cooling', 'oils-fluids-chemicals'],
  'body-mirrors-exterior': ['lighting-globes', '4x4-touring-towing', 'service-filtration'],
  'lighting-globes': ['batteries-auto-electrical', '4x4-touring-towing', 'body-mirrors-exterior'],
  'air-conditioning-heating': ['service-filtration', 'engine-drivetrain-cooling', 'oils-fluids-chemicals'],
  'oils-fluids-chemicals': ['service-filtration', 'tools-garage-equipment', 'brakes'],
  'tools-garage-equipment': ['service-filtration', 'oils-fluids-chemicals', 'batteries-auto-electrical'],
};

export function FrequentlyBoughtTogether({ baseProduct }: FrequentlyBoughtTogetherProps) {
  const { activeVehicle, getEffectiveProduct, addMultipleToCart, navigate } = useStore();

  const bundleItems = useMemo(() => {
    const baseEff = getEffectiveProduct(baseProduct);
    const preferredCats = COMPLEMENTARY_CATEGORY_MAP[baseProduct.category_slug] ?? [
      'service-filtration',
      'oils-fluids-chemicals',
    ];

    // Determine target vehicle ID (either locked garage vehicle or first vehicle fitting baseProduct)
    const fallbackVehicleId =
      activeVehicle?.vehicle_id ?? getCompatibilityMatrix(baseProduct.sku)[0]?.vehicle.vehicle_id;

    const picked: Product[] = [];
    const usedSkus = new Set<string>([baseProduct.sku]);
    const usedSubcats = new Set<string>([baseProduct.subcategory_id]);

    for (const catSlug of preferredCats) {
      if (picked.length >= 2) break;
      const candidates = queryCatalog({
        categorySlug: catSlug,
        vehicleId: fallbackVehicleId,
        sort: 'featured',
      });

      const match = candidates.find((p) => {
        const eff = getEffectiveProduct(p);
        return (
          !usedSkus.has(p.sku) &&
          eff.in_stock &&
          (!usedSubcats.has(p.subcategory_id) || catSlug !== baseProduct.category_slug)
        );
      });

      if (match) {
        picked.push(getEffectiveProduct(match));
        usedSkus.add(match.sku);
        usedSubcats.add(match.subcategory_id);
      }
    }

    // Fallback across general catalog if fewer than 2 matched
    if (picked.length < 2) {
      for (const p of ALL_PRODUCTS) {
        if (picked.length >= 2) break;
        const eff = getEffectiveProduct(p);
        if (
          !usedSkus.has(p.sku) &&
          eff.in_stock &&
          preferredCats.includes(p.category_slug)
        ) {
          picked.push(eff);
          usedSkus.add(p.sku);
        }
      }
    }

    return [baseEff, ...picked];
  }, [baseProduct, activeVehicle?.vehicle_id, getEffectiveProduct]);

  const [selectedSkus, setSelectedSkus] = useState<string[]>(() =>
    bundleItems.map((p) => p.sku)
  );

  useEffect(() => {
    setSelectedSkus(bundleItems.filter((p) => p.in_stock).map((p) => p.sku));
  }, [bundleItems]);

  if (bundleItems.length < 2) return null;

  const toggleSku = (sku: string) => {
    setSelectedSkus((prev) =>
      prev.includes(sku) ? prev.filter((s) => s !== sku) : [...prev, sku]
    );
  };

  const selectedItems = bundleItems.filter((p) => selectedSkus.includes(p.sku));
  const bundleTotal = selectedItems.reduce((sum, p) => sum + p.price_aud, 0);
  const cryptoBundleTotal = Number((bundleTotal * 0.95).toFixed(2));

  return (
    <section
      aria-labelledby="fbt-heading"
      className="mt-14 border-t border-slate-200 pt-10"
    >
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold text-amber-800">Workshop-Recommended Kit</p>
          <h2 id="fbt-heading" className="mt-1 font-display text-xl font-bold text-slate-900 sm:text-2xl">
            Frequently Bought Together
          </h2>
        </div>
        <span className="text-xs text-slate-500">
          Bundle together to hit the $199 Free Standard AU Shipping threshold
        </span>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 border border-slate-200 bg-white p-5 lg:grid-cols-12 lg:items-center">
        {/* Visual Bundle Strip */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-8">
          {bundleItems.map((item, idx) => {
            const checked = selectedSkus.includes(item.sku);
            const isBase = idx === 0;
            return (
              <div
                key={item.sku}
                className={`relative flex flex-col justify-between rounded-sm border p-3.5 transition-colors ${
                  checked ? 'border-amber-500 bg-amber-50/30' : 'border-slate-200 bg-slate-50/60 opacity-70'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-900">
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={!item.in_stock}
                        onChange={() => toggleSku(item.sku)}
                        className="h-4 w-4 rounded accent-amber-700"
                      />
                      <span className="font-mono text-[11px] text-slate-600">
                        {isBase ? 'This Part' : 'Add-On'}
                      </span>
                    </label>
                    {idx > 0 && (
                      <Plus className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    )}
                  </div>

                  <div className="mt-2.5 flex items-center gap-3">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded border border-slate-200 bg-white">
                      <PartImage
                        sku={item.sku}
                        primarySrc={item.images[0]}
                        categorySlug={item.category_slug}
                        alt={item.part_name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="font-mono text-[11px] text-slate-500">{item.brand}</div>
                      <a
                        href={`/parts/${item.category_slug}/${item.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`/parts/${item.category_slug}/${item.slug}`);
                        }}
                        className="line-clamp-2 text-xs font-semibold text-slate-900 hover:text-amber-800"
                      >
                        {item.part_name}
                      </a>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2">
                  <span className="font-mono text-[11px] text-slate-500">{item.sku}</span>
                  <span className="font-mono text-xs font-bold text-slate-900 tabular-nums">
                    ${item.price_aud.toFixed(2)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bundle Summary & 1-Click Add CTA */}
        <div className="flex flex-col justify-between border-t border-slate-200 pt-5 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          <div>
            <div className="text-xs text-slate-500">
              Combined Total ({selectedItems.length}{' '}
              {selectedItems.length === 1 ? 'part' : 'parts'} selected)
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
              ${bundleTotal.toFixed(2)}{' '}
              <span className="text-xs font-normal text-slate-500">AUD incl. GST</span>
            </div>
            <div className="mt-1 font-mono text-xs text-emerald-700 tabular-nums">
              Or ${cryptoBundleTotal.toFixed(2)} AUD with 5% BTC/USDT discount
            </div>
            {bundleTotal >= 199 && !selectedItems.some((p) => p.dangerous_goods || p.bulky_freight) && (
              <div className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-amber-800">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Unlocks FREE Standard AU Express Shipping</span>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={selectedItems.length === 0}
            onClick={() => addMultipleToCart(selectedItems.map((i) => i.sku))}
            className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-sm bg-amber-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-amber-700 disabled:opacity-50"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span>
              Add {selectedItems.length} Selected{' '}
              {selectedItems.length === 1 ? 'Part' : 'Parts'} to Cart
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
