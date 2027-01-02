import {
  AlertTriangle,
  Check,
  MessageSquare,
  Minus,
  Plus,
  Scale,
  Search,
  ShieldCheck,
  ShoppingBag,
  Truck,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { FrequentlyBoughtTogether } from '../components/FrequentlyBoughtTogether';
import { PartImage } from '../components/PartImage';
import { PostcodeEstimator } from '../components/PostcodeEstimator';
import { ProductCard } from '../components/ProductCard';
import { TrustpilotSlider } from '../components/TrustpilotSlider';
import { useStore } from '../context/StoreContext';
import {
  getCompatibilityMatrix,
  getFitmentForProductAndVehicle,
  PRODUCT_BY_SLUG,
  queryCatalog,
} from '../data/catalog';
import { CATEGORY_BY_SLUG } from '../data/categories';
import { SITE_CONFIG } from '../data/siteConfig';
import { brandsOf, slugify, subcategoryPath } from '../data/taxonomy';
import Link from 'next/link';
import { applySeoMetadata } from '../lib/seo';
import type { PageSeo } from '../lib/pageSeoTypes';

interface ProductDetailPageProps {
  categorySlug: string;
  slug: string;
  seo?: PageSeo;
}

export function ProductDetailPage({ categorySlug, slug, seo }: ProductDetailPageProps) {
  const {
    navigate,
    activeVehicle,
    activeVehicleLabel,
    addToCart,
    setCartOpen,
    compareSkus,
    toggleCompare,
    storefrontSettings,
    getEffectiveProduct,
  } = useStore();

  const rawProduct = PRODUCT_BY_SLUG.get(slug);
  const product = rawProduct ? getEffectiveProduct(rawProduct) : undefined;
  const category = CATEGORY_BY_SLUG.get(product?.category_slug ?? categorySlug);

  const [quantity, setQuantity] = useState(1);
  const [matrixFilter, setMatrixFilter] = useState('');

  const compatibilityRows = useMemo(
    () => (product ? getCompatibilityMatrix(product.sku) : []),
    [product]
  );

  const activeFitment = useMemo(
    () =>
      product && activeVehicle
        ? getFitmentForProductAndVehicle(product.sku, activeVehicle.vehicle_id)
        : null,
    [product, activeVehicle]
  );

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return queryCatalog({
      categorySlug: product.category_slug,
      vehicleId: activeVehicle?.vehicle_id,
    })
      .filter((p) => p.sku !== product.sku)
      .slice(0, 3);
  }, [product, activeVehicle]);

  // Strict Consolidated Canonical URL + Product Schema.org JSON-LD
  useEffect(() => {
    if (!product) return;
    const canonicalPath = `/parts/${product.category_slug}/${product.slug}`;
    applySeoMetadata({
      title: seo?.title ?? `${product.brand} ${product.part_name} (${product.sku}) — AU AUTO SPARES DIRECT`,
      description: seo?.description ?? `${product.brand} ${product.part_name} | OEM ${product.oem_number} | $${product.price_aud.toFixed(2)} AUD incl. GST. Verified fitment across ${compatibilityRows.length} Australian vehicle variants.`,
      canonicalPath,
    });
  }, [product, compatibilityRows.length, seo]);

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900">Part Not Found</h1>
        <p className="mt-2 text-sm text-slate-600">
          This SKU or product slug could not be located in our consolidated catalog.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-6 rounded-sm bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-700"
        >
          Return to Catalog
        </button>
      </div>
    );
  }

  const filteredMatrix = compatibilityRows.filter(({ vehicle, fitment }) => {
    if (!matrixFilter.trim()) return true;
    const q = matrixFilter.toLowerCase();
    return (
      vehicle.make.toLowerCase().includes(q) ||
      vehicle.model.toLowerCase().includes(q) ||
      vehicle.series.toLowerCase().includes(q) ||
      vehicle.engine_code.toLowerCase().includes(q) ||
      fitment.position.toLowerCase().includes(q)
    );
  });

  // Pin active garage vehicle at top of matrix when present
  const sortedMatrix = [...filteredMatrix].sort((a, b) => {
    if (activeVehicle && a.vehicle.vehicle_id === activeVehicle.vehicle_id) return -1;
    if (activeVehicle && b.vehicle.vehicle_id === activeVehicle.vehicle_id) return 1;
    return 0;
  });

  const cryptoUnitPrice = Number((product.price_aud * 0.95).toFixed(2));
  const isCompared = compareSkus.includes(product.sku);
  const cleanWa = storefrontSettings.whatsappNumber.replace(/[^\d]/g, '');
  const waHref = `https://wa.me/${cleanWa}?text=${encodeURIComponent(
    `Hi AU AUTO SPARES DIRECT, please verify fitment for SKU ${product.sku} (${product.brand} ${product.part_name}, OEM ${product.oem_number})${
      activeVehicleLabel ? ` on my ${activeVehicleLabel}` : ''
    }.`
  )}`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 pb-24 sm:px-6 lg:px-8 lg:pb-16">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
          className="hover:text-slate-900"
        >
          Home
        </a>
        <span aria-hidden="true">/</span>
        <a
          href={`/shop/${product.category_slug}`}
          onClick={(e) => {
            e.preventDefault();
            navigate(`/shop/${product.category_slug}`);
          }}
          className="hover:text-slate-900"
        >
          {category?.name ?? product.category_slug}
        </a>
        <span aria-hidden="true">/</span>
        <Link href={`${subcategoryPath(product.category_slug, product.subcategory_id)}/`} className="hover:text-slate-900">
          {product.subcategory_id}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-mono font-medium text-slate-900">{product.sku}</span>
      </nav>

      {/* Contiguous Purchase Module: Sticky Gallery Left + Sticky Purchase Box Right */}
      <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Left: Product Visual Gallery */}
        <div className="lg:col-span-6">
          <div className="lg:sticky lg:top-32">
            <div className="aspect-[4/3] w-full overflow-hidden border border-slate-200 bg-slate-100">
              <PartImage
                sku={product.sku}
                primarySrc={product.images[0]}
                categorySlug={product.category_slug}
                alt={`${product.brand} ${product.part_name}`}
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span className="font-mono">Canonical Path: /parts/{product.category_slug}/{product.slug}</span>
              <span className="font-mono">Weight: {product.weight_kg} kg</span>
            </div>
          </div>
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
            {brandsOf(product.brand).map((b) => (
              <Link key={b} href={`/brands/${slugify(b)}/`} className="font-semibold uppercase tracking-wide text-amber-800 hover:underline">
                {b}
              </Link>
            ))}
            <span aria-hidden="true">·</span>
            <span className="font-mono text-slate-700">SKU {product.sku}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-slate-700">OEM {product.oem_number}</span>
          </div>

          <h1 className="mt-2 font-display text-2xl font-bold leading-tight tracking-tight text-slate-900 sm:text-3xl">
            {product.part_name}
          </h1>
          {seo?.intro && <p className="mt-2 text-sm leading-relaxed text-slate-600">{seo.intro}</p>}

          {/* Active Vehicle Fitment Status */}
          <div className="mt-5">
            {activeVehicle ? (
              activeFitment ? (
                <div className="rounded-sm border border-emerald-200 bg-emerald-50 p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
                    <Check className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                    <span>Confirmed Fit for {activeVehicleLabel}</span>
                  </div>
                  <p className="mt-1 text-xs text-emerald-800">
                    Position: <strong>{activeFitment.position}</strong> · {activeFitment.fitment_notes}
                  </p>
                </div>
              ) : (
                <div className="rounded-sm border border-rose-200 bg-rose-50 p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-rose-900">
                    <XCircle className="h-4 w-4 text-rose-700" aria-hidden="true" />
                    <span>Not Listed for {activeVehicleLabel}</span>
                  </div>
                  <p className="mt-1 text-xs text-rose-800">
                    This consolidated SKU does not match your saved garage vehicle. Check the Compatibility Matrix below or filter the shop by your vehicle.
                  </p>
                </div>
              )
            ) : (
              <div className="rounded-sm border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
                Select your <strong>Year, Make, Model &amp; Engine</strong> in the Fitment Finder bar above to verify instant fitment across {compatibilityRows.length} supported Australian vehicle variants.
              </div>
            )}
          </div>

          {/* Pricing Block */}
          <div className="mt-6 border-y border-slate-200 py-5">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <div>
                <div className="font-mono text-3xl font-bold text-slate-900 tabular-nums">
                  ${product.price_aud.toFixed(2)}{' '}
                  <span className="text-sm font-medium text-slate-500">AUD</span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span>Includes 10% Australian GST · {product.warranty_months}-Month Australian Warranty</span>
                  <span aria-hidden="true">·</span>
                  <span className={product.in_stock ? 'font-semibold text-emerald-700' : 'font-semibold text-rose-700'}>
                    {product.in_stock
                      ? product.stock_qty !== undefined
                        ? `In Stock (${product.stock_qty} units in Burton SA)`
                        : 'In Stock (Burton SA Hub)'
                      : `Out of Stock${product.restock_note ? ` — ${product.restock_note}` : ''}`}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <div className="font-mono text-sm font-semibold text-emerald-700 tabular-nums">
                  ${cryptoUnitPrice.toFixed(2)} AUD with BTC / USDT
                </div>
                <div className="text-[11px] text-slate-500">Automatic 5% crypto checkout discount</div>
              </div>
            </div>
          </div>

          {/* ADG 7.8 Dangerous Goods / Bulky Freight Notice */}
          {product.dangerous_goods && (
            <div className="mt-5 rounded-sm border border-amber-300 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950">
              <div className="flex items-center gap-2 font-semibold text-amber-900">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Australian Dangerous Goods (ADG 7.8) Road Freight Notice</span>
              </div>
              <p className="mt-1">{SITE_CONFIG.compliance.adgNotice}</p>
            </div>
          )}

          {product.bulky_freight && !product.dangerous_goods && (
            <div className="mt-5 rounded-sm border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
              <strong>Bulky Freight Item ($39.00 National Road Freight):</strong> Dispatched via TNT / StarTrack commercial road freight to street or workshop addresses.
            </div>
          )}

          {/* Quantity & Buy CTAs */}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <div className="inline-flex h-12 items-center justify-between rounded-sm border border-slate-300 bg-white sm:w-32">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-full w-10 items-center justify-center text-slate-600 hover:bg-slate-50"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="font-mono text-sm font-semibold tabular-nums">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                className="flex h-full w-10 items-center justify-center text-slate-600 hover:bg-slate-50"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!product.in_stock}
              onClick={() => {
                addToCart(product.sku, quantity);
                setCartOpen(true);
              }}
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-sm bg-amber-500 px-6 text-sm font-semibold text-white transition-colors hover:bg-amber-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>
                {product.in_stock
                  ? `Add to Cart · $${(product.price_aud * quantity).toFixed(2)} AUD`
                  : 'Currently Out of Stock'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => toggleCompare(product.sku)}
              className={`inline-flex h-12 items-center justify-center gap-2 rounded-sm border px-4 text-xs font-semibold transition-colors ${
                isCompared
                  ? 'border-amber-700 bg-amber-50 text-amber-800'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-slate-900'
              }`}
            >
              <Scale className="h-4 w-4" aria-hidden="true" />
              <span>{isCompared ? 'Comparing' : 'Compare'}</span>
            </button>
          </div>

          {/* Secondary WhatsApp VIN Verification CTA */}
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-sm border border-slate-300 bg-white text-xs font-semibold text-slate-800 transition-colors hover:border-emerald-600 hover:text-emerald-700"
          >
            <MessageSquare className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            <span>Verify VIN / Order Directly via WhatsApp Concierge</span>
          </a>

          {/* Payment Rails & Dispatch Summary */}
          <div className="mt-6 grid grid-cols-1 gap-3 border-t border-slate-200 pt-5 text-xs text-slate-600 sm:grid-cols-2">
            <div className="flex items-start gap-2.5">
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <div>
                <div className="font-semibold text-slate-900">Dispatched from Burton, SA 5110</div>
                <div>
                  {product.dangerous_goods
                    ? 'ADG 7.8 Road Express ($24.95)'
                    : product.bulky_freight
                    ? 'Bulky Commercial Road Freight ($39.00)'
                    : product.price_aud >= 199
                    ? 'Qualifies for FREE Standard AU Express'
                    : '$14.95 flat shipping (Free over $199)'}
                </div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <div>
                <div className="font-semibold text-slate-900">Direct Payment Rails Only</div>
                <div>EFT / PayID / OSKO · BTC &amp; USDT (5% Off) · Zip Money · Afterpay</div>
              </div>
            </div>
          </div>

          {/* Live Australian Postcode Delivery ETA & Freight Calculator */}
          <PostcodeEstimator
            priceAud={product.price_aud * quantity}
            dangerousGoods={product.dangerous_goods}
            bulkyFreight={product.bulky_freight}
          />

          {/* Product Description & Technical Specifications */}
          <div className="mt-8 border-t border-slate-200 pt-6">
            <h2 className="font-display text-base font-bold text-slate-900">Technical Specifications</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{product.description}</p>
            <dl className="mt-4 divide-y divide-slate-200 border-y border-slate-200 text-xs">
              <div className="grid grid-cols-2 py-2.5">
                <dt className="font-medium text-slate-500">Part SKU</dt>
                <dd className="font-mono font-semibold text-slate-900">{product.sku}</dd>
              </div>
              <div className="grid grid-cols-2 py-2.5">
                <dt className="font-medium text-slate-500">OEM Cross-Reference</dt>
                <dd className="font-mono font-semibold text-slate-900">{product.oem_number}</dd>
              </div>
              <div className="grid grid-cols-2 py-2.5">
                <dt className="font-medium text-slate-500">Category / Sub-Type</dt>
                <dd className="text-slate-900">
                  {category?.name} · {product.subcategory_id}
                </dd>
              </div>
              {Object.entries(product.specs_json).map(([key, val]) => (
                <div key={key} className="grid grid-cols-2 py-2.5">
                  <dt className="font-medium text-slate-500">{key}</dt>
                  <dd className="text-slate-900">{val}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      {/* Frequently Bought Together Workshop Bundle */}
      <FrequentlyBoughtTogether baseProduct={product} />

      {/* Consolidated Relational Vehicle Compatibility Matrix Table */}
      <section aria-labelledby="matrix-heading" className="mt-14 border-t border-slate-200 pt-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold text-amber-800">Consolidated Fitment Matrix</p>
            <h2 id="matrix-heading" className="mt-1 font-display text-2xl font-bold text-slate-900">
              Compatible Australian Vehicles ({compatibilityRows.length} Engine Variants)
            </h2>
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={matrixFilter}
              onChange={(e) => setMatrixFilter(e.target.value)}
              placeholder="Filter make, series, or engine code..."
              className="h-10 w-full rounded-sm border border-slate-300 bg-white pl-9 pr-3 text-xs focus:border-amber-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-5 overflow-x-auto border border-slate-200">
          <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">Years</th>
                <th className="px-4 py-3 font-semibold">Make &amp; Model</th>
                <th className="px-4 py-3 font-semibold">Series</th>
                <th className="px-4 py-3 font-semibold">Engine &amp; Code</th>
                <th className="px-4 py-3 font-semibold">Position</th>
                <th className="px-4 py-3 font-semibold">Fitment Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {sortedMatrix.map(({ vehicle, fitment }) => {
                const isMine = activeVehicle?.vehicle_id === vehicle.vehicle_id;
                return (
                  <tr
                    key={`${fitment.sku}-${vehicle.vehicle_id}`}
                    className={isMine ? 'bg-emerald-50/70' : 'hover:bg-slate-50'}
                  >
                    <td className="whitespace-nowrap px-4 py-3 font-mono font-medium text-slate-900 tabular-nums">
                      {vehicle.year_from}–{vehicle.year_to}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {vehicle.make} {vehicle.model}
                      {isMine && (
                        <span className="ml-2 font-mono text-[11px] font-semibold text-emerald-700">
                          · YOUR GARAGE
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-700">{vehicle.series}</td>
                    <td className="px-4 py-3 font-mono text-slate-800">
                      {vehicle.engine_size} {vehicle.engine_code} ({vehicle.fuel_type})
                    </td>
                    <td className="px-4 py-3 text-slate-700">{fitment.position}</td>
                    <td className="px-4 py-3 text-slate-600">{fitment.fitment_notes}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mandatory Australian Compliance Advisory */}
        <p className="mt-4 text-xs leading-relaxed text-slate-500">
          {SITE_CONFIG.compliance.fitmentAdvisory}
        </p>
      </section>

      {/* Related Parts in Same Category */}
      {relatedProducts.length > 0 && (
        <section className="mt-14 border-t border-slate-200 pt-10">
          <h2 className="font-display text-xl font-bold text-slate-900">
            Related {category?.shortName} Parts
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedProducts.map((p) => (
              <ProductCard key={p.sku} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Verified Australian Customer Feedback Carousel */}
      <div className="-mx-4 mt-14 sm:-mx-6 lg:-mx-8">
        <TrustpilotSlider />
      </div>

      {/* Mobile Sticky Bottom Buy Bar (Only on PDP on small screens) */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-2.5 shadow-lg lg:hidden">
        <div>
          <div className="font-mono text-base font-bold text-slate-900 tabular-nums">
            ${product.price_aud.toFixed(2)} AUD
          </div>
          <div className="text-[11px] text-slate-500">incl. GST · {product.sku}</div>
        </div>
        <button
          type="button"
          onClick={() => {
            addToCart(product.sku, quantity);
            setCartOpen(true);
          }}
          className="h-10 rounded-sm bg-amber-500 px-5 text-xs font-semibold text-white hover:bg-amber-700"
        >
          Add to Cart
        </button>
      </div>
    </div>
  );
}
