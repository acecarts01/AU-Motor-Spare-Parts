import { ArrowRight, Check, ShieldCheck, Truck } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { AbnVerificationTrigger } from '../components/AbnVerificationTrigger';
import { ProductCard } from '../components/ProductCard';
import { TrustpilotSlider } from '../components/TrustpilotSlider';
import { useStore } from '../context/StoreContext';
import { getCatalogStats, queryCatalog } from '../data/catalog';
import { CATEGORIES } from '../data/categories';
import { TRUSTPILOT_SUMMARY } from '../data/reviews';
import { SITE_CONFIG } from '../data/siteConfig';
import { applySeoMetadata } from '../lib/seo';

const POPULAR_AU_VEHICLES = [
  { label: 'Toyota HiLux 2.8L (1GD-FTV)', vehicleId: 'TOY-HIL-1GD', year: 2021 },
  { label: 'Ford Ranger 3.2L (P5AT)', vehicleId: 'FOR-RAN-32P', year: 2019 },
  { label: 'Isuzu D-MAX 3.0L (4JJ3-TCX)', vehicleId: 'ISU-DMX-4JJ3', year: 2022 },
  { label: 'Toyota Corolla 1.8L Hybrid', vehicleId: 'TOY-COR-2ZH', year: 2021 },
  { label: 'Holden Commodore VF2 LS3', vehicleId: 'HOL-COM-62V', year: 2016 },
  { label: 'Mazda CX-5 2.5L SkyActiv', vehicleId: 'MAZ-CX5-25P', year: 2020 },
  { label: 'Mitsubishi Triton 2.4L (4N15)', vehicleId: 'MIT-TRI-4N15', year: 2020 },
  { label: 'Hyundai i30 2.0L (G4NA)', vehicleId: 'HYU-I30-G4NA', year: 2021 },
];

export function HomePage() {
  const { navigate, activeVehicle, activeVehicleLabel, selectVehicle } = useStore();
  const stats = useMemo(() => getCatalogStats(), []);

  useEffect(() => {
    applySeoMetadata({
      title: 'AU AUTO SPARES DIRECT — Car Spare Parts Australia & 4x4 Upgrades',
      description:
        'Shop 520+ precision car spare parts in Australia with verified Year, Make, Model & Engine fitment. Operated by an ABN-verified Australian proprietary company.',
      canonicalPath: '/',
    });
  }, []);

  const featuredProducts = useMemo(() => {
    const matched = queryCatalog({
      vehicleId: activeVehicle?.vehicle_id,
      sort: 'featured',
    });
    return matched.slice(0, 6);
  }, [activeVehicle]);

  return (
    <div>
      {/* Section 1: Storefront Hero (Balanced 2-Column Split + Full-Width Proof Strip Below) */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Left Copy Column */}
            <div className="flex flex-col justify-between lg:col-span-6">
              <div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500">
                  <span className="font-semibold text-amber-800">Australian Direct Trade &amp; Retail</span>
                  <span aria-hidden="true">·</span>
                  <AbnVerificationTrigger label="ABN Verified Business" variant="light" />
                  <span aria-hidden="true">·</span>
                  <span>Burton, SA 5110</span>
                </div>

                <h1 className="mt-4 font-display text-[clamp(2.1rem,4vw,3.35rem)] font-bold leading-[1.08] tracking-tight text-slate-900">
                  Precision car spare parts engineered for Australian roads.
                </h1>

                <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">
                  Verify exact OEM fitment across {stats.totalSkus} consolidated SKUs and{' '}
                  {stats.totalFitments.toLocaleString()}+ Australian engine mappings — from Toyota HiLux 1GD-FTV logbook service kits to DBA slotted brakes and 4x4 touring upgrades.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('/shop')}
                    className="inline-flex h-12 items-center gap-2 whitespace-nowrap rounded-sm bg-amber-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2"
                  >
                    <span>Shop All {stats.totalSkus} Parts</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/wholesale')}
                    className="inline-flex h-12 items-center whitespace-nowrap rounded-sm border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-900 transition-colors hover:border-slate-900"
                  >
                    Workshop Trade Accounts
                  </button>
                </div>
              </div>

              {/* Popular AU Vehicle Quick-Lock Strip */}
              <div className="mt-8 border-t border-slate-200 pt-5">
                <div className="text-xs font-semibold text-slate-700">
                  Quick-Lock Popular Australian Vehicles:
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {POPULAR_AU_VEHICLES.map((v) => {
                    const isSelected = activeVehicle?.vehicle_id === v.vehicleId;
                    return (
                      <button
                        key={v.vehicleId}
                        type="button"
                        onClick={() => {
                          selectVehicle(v.vehicleId, v.year, true);
                          navigate('/shop');
                        }}
                        className={`rounded-sm border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          isSelected
                            ? 'border-amber-700 bg-amber-50 text-amber-900'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-400 hover:bg-white'
                        }`}
                      >
                        {v.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Hero Photography */}
            <div className="group relative overflow-hidden rounded-sm border border-slate-200 bg-slate-900 lg:col-span-6">
              <img
                src={SITE_CONFIG.assets.hero}
                alt="Precision slotted brake rotor, 4x4 suspension coilover strut, spin-on oil filter and billet timing gear on an Australian workshop bench"
                referrerPolicy="no-referrer"
                className="aspect-[16/10] h-full w-full object-cover brightness-110 saturate-[1.1] transition-transform duration-700 ease-out group-hover:scale-105 lg:aspect-auto"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-900/30 via-transparent to-transparent" />
              <div className="pointer-events-none absolute inset-0 animate-pulse-slow bg-gradient-to-tr from-amber-500/10 via-transparent to-white/5" />
            </div>
          </div>

          {/* 4-Column Full-Width Operational Proof Strip (Placed cleanly below hero split) */}
          <div className="mt-10 grid grid-cols-2 gap-4 border-t border-slate-200 pt-8 lg:grid-cols-4 lg:gap-8">
            <div>
              <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {stats.totalSkus} SKUs
              </div>
              <div className="mt-1 text-xs text-slate-600">
                Consolidated parts mapped to {stats.totalFitments.toLocaleString()}+ AU vehicle fitments
              </div>
            </div>
            <div>
              <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                Free &gt; $199
              </div>
              <div className="mt-1 text-xs text-slate-600">
                Standard nationwide AU shipping ($14.95 flat under $199; ADG 7.8 road freight)
              </div>
            </div>
            <div>
              <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                5% Crypto Off
              </div>
              <div className="mt-1 text-xs text-slate-600">
                Pay via EFT / PayID / OSKO, BTC, USDT, Zip Money, Afterpay or WhatsApp
              </div>
            </div>
            <div>
              <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {TRUSTPILOT_SUMMARY.score.toFixed(1)} / 5.0
              </div>
              <div className="mt-1 text-xs text-slate-600">
                Verified Trustpilot rating across {TRUSTPILOT_SUMMARY.totalCount.toLocaleString()}+ Australian retail &amp; trade orders
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: All 12 Consolidated Part Categories */}
      <section className="bg-slate-50 py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold text-amber-800">12 Core Automotive Categories</p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Shop by system or replacement group
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 hover:text-amber-700"
            >
              <span>View complete catalog</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORIES.map((cat) => (
              <a
                key={cat.id}
                href={`/shop/${cat.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(`/shop/${cat.slug}`);
                }}
                className="group flex flex-col justify-between border border-slate-200 bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-amber-500 hover:shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-mono tabular-nums">{cat.targetSkuCount} SKUs</span>
                    {cat.adgRelevant && (
                      <span className="font-medium text-amber-800">ADG 7.8 Road Freight</span>
                    )}
                  </div>
                  <h3 className="mt-2 font-display text-base font-bold text-slate-900 group-hover:text-amber-700">
                    {cat.name}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                    {cat.description}
                  </p>
                </div>
                <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-slate-900 group-hover:text-amber-700">
                  <span>Browse category</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Section 3: Featured Consolidated Products (Dynamically Filtered by Active Garage Vehicle) */}
      <section className="bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold text-amber-800">
                {activeVehicle ? 'Confirmed Vehicle Matches' : 'High-Demand Australian Parts'}
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {activeVehicle
                  ? `Confirmed fit parts for ${activeVehicleLabel}`
                  : 'Featured service kits, brakes & 4x4 spares'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 hover:text-amber-700"
            >
              <span>Explore all matching SKUs</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredProducts.map((product) => (
              <ProductCard key={product.sku} product={product} />
            ))}
          </div>

          {/* Australian Dispatch & Compliance Credibility Band */}
          <div className="mt-14 grid grid-cols-1 gap-6 border-t border-slate-200 pt-10 md:grid-cols-3">
            <div className="flex items-start gap-3.5">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  ABN-Verified Australian Business
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Operated by {SITE_CONFIG.legalEntity} from {SITE_CONFIG.registeredAddress.formatted}. Full 10% GST tax invoices issued on every order.
                </p>
                <div className="mt-2 text-xs">
                  <AbnVerificationTrigger label="Click to view ABN & ASIC details" variant="light" />
                </div>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <Truck className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  National Express &amp; ADG 7.8 Road Freight
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Daily AusPost Express, StarTrack, and TNT linehaul across SA, QLD, NSW, VIC, WA, TAS, ACT &amp; NT including compliant Class 8/9 battery &amp; fluid transport.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <Check className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Zero Duplicate Listings · True Fitment Matrix
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Every physical SKU maps to exact Australian engine codes (1GD-FTV, P5AT, 4JJ3, LS3, FB25) with OEM cross-reference verification.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: 867+ Trustpilot Verified Reviews Slider */}
      <TrustpilotSlider />
    </div>
  );
}
