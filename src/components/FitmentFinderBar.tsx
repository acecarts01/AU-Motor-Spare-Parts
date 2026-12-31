import {
  Car,
  Check,
  ChevronDown,
  ChevronUp,
  Hash,
  RotateCcw,
  Search,
  ShoppingBag,
  Trash2,
  Wrench,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import {
  getAvailableYears,
  getEnginesForSelection,
  getMakesForYear,
  getMatchingPartCountForVehicle,
  getModelsForYearMake,
} from '../data/catalog';
import { VEHICLE_BY_ID, VEHICLES } from '../data/vehicles';
import {
  buildServiceKitForVehicle,
  decodeAustralianVinOrRego,
  searchByOemOrSku,
  SERVICE_INTERVALS,
  type VinDecodeResult,
} from '../lib/fitmentTools';
import { InstantSearchBar } from './InstantSearchBar';

type FinderMode = 'ymm' | 'rego_vin' | 'service_kit' | 'oem_search';

const AU_STATES = ['SA', 'QLD', 'NSW', 'VIC', 'WA', 'TAS', 'ACT', 'NT'] as const;

const SAMPLE_PLATES = [
  { state: 'SA', plate: 'S123HIL', label: 'SA · S123HIL (HiLux)' },
  { state: 'QLD', plate: '482RNG', label: 'QLD · 482RNG (Ranger)' },
  { state: 'NSW', plate: 'DMX90A', label: 'NSW · DMX90A (D-MAX)' },
  { state: 'VIC', plate: '1VF620', label: 'VIC · 1VF620 (VF V8)' },
];

export function FitmentFinderBar() {
  const {
    activeVehicle,
    activeYear,
    activeVehicleLabel,
    garage,
    selectVehicle,
    clearActiveVehicle,
    removeFromGarage,
    addMultipleToCart,
    navigate,
    pathname,
  } = useStore();

  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [garageOpen, setGarageOpen] = useState(false);
  const [mode, setMode] = useState<FinderMode>('ymm');

  // Mode 1: 4-Step YMM + Engine
  const [year, setYear] = useState<number | ''>(activeYear ?? '');
  const [make, setMake] = useState<string>(activeVehicle?.make ?? '');
  const [model, setModel] = useState<string>(activeVehicle?.model ?? '');
  const [engineVehicleId, setEngineVehicleId] = useState<string>(activeVehicle?.vehicle_id ?? '');

  // Mode 2: Australian Rego + State & 17-Digit VIN Decoder
  const [auState, setAuState] = useState<string>('SA');
  const [vinRegoInput, setVinRegoInput] = useState('');
  const [vinResult, setVinResult] = useState<VinDecodeResult | null>(null);
  const [vinSearched, setVinSearched] = useState(false);

  // Mode 3: Kilometre Logbook Service Kit Builder
  const [kitVehicleId, setKitVehicleId] = useState<string>(
    activeVehicle?.vehicle_id ?? VEHICLES[0].vehicle_id
  );
  const [kitIntervalKm, setKitIntervalKm] = useState<number>(20000);
  const [excludedSkus, setExcludedSkus] = useState<Set<string>>(new Set());

  // Mode 4: OEM Part Number Cross-Reference Search
  const [oemQuery, setOemQuery] = useState('');

  useEffect(() => {
    if (activeVehicle) {
      setKitVehicleId(activeVehicle.vehicle_id);
      setYear(activeYear ?? activeVehicle.year_to);
      setMake(activeVehicle.make);
      setModel(activeVehicle.model);
      setEngineVehicleId(activeVehicle.vehicle_id);
    }
  }, [activeVehicle, activeYear]);

  const years = useMemo(() => getAvailableYears(), []);
  const makes = useMemo(() => getMakesForYear(year ? Number(year) : null), [year]);
  const models = useMemo(
    () => (make ? getModelsForYearMake(year ? Number(year) : null, make) : []),
    [year, make]
  );
  const engines = useMemo(
    () => (make && model ? getEnginesForSelection(year ? Number(year) : null, make, model) : []),
    [year, make, model]
  );

  const kitParts = useMemo(
    () => buildServiceKitForVehicle(kitVehicleId, kitIntervalKm),
    [kitVehicleId, kitIntervalKm]
  );

  const selectedKitParts = useMemo(
    () => kitParts.filter((p) => !excludedSkus.has(p.sku)),
    [kitParts, excludedSkus]
  );

  const selectedKitTotal = useMemo(
    () => selectedKitParts.reduce((sum, p) => sum + p.price_aud, 0),
    [selectedKitParts]
  );

  const oemMatches = useMemo(() => searchByOemOrSku(oemQuery, 8), [oemQuery]);

  const handleYearChange = (val: string) => {
    const parsed = val ? Number(val) : '';
    setYear(parsed);
    setMake('');
    setModel('');
    setEngineVehicleId('');
  };

  const handleMakeChange = (val: string) => {
    setMake(val);
    setModel('');
    setEngineVehicleId('');
  };

  const handleModelChange = (val: string) => {
    setModel(val);
    if (!val || !make) {
      setEngineVehicleId('');
      return;
    }
    const matchingEngines = getEnginesForSelection(year ? Number(year) : null, make, val);
    setEngineVehicleId(matchingEngines.length === 1 ? matchingEngines[0].vehicle_id : '');
  };

  const handleApplyYmm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!engineVehicleId) return;
    const veh = VEHICLE_BY_ID.get(engineVehicleId);
    if (!veh) return;
    const chosenYear = year ? Number(year) : veh.year_to;
    selectVehicle(veh.vehicle_id, chosenYear, true);
    setMobileExpanded(false);
    if (pathname === '/') {
      navigate('/shop');
    }
  };

  const handleDecodeVinRego = (e: React.FormEvent) => {
    e.preventDefault();
    const res = decodeAustralianVinOrRego(vinRegoInput, auState);
    setVinResult(res);
    setVinSearched(true);
    if (res && res.candidates.length === 1) {
      const v = res.candidates[0];
      selectVehicle(v.vehicle_id, res.inferredYear ?? v.year_to, true);
    }
  };

  const handleTrySamplePlate = (st: string, plate: string) => {
    setAuState(st);
    setVinRegoInput(plate);
    const res = decodeAustralianVinOrRego(plate, st);
    setVinResult(res);
    setVinSearched(true);
  };

  const handleLockDecodedCandidate = (vehicleId: string, inferredYear?: number) => {
    const v = VEHICLE_BY_ID.get(vehicleId);
    if (!v) return;
    selectVehicle(v.vehicle_id, inferredYear ?? v.year_to, true);
    setMobileExpanded(false);
    setMode('ymm');
    if (pathname === '/' || pathname === '/admin') {
      navigate('/shop');
    }
  };

  const toggleKitPart = (sku: string) => {
    setExcludedSkus((prev) => {
      const next = new Set(prev);
      if (next.has(sku)) next.delete(sku);
      else next.add(sku);
      return next;
    });
  };

  const handleAddServiceKit = () => {
    if (selectedKitParts.length === 0) return;
    const kitVeh = VEHICLE_BY_ID.get(kitVehicleId);
    if (kitVeh && activeVehicle?.vehicle_id !== kitVeh.vehicle_id) {
      selectVehicle(kitVeh.vehicle_id, kitVeh.year_to, true);
    }
    addMultipleToCart(selectedKitParts.map((p) => p.sku));
    setMobileExpanded(false);
  };

  const handleReset = () => {
    setYear('');
    setMake('');
    setModel('');
    setEngineVehicleId('');
    clearActiveVehicle();
  };

  return (
    <section
      aria-label="Vehicle Fitment Finder, Rego/VIN Lookup, Service Kit Builder, and OEM Search"
      className="aasd-fitment-bar sticky top-14 z-30 border-b border-slate-200 bg-slate-900 text-white"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Compact 44px Mobile Trigger Row (Keeps total mobile sticky footprint strictly within 15% cap) */}
        <div className="flex h-11 items-center justify-between gap-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileExpanded((v) => !v)}
            className="flex min-w-0 flex-1 items-center gap-2 text-left text-xs font-medium text-slate-100"
          >
            <Car className="h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />
            <span className="truncate">
              {activeVehicleLabel
                ? `Fitment: ${activeVehicleLabel}`
                : 'Fitment · Rego/VIN · Service Kits · OEM'}
            </span>
          </button>
          <div className="flex shrink-0 items-center gap-2">
            {activeVehicle && (
              <button
                type="button"
                onClick={handleReset}
                className="text-xs font-medium text-slate-300 underline hover:text-white"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileExpanded((v) => !v)}
              className="inline-flex items-center gap-1 rounded bg-sky-500 px-2.5 py-1 text-xs font-semibold text-white"
            >
              <span>{mobileExpanded ? 'Hide' : activeVehicle ? 'Tools' : 'Select'}</span>
              {mobileExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        {/* Expanded Panel (Always visible on desktop lg+, toggleable on mobile) */}
        <div className={`${mobileExpanded ? 'block pb-4 pt-2' : 'hidden'} lg:block lg:py-2`}>
          {/* Segmented Mode Switcher Row + My Garage */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
            <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Fitment search modes">
              {(
                [
                  { id: 'ymm', label: 'Year · Make · Model', icon: Car },
                  { id: 'rego_vin', label: 'AU Rego / VIN', icon: Search },
                  { id: 'service_kit', label: 'Logbook Service Kit', icon: Wrench },
                  { id: 'oem_search', label: 'OEM Cross-Ref', icon: Hash },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setMode(tab.id)}
                    className={`inline-flex h-8 items-center gap-1.5 rounded px-2.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-sky-500 text-white'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-1 items-center justify-end gap-2">
              <div className="hidden w-72 lg:block xl:w-80">
                <InstantSearchBar
                  compact
                  placeholder="Instant SKU, OEM #, or Part search..."
                />
              </div>

              {activeVehicle && (
                <div className="hidden items-center gap-2 text-xs text-slate-300 2xl:flex">
                  <Check className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                  <span className="max-w-xs truncate font-semibold text-white">{activeVehicleLabel}</span>
                  <span className="font-mono text-[11px] text-sky-300">{activeVehicle.engine_code}</span>
                </div>
              )}

              {/* My Garage Saved Vehicles Popover */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setGarageOpen((v) => !v)}
                  className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded border border-slate-700 bg-slate-800 px-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-sky-500 hover:text-white"
                  aria-expanded={garageOpen}
                >
                  <span>My Garage ({garage.length})</span>
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                {garageOpen && (
                  <div className="absolute right-0 top-10 z-50 w-80 rounded-lg border border-slate-200 bg-white p-4 text-slate-900 shadow-xl">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                      <span className="text-xs font-semibold text-slate-900">Saved Vehicles (My Garage)</span>
                      <button
                        type="button"
                        onClick={() => setGarageOpen(false)}
                        className="text-xs text-slate-500 hover:text-slate-900"
                      >
                        Close
                      </button>
                    </div>
                    {garage.length === 0 ? (
                      <p className="py-4 text-xs leading-relaxed text-slate-500">
                        No saved vehicles yet. Select your vehicle via Year/Make/Model or AU Rego/VIN to save it for Confirmed Fit matching.
                      </p>
                    ) : (
                      <ul className="mt-2 divide-y divide-slate-100">
                        {garage.map((saved) => {
                          const veh = VEHICLE_BY_ID.get(saved.vehicle_id);
                          if (!veh) return null;
                          const isCurrent = activeVehicle?.vehicle_id === saved.vehicle_id;
                          return (
                            <li key={saved.vehicle_id} className="flex items-center justify-between gap-2 py-2.5">
                              <button
                                type="button"
                                onClick={() => {
                                  selectVehicle(veh.vehicle_id, saved.selected_year, false);
                                  setGarageOpen(false);
                                }}
                                className="min-w-0 flex-1 text-left"
                              >
                                <div className="truncate text-xs font-semibold text-slate-900">
                                  {saved.selected_year} {veh.make} {veh.model}
                                </div>
                                <div className="truncate font-mono text-[11px] text-slate-500">
                                  {veh.series} · {veh.engine_size} {veh.engine_code}
                                </div>
                                {isCurrent && (
                                  <span className="mt-0.5 block text-[11px] font-semibold text-sky-600">
                                    Active Filter
                                  </span>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => removeFromGarage(saved.vehicle_id)}
                                className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                                aria-label={`Remove ${veh.make} ${veh.model} from My Garage`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                    <div className="mt-2 border-t border-slate-100 pt-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setGarageOpen(false);
                          navigate('/account');
                        }}
                        className="flex w-full items-center justify-center rounded bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-600"
                      >
                        Cloud Sync Garage &amp; My Orders →
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* MODE 1: 4-Step YMM + Engine Selector */}
          {mode === 'ymm' && (
            <form
              onSubmit={handleApplyYmm}
              className="mt-2.5 grid grid-cols-1 gap-2 lg:flex lg:items-center lg:gap-2"
            >
              <select
                aria-label="Step 1: Select Vehicle Year"
                value={year}
                onChange={(e) => handleYearChange(e.target.value)}
                className="h-9 rounded-md border border-slate-700 bg-slate-800 px-3 text-xs font-medium text-white focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500 lg:w-28"
              >
                <option value="">1. Year</option>
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>

              <select
                aria-label="Step 2: Select Vehicle Make"
                value={make}
                onChange={(e) => handleMakeChange(e.target.value)}
                className="h-9 rounded-md border border-slate-700 bg-slate-800 px-3 text-xs font-medium text-white focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500 lg:w-40"
              >
                <option value="">2. Make</option>
                {makes.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>

              <select
                aria-label="Step 3: Select Vehicle Model"
                value={model}
                disabled={!make}
                onChange={(e) => handleModelChange(e.target.value)}
                className="h-9 rounded-md border border-slate-700 bg-slate-800 px-3 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-50 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500 lg:w-44"
              >
                <option value="">3. Model</option>
                {models.map((mod) => (
                  <option key={mod} value={mod}>
                    {mod}
                  </option>
                ))}
              </select>

              <select
                aria-label="Step 4: Select Engine Code or Variant"
                value={engineVehicleId}
                disabled={!model}
                onChange={(e) => setEngineVehicleId(e.target.value)}
                className="h-9 min-w-0 flex-1 rounded-md border border-slate-700 bg-slate-800 px-3 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-50 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
              >
                <option value="">4. Engine / Series Variant</option>
                {engines.map((v) => {
                  const matchCount = getMatchingPartCountForVehicle(v.vehicle_id);
                  return (
                    <option key={v.vehicle_id} value={v.vehicle_id}>
                      {v.series} — {v.engine_size} {v.engine_code} ({v.fuel_type}) · {matchCount} parts
                    </option>
                  );
                })}
              </select>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="submit"
                  disabled={!engineVehicleId}
                  className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-sky-500 px-4 text-xs font-semibold text-white transition-colors hover:bg-sky-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400 lg:flex-none"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Find Parts</span>
                </button>
                {activeVehicle && (
                  <button
                    type="button"
                    onClick={handleReset}
                    title="Clear active vehicle filter"
                    className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-md border border-slate-700 bg-slate-800 px-3 text-xs font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Clear</span>
                  </button>
                )}
              </div>
            </form>
          )}

          {/* MODE 2: Australian Rego + State & 17-Digit VIN Decoder */}
          {mode === 'rego_vin' && (
            <div className="mt-2.5 space-y-2.5">
              <form
                onSubmit={handleDecodeVinRego}
                className="grid grid-cols-1 gap-2 sm:grid-cols-12"
              >
                <select
                  aria-label="Australian Registration State"
                  value={auState}
                  onChange={(e) => setAuState(e.target.value)}
                  className="h-9 rounded-md border border-slate-700 bg-slate-800 px-3 font-mono text-xs font-semibold text-white sm:col-span-2"
                >
                  {AU_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={vinRegoInput}
                  onChange={(e) => {
                    setVinRegoInput(e.target.value);
                    setVinSearched(false);
                  }}
                  placeholder="Enter AU Rego (e.g., S123HIL), 17-digit VIN (e.g., MR0KA3CD...), or Engine Code (1GD-FTV)"
                  className="h-9 rounded-md border border-slate-700 bg-slate-800 px-3 font-mono text-xs uppercase text-white placeholder:normal-case placeholder:text-slate-400 focus:border-sky-500 focus:outline-none sm:col-span-8"
                />
                <button
                  type="submit"
                  className="h-9 rounded-md bg-sky-500 px-4 text-xs font-semibold text-white hover:bg-sky-400 sm:col-span-2"
                >
                  Decode Fitment
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
                <span>Try AU sample plates:</span>
                {SAMPLE_PLATES.map((sp) => (
                  <button
                    key={sp.plate}
                    type="button"
                    onClick={() => handleTrySamplePlate(sp.state, sp.plate)}
                    className="font-mono text-sky-300 underline hover:text-white"
                  >
                    {sp.label}
                  </button>
                ))}
              </div>

              {vinSearched && !vinResult && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs text-slate-300">
                  <span>
                    No instant local match for <strong className="font-mono text-white">{vinRegoInput.toUpperCase()}</strong>. Send your VIN or plate to our Burton SA counter for manual OEM verification.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileExpanded(false);
                      navigate('/contact');
                    }}
                    className="font-semibold text-sky-400 underline hover:text-sky-300"
                  >
                    Verify with Burton SA Desk
                  </button>
                </div>
              )}

              {vinResult && (
                <div className="rounded-md border border-slate-700 bg-slate-800/90 p-3">
                  <div className="text-xs font-semibold text-sky-300">{vinResult.confidenceLabel}</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {vinResult.candidates.slice(0, 6).map((cand) => (
                      <button
                        key={cand.vehicle_id}
                        type="button"
                        onClick={() => handleLockDecodedCandidate(cand.vehicle_id, vinResult.inferredYear)}
                        className="rounded border border-slate-600 bg-slate-900 px-3 py-1.5 text-left text-xs transition-colors hover:border-sky-400 hover:bg-slate-800"
                      >
                        <div className="font-semibold text-white">
                          {vinResult.inferredYear ?? `${cand.year_from}-${cand.year_to}`} {cand.make} {cand.model}
                        </div>
                        <div className="font-mono text-[11px] text-slate-400">
                          {cand.series} · {cand.engine_size} {cand.engine_code}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* MODE 3: Kilometre Logbook Service Kit Builder */}
          {mode === 'service_kit' && (
            <div className="mt-2.5 space-y-3 rounded-md border border-slate-700 bg-slate-800/80 p-3.5">
              <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <label className="mb-1 block text-[11px] font-medium text-slate-300">
                    Vehicle for Logbook Service
                  </label>
                  <select
                    value={kitVehicleId}
                    onChange={(e) => {
                      setKitVehicleId(e.target.value);
                      setExcludedSkus(new Set());
                    }}
                    className="h-9 w-full rounded border border-slate-600 bg-slate-900 px-2.5 text-xs text-white"
                  >
                    {VEHICLES.map((v) => (
                      <option key={v.vehicle_id} value={v.vehicle_id}>
                        {v.year_from}-{v.year_to} {v.make} {v.model} ({v.series} · {v.engine_code})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="lg:col-span-7">
                  <label className="mb-1 block text-[11px] font-medium text-slate-300">
                    Kilometre Service Interval
                  </label>
                  <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                    {SERVICE_INTERVALS.map((intv) => {
                      const active = kitIntervalKm === intv.km;
                      return (
                        <button
                          key={intv.km}
                          type="button"
                          onClick={() => {
                            setKitIntervalKm(intv.km);
                            setExcludedSkus(new Set());
                          }}
                          className={`h-9 rounded border font-mono text-xs font-semibold tabular-nums transition-colors ${
                            active
                              ? 'border-sky-400 bg-sky-500 text-white'
                              : 'border-slate-600 bg-slate-900 text-slate-300 hover:border-slate-400'
                          }`}
                        >
                          {intv.km / 1000}k km
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {kitParts.length > 0 ? (
                <div className="flex flex-col justify-between gap-3 border-t border-slate-700 pt-3 lg:flex-row lg:items-center">
                  <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {kitParts.map((part) => {
                      const checked = !excludedSkus.has(part.sku);
                      return (
                        <label
                          key={part.sku}
                          className={`flex cursor-pointer items-start gap-2 rounded border p-2 text-xs ${
                            checked
                              ? 'border-sky-500/60 bg-slate-900 text-white'
                              : 'border-slate-700 bg-slate-900/40 text-slate-400'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleKitPart(part.sku)}
                            className="mt-0.5 h-3.5 w-3.5 accent-sky-500"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-semibold">{part.part_name}</div>
                            <div className="flex items-center justify-between font-mono text-[11px] text-slate-400">
                              <span>{part.sku}</span>
                              <span className="font-semibold text-sky-300 tabular-nums">
                                ${part.price_aud.toFixed(2)}
                              </span>
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-3 lg:flex-col lg:items-end">
                    <div className="text-right">
                      <div className="text-[11px] text-slate-400">
                        {selectedKitParts.length} confirmed parts
                      </div>
                      <div className="font-mono text-base font-bold text-white tabular-nums">
                        ${selectedKitTotal.toFixed(2)} AUD
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={selectedKitParts.length === 0}
                      onClick={handleAddServiceKit}
                      className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-md bg-sky-500 px-4 text-xs font-semibold text-white hover:bg-sky-400 disabled:opacity-50"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Add Kit to Cart</span>
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  No direct interval kit match found for this variant. Browse compatible parts in the main shop.
                </p>
              )}
            </div>
          )}

          {/* MODE 4: OEM Part Number Cross-Reference Search */}
          {mode === 'oem_search' && (
            <div className="relative mt-2.5">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={oemQuery}
                  onChange={(e) => setOemQuery(e.target.value)}
                  placeholder="Cross-reference OEM part # (e.g., 90915-YZZD2, DB1841, Z79A), brand, or SKU across all 520 parts..."
                  className="h-9 w-full rounded-md border border-slate-700 bg-slate-800 pl-9 pr-3 font-mono text-xs text-white placeholder:font-sans placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
                />
              </div>

              {oemQuery.trim().length >= 2 && (
                <div className="mt-2 max-h-72 overflow-y-auto rounded-md border border-slate-700 bg-slate-950 divide-y divide-slate-800">
                  {oemMatches.length === 0 ? (
                    <div className="px-3 py-3 text-xs text-slate-400">
                      No direct SKU or OEM match for &ldquo;{oemQuery}&rdquo;.{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setMobileExpanded(false);
                          navigate('/contact');
                        }}
                        className="font-semibold text-sky-400 underline"
                      >
                        Request Burton SA OEM cross-reference
                      </button>
                    </div>
                  ) : (
                    oemMatches.map((p) => (
                      <button
                        key={p.sku}
                        type="button"
                        onClick={() => {
                          setOemQuery('');
                          setMobileExpanded(false);
                          navigate(`/parts/${p.category_slug}/${p.slug}`);
                        }}
                        className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-slate-900"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-white">{p.part_name}</div>
                          <div className="font-mono text-[11px] text-slate-400">
                            {p.brand} · SKU {p.sku} · OEM {p.oem_number}
                          </div>
                        </div>
                        <span className="shrink-0 font-mono text-xs font-bold text-sky-300 tabular-nums">
                          ${p.price_aud.toFixed(2)} AUD
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
