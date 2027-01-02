import { RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { InstantSearchBar } from '../components/InstantSearchBar';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { ALL_PRODUCTS, queryCatalog } from '../data/catalog';
import { CATEGORIES, CATEGORY_BY_SLUG } from '../data/categories';
import { applySeoMetadata } from '../lib/seo';
import type { PageSeo } from '../lib/pageSeoTypes';
import { subcategoryPath } from '../data/taxonomy';

interface ShopPageProps {
  categorySlug?: string;
  seo?: PageSeo;
  /** Set on a subcategory page. */
  subcategory?: string;
  /** Set on a brand page. */
  brand?: string;
  links?: { label: string; href: string }[];
}

type AvailabilityFilter = 'all' | 'in-stock' | 'out-of-stock';
type PricePreset = 'all' | 'under-100' | '100-250' | '250-500' | 'over-500';

const PAGE_SIZE = 24;

const PRICE_PRESETS: Array<{ id: PricePreset; label: string }> = [
  { id: 'all', label: 'Any Price (AUD)' },
  { id: 'under-100', label: 'Under $100' },
  { id: '100-250', label: '$100 – $250' },
  { id: '250-500', label: '$250 – $500' },
  { id: 'over-500', label: '$500+' },
];

export function ShopPage({ categorySlug, seo, subcategory, brand, links }: ShopPageProps) {
  const {
    activeVehicle,
    activeVehicleLabel,
    clearActiveVehicle,
    navigate,
    searchParams,
    getEffectiveProduct,
  } = useStore();
  const activeCategory = categorySlug ? CATEGORY_BY_SLUG.get(categorySlug) : undefined;

  const urlQuery = searchParams.get('q') ?? '';
  const [search, setSearch] = useState(urlQuery);

  useEffect(() => {
    if (urlQuery) {
      setSearch(urlQuery);
      setVisibleCount(PAGE_SIZE);
    }
  }, [urlQuery]);
  const selectedSubcategory = subcategory ?? '';
  const [pickedBrand, setSelectedBrand] = useState('');
  const selectedBrand = brand ?? pickedBrand;
  const [availability, setAvailability] = useState<AvailabilityFilter>('all');
  const [pricePreset, setPricePreset] = useState<PricePreset>('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [dgOnly, setDgOnly] = useState(false);
  const [freeShipOnly, setFreeShipOnly] = useState(false);
  const [sort, setSort] = useState<'featured' | 'price-asc' | 'price-desc' | 'name-asc'>('featured');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Reset sub-filters when switching categories or active vehicle
  useEffect(() => {
    setSelectedBrand('');
    setVisibleCount(PAGE_SIZE);
  }, [categorySlug, activeVehicle?.vehicle_id]);

  // Enforce strict canonical URL without query parameters
  useEffect(() => {
    // Subcategory and brand pages use their own address, read from the browser.
    const canonicalPath =
      subcategory || brand ? window.location.pathname : activeCategory ? `/shop/${activeCategory.slug}` : '/shop';
    applySeoMetadata({
      title: seo
        ? seo.title
        : activeCategory
        ? `${activeCategory.name} Australia — AU AUTO SPARES DIRECT`
        : 'Shop 520+ Car Spare Parts Australia — AU AUTO SPARES DIRECT',
      description: seo
        ? seo.description
        : activeCategory
        ? `${activeCategory.description} Shop ${activeCategory.targetSkuCount} verified SKUs with nationwide Australian delivery.`
        : 'Browse 520+ consolidated car spare parts, service kits, slotted brakes, batteries, and 4x4 upgrades filtered by your Australian vehicle engine code.',
      canonicalPath,
    });
  }, [activeCategory, seo]);

  const vehicleScopedProducts = useMemo(
    () =>
      activeVehicle
        ? queryCatalog({ vehicleId: activeVehicle.vehicle_id })
        : ALL_PRODUCTS,
    [activeVehicle]
  );

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of vehicleScopedProducts) {
      map.set(p.category_slug, (map.get(p.category_slug) ?? 0) + 1);
    }
    return map;
  }, [vehicleScopedProducts]);

  const brandCounts = useMemo(() => {
    const pool = activeCategory
      ? vehicleScopedProducts.filter((p) => p.category_slug === activeCategory.slug)
      : vehicleScopedProducts;
    const map = new Map<string, number>();
    for (const p of pool) {
      map.set(p.brand, (map.get(p.brand) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [activeCategory, vehicleScopedProducts]);

  const results = useMemo(() => {
    const base = queryCatalog({
      categorySlug: activeCategory?.slug,
      subcategory: selectedSubcategory || undefined,
      vehicleId: activeVehicle?.vehicle_id,
      search,
      brand: selectedBrand || undefined,
      dgOnly,
      sort,
    });

    const minNum = minPrice.trim() ? Number(minPrice) : null;
    const maxNum = maxPrice.trim() ? Number(maxPrice) : null;

    const filtered = base.filter((raw) => {
      const eff = getEffectiveProduct(raw);
      if (availability === 'in-stock' && !eff.in_stock) return false;
      if (availability === 'out-of-stock' && eff.in_stock) return false;
      if (freeShipOnly && (eff.price_aud < 199 || eff.dangerous_goods)) return false;

      if (pricePreset === 'under-100' && eff.price_aud >= 100) return false;
      if (pricePreset === '100-250' && (eff.price_aud < 100 || eff.price_aud > 250)) return false;
      if (pricePreset === '250-500' && (eff.price_aud < 250 || eff.price_aud > 500)) return false;
      if (pricePreset === 'over-500' && eff.price_aud <= 500) return false;

      if (minNum !== null && Number.isFinite(minNum) && eff.price_aud < minNum) return false;
      if (maxNum !== null && Number.isFinite(maxNum) && eff.price_aud > maxNum) return false;

      return true;
    });

    // Re-sort if live Firestore price overrides affect price sort
    if (sort === 'price-asc') {
      return [...filtered].sort(
        (a, b) => getEffectiveProduct(a).price_aud - getEffectiveProduct(b).price_aud
      );
    }
    if (sort === 'price-desc') {
      return [...filtered].sort(
        (a, b) => getEffectiveProduct(b).price_aud - getEffectiveProduct(a).price_aud
      );
    }
    return filtered;
  }, [
    activeCategory?.slug,
    selectedSubcategory,
    activeVehicle?.vehicle_id,
    search,
    selectedBrand,
    dgOnly,
    freeShipOnly,
    availability,
    pricePreset,
    minPrice,
    maxPrice,
    sort,
    getEffectiveProduct,
  ]);

  const visibleProducts = results.slice(0, visibleCount);

  const activeFilterCount = [
    search.trim().length > 0,
    pickedBrand !== '',
    availability !== 'all',
    pricePreset !== 'all',
    minPrice.trim().length > 0,
    maxPrice.trim().length > 0,
    dgOnly,
    freeShipOnly,
  ].filter(Boolean).length;

  const resetAllFilters = () => {
    setSearch('');
    setSelectedBrand('');
    setAvailability('all');
    setPricePreset('all');
    setMinPrice('');
    setMaxPrice('');
    setDgOnly(false);
    setFreeShipOnly(false);
    setVisibleCount(PAGE_SIZE);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Page Header & Breadcrumb */}
      <div className="border-b border-slate-200 pb-6">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500">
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
            href="/shop"
            onClick={(e) => {
              e.preventDefault();
              navigate('/shop');
            }}
            className={activeCategory || brand ? 'hover:text-slate-900' : 'font-semibold text-slate-900'}
          >
            Shop All Parts
          </a>
          {brand && (
            <>
              <span aria-hidden="true">/</span>
              <Link href="/brands/" className="hover:text-slate-900">Brands</Link>
              <span aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900">{brand}</span>
            </>
          )}
          {activeCategory && (
            <>
              <span aria-hidden="true">/</span>
              {subcategory ? (
                <>
                  <Link href={`/shop/${activeCategory.slug}/`} className="hover:text-slate-900">{activeCategory.name}</Link>
                  <span aria-hidden="true">/</span>
                  <span className="font-semibold text-slate-900">{subcategory}</span>
                </>
              ) : (
                <span className="font-semibold text-slate-900">{activeCategory.name}</span>
              )}
            </>
          )}
        </nav>

        <div className="mt-3 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {seo?.h1 ?? (activeCategory ? activeCategory.name : 'All Automotive Spare Parts')}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
              {seo?.intro ??
                activeCategory?.description ??
                'Consolidated physical SKU catalog mapped across 68 Australian engine variants. All prices in AUD inclusive of 10% GST.'}
            </p>
          </div>
          <div className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
            Showing {visibleProducts.length} of {results.length} consolidated SKUs
          </div>
        </div>

        {links && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="block rounded-sm border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-amber-600 hover:text-amber-800"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        )}

        {/* Active Vehicle Context Notice */}
        {activeVehicle && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-sm border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs">
            <span className="text-slate-800">
              Filtering catalog strictly for Confirmed Fit matches on{' '}
              <strong className="font-semibold text-slate-950">{activeVehicleLabel}</strong>
            </span>
            <button
              type="button"
              onClick={clearActiveVehicle}
              className="inline-flex items-center gap-1 font-semibold text-amber-800 hover:text-amber-950"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Show all 520 SKUs</span>
            </button>
          </div>
        )}
      </div>

      {/* Main 2-Column Shop Layout: Left Filter Sidebar (lg:col-span-3) + Main Catalog (lg:col-span-9) */}
      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Mobile Filter Toggle */}
        <div className="flex items-center justify-between gap-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            aria-expanded={mobileFiltersOpen}
            className="inline-flex h-10 items-center gap-2 rounded-sm border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-900 hover:border-slate-900"
          >
            <SlidersHorizontal className="h-4 w-4 text-amber-700" aria-hidden="true" />
            <span>
              {mobileFiltersOpen ? 'Hide Filters' : 'Filter Parts'}
              {activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </span>
          </button>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="text-xs font-semibold text-amber-800 hover:underline"
            >
              Reset all
            </button>
          )}
        </div>

        {/* LEFT PRODUCT FILTER SIDEBAR */}
        <aside
          aria-label="Product catalog filters"
          className={`${
            mobileFiltersOpen ? 'block' : 'hidden'
          } lg:col-span-3 lg:block`}
        >
          <div className="space-y-6 border border-slate-200 bg-white p-5 lg:sticky lg:top-20">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-amber-700" aria-hidden="true" />
                <h2 className="font-display text-sm font-bold text-slate-900">Filter Catalog</h2>
              </div>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-xs font-semibold text-amber-800 hover:text-amber-950 hover:underline"
                >
                  Clear ({activeFilterCount})
                </button>
              )}
            </div>

            {/* 1. Categories */}
            <div>
              <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Categories
              </h3>
              <ul className="mt-2.5 space-y-1">
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      navigate('/shop');
                      setMobileFiltersOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-xs transition-colors ${
                      !activeCategory
                        ? 'bg-slate-900 font-semibold text-white'
                        : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <span>All Consolidated Parts</span>
                    <span className="font-mono text-[11px] opacity-80 tabular-nums">
                      {vehicleScopedProducts.length}
                    </span>
                  </button>
                </li>
                {CATEGORIES.map((cat) => {
                  const isCurrent = activeCategory?.slug === cat.slug;
                  const countForCat = categoryCounts.get(cat.slug) ?? 0;
                  return (
                    <li key={cat.id}>
                      <button
                        type="button"
                        onClick={() => {
                          navigate(`/shop/${cat.slug}`);
                          setMobileFiltersOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-xs transition-colors ${
                          isCurrent
                            ? 'bg-amber-500 font-semibold text-white'
                            : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                      >
                        <span className="truncate pr-2">{cat.shortName}</span>
                        <span className="font-mono text-[11px] opacity-80 tabular-nums">
                          {countForCat}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* 2. Subcategories (when a category is active) */}
            {activeCategory && (
              <div className="border-t border-slate-200 pt-5">
                <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Sub-Types
                </h3>
                <div className="mt-2.5 space-y-1">
                  <button
                    type="button"
                    onClick={() => navigate(`/shop/${activeCategory.slug}`)}
                    className={`block w-full rounded px-2.5 py-1.5 text-left text-xs ${
                      selectedSubcategory === ''
                        ? 'bg-slate-100 font-semibold text-slate-900'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    All {activeCategory.shortName}
                  </button>
                  {activeCategory.subcategories.map((sub) => (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => navigate(subcategoryPath(activeCategory.slug, sub))}
                      className={`block w-full rounded px-2.5 py-1.5 text-left text-xs ${
                        selectedSubcategory === sub
                          ? 'bg-amber-50 font-semibold text-amber-900'
                          : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {sub}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 3. Live Availability (Firestore Stock Synced) */}
            <div className="border-t border-slate-200 pt-5">
              <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Stock Availability
              </h3>
              <div className="mt-2.5 space-y-1.5">
                {[
                  { id: 'all', label: 'All Stock Statuses' },
                  { id: 'in-stock', label: 'In Stock — Burton SA Hub' },
                  { id: 'out-of-stock', label: 'Out of Stock / Restocking' },
                ].map((opt) => (
                  <label
                    key={opt.id}
                    className="flex cursor-pointer items-center gap-2 text-xs text-slate-700"
                  >
                    <input
                      type="radio"
                      name="availability"
                      checked={availability === opt.id}
                      onChange={() => setAvailability(opt.id as AvailabilityFilter)}
                      className="h-3.5 w-3.5 accent-amber-700"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* 4. Price Range (AUD) */}
            <div className="border-t border-slate-200 pt-5">
              <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Price Range (AUD)
              </h3>
              <div className="mt-2.5 space-y-1.5">
                {PRICE_PRESETS.map((preset) => (
                  <label
                    key={preset.id}
                    className="flex cursor-pointer items-center gap-2 text-xs text-slate-700"
                  >
                    <input
                      type="radio"
                      name="price-preset"
                      checked={pricePreset === preset.id}
                      onChange={() => {
                        setPricePreset(preset.id);
                        setMinPrice('');
                        setMaxPrice('');
                      }}
                      className="h-3.5 w-3.5 accent-amber-700"
                    />
                    <span>{preset.label}</span>
                  </label>
                ))}
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  placeholder="Min $"
                  aria-label="Minimum price AUD"
                  value={minPrice}
                  onChange={(e) => {
                    setMinPrice(e.target.value);
                    setPricePreset('all');
                  }}
                  className="h-9 w-full rounded border border-slate-300 px-2.5 font-mono text-xs tabular-nums focus:border-amber-500 focus:outline-none"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Max $"
                  aria-label="Maximum price AUD"
                  value={maxPrice}
                  onChange={(e) => {
                    setMaxPrice(e.target.value);
                    setPricePreset('all');
                  }}
                  className="h-9 w-full rounded border border-slate-300 px-2.5 font-mono text-xs tabular-nums focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>

            {/* 5. Brands */}
            <div className={brand ? 'hidden' : 'border-t border-slate-200 pt-5'}>
              <div className="flex items-center justify-between">
                <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Brands ({brandCounts.length})
                </h3>
                {selectedBrand && (
                  <button
                    type="button"
                    onClick={() => setSelectedBrand('')}
                    className="text-[11px] font-semibold text-amber-800 hover:underline"
                  >
                    All
                  </button>
                )}
              </div>
              <div className="mt-2.5 max-h-48 space-y-1 overflow-y-auto pr-1">
                {brandCounts.map(([brand, count]) => {
                  const active = selectedBrand === brand;
                  return (
                    <button
                      key={brand}
                      type="button"
                      onClick={() => setSelectedBrand(active ? '' : brand)}
                      className={`flex w-full items-center justify-between rounded px-2 py-1 text-left text-xs transition-colors ${
                        active
                          ? 'bg-amber-50 font-semibold text-amber-900'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate pr-2">{brand}</span>
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 6. Freight & Compliance Toggles */}
            <div className="border-t border-slate-200 pt-5">
              <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Freight &amp; Compliance
              </h3>
              <div className="mt-2.5 space-y-2">
                <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={freeShipOnly}
                    onChange={(e) => setFreeShipOnly(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-amber-700"
                  />
                  <span>Free AU Shipping Eligible ($199+)</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={dgOnly}
                    onChange={(e) => setDgOnly(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-amber-600"
                  />
                  <span>ADG 7.8 Road Freight Items Only</span>
                </label>
              </div>
            </div>
          </div>
        </aside>

        {/* RIGHT MAIN CATALOG AREA */}
        <div className="lg:col-span-9">
          {/* Top Search & Sort Bar */}
          <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center">
            <div className="flex-1">
              <InstantSearchBar
                placeholder="Search by Part Name, SKU, OEM #, or Brand..."
                onSubmitSearch={(q) => {
                  setSearch(q);
                  setVisibleCount(PAGE_SIZE);
                }}
              />
            </div>

            <div className="flex items-center gap-2 sm:w-56">
              <select
                aria-label="Sort parts"
                value={sort}
                onChange={(e) => setSort(e.target.value as typeof sort)}
                className="h-10 w-full rounded-sm border border-slate-300 bg-white px-3 text-xs text-slate-800 focus:border-amber-500 focus:outline-none"
              >
                <option value="featured">Sort: Featured / Trade</option>
                <option value="price-asc">Price: Low to High (AUD)</option>
                <option value="price-desc">Price: High to Low (AUD)</option>
                <option value="name-asc">Part Name: A to Z</option>
              </select>
            </div>
          </div>

          {/* Active Filters Summary Bar */}
          {activeFilterCount > 0 && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 text-xs">
              <div className="flex flex-wrap items-center gap-2 text-slate-600">
                <span className="font-semibold text-slate-900">Active:</span>
                {pickedBrand && (
                  <button
                    type="button"
                    onClick={() => setSelectedBrand('')}
                    className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-700 hover:border-slate-400"
                  >
                    <span>{pickedBrand}</span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
                {availability !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setAvailability('all')}
                    className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-700 hover:border-slate-400"
                  >
                    <span>{availability === 'in-stock' ? 'In Stock' : 'Out of Stock'}</span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
                {(pricePreset !== 'all' || minPrice || maxPrice) && (
                  <button
                    type="button"
                    onClick={() => {
                      setPricePreset('all');
                      setMinPrice('');
                      setMaxPrice('');
                    }}
                    className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-700 hover:border-slate-400"
                  >
                    <span>
                      {pricePreset !== 'all'
                        ? PRICE_PRESETS.find((p) => p.id === pricePreset)?.label
                        : `$${minPrice || '0'} – $${maxPrice || 'Any'}`}
                    </span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
                {freeShipOnly && (
                  <button
                    type="button"
                    onClick={() => setFreeShipOnly(false)}
                    className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-700 hover:border-slate-400"
                  >
                    <span>Free Shipping $199+</span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
                {dgOnly && (
                  <button
                    type="button"
                    onClick={() => setDgOnly(false)}
                    className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-amber-900"
                  >
                    <span>ADG 7.8 Only</span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={resetAllFilters}
                className="font-semibold text-amber-800 hover:underline"
              >
                Reset all filters
              </button>
            </div>
          )}

          {/* Results Grid */}
          {visibleProducts.length === 0 ? (
            <div className="my-10 rounded-lg border border-slate-200 bg-slate-50 p-10 text-center">
              <p className="text-base font-semibold text-slate-900">
                No matching parts found for this filter combination
              </p>
              <p className="mt-1.5 text-sm text-slate-600">
                Try clearing a price range, availability, or brand filter, or message our Burton SA parts desk with your VIN / Rego.
              </p>
              <div className="mt-5 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="rounded-sm bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                >
                  Reset Filters
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/contact')}
                  className="rounded-sm border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:border-slate-900"
                >
                  Request VIN Check
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {visibleProducts.map((product) => (
                  <ProductCard key={product.sku} product={product} />
                ))}
              </div>

              {visibleCount < results.length && (
                <div className="mt-10 flex flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
                    className="inline-flex h-11 items-center rounded-sm border border-slate-900 bg-white px-6 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-900 hover:text-white"
                  >
                    Load More Parts ({results.length - visibleCount} remaining)
                  </button>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    Displaying {visibleProducts.length} / {results.length}
                  </span>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
