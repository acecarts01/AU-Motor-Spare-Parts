import { ALL_PRODUCTS, FITMENTS_BY_VEHICLE, UNIVERSAL_FITMENTS_BY_SKU } from '../data/catalog';
import { VEHICLES } from '../data/vehicles';
import type { Product, Vehicle } from '../types/catalog';

export interface VinDecodeResult {
  matchedBy: 'vin_wmi' | 'rego_sample' | 'chassis_keyword';
  confidenceLabel: string;
  candidates: Vehicle[];
  inferredYear?: number;
}

const VIN_YEAR_CODES: Record<string, number> = {
  F: 2015,
  G: 2016,
  H: 2017,
  J: 2018,
  K: 2019,
  L: 2020,
  M: 2021,
  N: 2022,
  P: 2023,
  R: 2024,
  S: 2025,
  T: 2026,
  E: 2014,
  D: 2013,
  C: 2012,
  B: 2011,
  A: 2010,
};

const WMI_PREFIX_RULES: Array<{
  prefixes: string[];
  make: string;
  modelHint?: string;
  label: string;
}> = [
  { prefixes: ['MR0', 'MRO'], make: 'Toyota', modelHint: 'HiLux', label: 'Toyota Thailand (HiLux ADM)' },
  { prefixes: ['JTE'], make: 'Toyota', modelHint: 'LandCruiser', label: 'Toyota Japan 4WD (Prado / LandCruiser)' },
  { prefixes: ['JTD', 'SB1'], make: 'Toyota', modelHint: 'Corolla', label: 'Toyota Passenger (Corolla / Camry)' },
  { prefixes: ['JTM'], make: 'Toyota', modelHint: 'RAV4', label: 'Toyota SUV (RAV4 ADM)' },
  { prefixes: ['MPB', 'MNA', 'MNB'], make: 'Ford', modelHint: 'Ranger', label: 'Ford Thailand (Ranger / Everest ADM)' },
  { prefixes: ['MM0'], make: 'Mazda', modelHint: 'BT-50', label: 'Mazda Commercial (BT-50)' },
  { prefixes: ['JM0', 'JMZ'], make: 'Mazda', label: 'Mazda Japan (CX-5 / Mazda 3)' },
  { prefixes: ['MPAT', 'MPA'], make: 'Isuzu', label: 'Isuzu Thailand (D-MAX / MU-X)' },
  { prefixes: ['6G1'], make: 'Holden', modelHint: 'Commodore', label: 'Holden Elizabeth SA (Commodore VE/VF)' },
  { prefixes: ['MMM'], make: 'Holden', modelHint: 'Colorado', label: 'Holden Thailand (Colorado RG/RC)' },
  { prefixes: ['MMB', 'MMT'], make: 'Mitsubishi', modelHint: 'Triton', label: 'Mitsubishi Thailand (Triton / Pajero Sport)' },
  { prefixes: ['JMF', 'JMY'], make: 'Mitsubishi', label: 'Mitsubishi Japan (Pajero / ASX / Outlander)' },
  { prefixes: ['KMH', 'TMA'], make: 'Hyundai', label: 'Hyundai Korea (i30 / Tucson)' },
  { prefixes: ['KNA', 'U5Y'], make: 'Kia', label: 'Kia Korea (Sportage / Cerato)' },
  { prefixes: ['JF1', 'JF2'], make: 'Subaru', label: 'Subaru Japan (Forester / Impreza / XV)' },
  { prefixes: ['MNT', 'VSK'], make: 'Nissan', modelHint: 'Navara', label: 'Nissan (Navara D40 / D23 NP300)' },
  { prefixes: ['JN1'], make: 'Nissan', label: 'Nissan Japan (X-Trail / Qashqai)' },
  { prefixes: ['WV1', 'WV2'], make: 'Volkswagen', modelHint: 'Amarok', label: 'Volkswagen Commercial (Amarok)' },
  { prefixes: ['WVW'], make: 'Volkswagen', modelHint: 'Golf', label: 'Volkswagen Passenger (Golf)' },
];

// Representative Australian demo plates so shoppers can immediately test Rego + State lookup
const SAMPLE_AU_PLATES: Record<string, { vehicleId: string; year: number; label: string }> = {
  'SA:S123HIL': { vehicleId: 'TOY-HIL-1GD', year: 2021, label: 'SA Plate S123HIL' },
  'QLD:482RNG': { vehicleId: 'FOR-RAN-32P', year: 2019, label: 'QLD Plate 482RNG' },
  'NSW:DMX90A': { vehicleId: 'ISU-DMX-4JJ3', year: 2022, label: 'NSW Plate DMX90A' },
  'VIC:1VF620': { vehicleId: 'HOL-COM-62V', year: 2016, label: 'VIC Plate 1VF620' },
  'WA:1CX520': { vehicleId: 'MAZ-CX5-25P', year: 2020, label: 'WA Plate 1CX520' },
};

export function decodeAustralianVinOrRego(
  inputRaw: string,
  auState: string
): VinDecodeResult | null {
  const cleaned = inputRaw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (cleaned.length < 3) return null;

  // 1. Check sample Australian rego registry first
  const plateKey = `${auState.toUpperCase()}:${cleaned}`;
  const samplePlate = SAMPLE_AU_PLATES[plateKey];
  if (samplePlate) {
    const veh = VEHICLES.find((v) => v.vehicle_id === samplePlate.vehicleId);
    if (veh) {
      return {
        matchedBy: 'rego_sample',
        confidenceLabel: `Matched ${samplePlate.label}`,
        candidates: [veh],
        inferredYear: samplePlate.year,
      };
    }
  }

  // 2. Check 17-char or prefix WMI VIN match
  for (const rule of WMI_PREFIX_RULES) {
    if (rule.prefixes.some((p) => cleaned.startsWith(p))) {
      let candidates = VEHICLES.filter((v) => v.make === rule.make);
      if (rule.modelHint) {
        const narrowed = candidates.filter((v) =>
          v.model.toLowerCase().includes(rule.modelHint!.toLowerCase())
        );
        if (narrowed.length > 0) candidates = narrowed;
      }
      const yearChar = cleaned.length >= 10 ? cleaned[9] : '';
      const inferredYear = VIN_YEAR_CODES[yearChar];
      if (inferredYear) {
        const yearFiltered = candidates.filter(
          (v) => inferredYear >= v.year_from && inferredYear <= v.year_to
        );
        if (yearFiltered.length > 0) candidates = yearFiltered;
      }
      return {
        matchedBy: 'vin_wmi',
        confidenceLabel: `Decoded VIN WMI · ${rule.label}${inferredYear ? ` (${inferredYear})` : ''}`,
        candidates,
        inferredYear,
      };
    }
  }

  // 3. Check direct chassis series / engine code entry (e.g., GUN126R, 1GD-FTV, P5AT, VF, 4JJ3, FB25)
  const chassisMatches = VEHICLES.filter(
    (v) =>
      v.series.toUpperCase().replace(/[^A-Z0-9]/g, '').includes(cleaned) ||
      v.engine_code.toUpperCase().replace(/[^A-Z0-9]/g, '').includes(cleaned) ||
      v.model.toUpperCase().replace(/[^A-Z0-9]/g, '').includes(cleaned)
  );
  if (chassisMatches.length > 0) {
    return {
      matchedBy: 'chassis_keyword',
      confidenceLabel: `Matched Australian chassis / engine code "${cleaned}"`,
      candidates: chassisMatches,
    };
  }

  return null;
}

export interface ServiceIntervalDefinition {
  km: number;
  label: string;
  summary: string;
  subcategories: string[];
}

export const SERVICE_INTERVALS: ServiceIntervalDefinition[] = [
  {
    km: 10000,
    label: '10,000 km Minor Service',
    summary: 'Oil filter + DPF/Synthetic engine oil + wiper inspection',
    subcategories: ['Oil Filters', 'DPF-Safe Diesel Engine Oils', 'Full Synthetic Petrol Oils'],
  },
  {
    km: 20000,
    label: '20,000 km Standard Logbook',
    summary: 'Oil, air & cabin pollen filters + synthetic engine oil',
    subcategories: [
      'Oil Filters',
      'Air Filters',
      'Cabin & Pollen Filters',
      'DPF-Safe Diesel Engine Oils',
      'Full Synthetic Petrol Oils',
    ],
  },
  {
    km: 40000,
    label: '40,000 km Major Diesel / Fleet',
    summary: 'Complete 4-filter kit (incl. fuel) + engine oil + brake fluid & wipers',
    subcategories: [
      'Complete Service Kits',
      'DPF-Safe Diesel Engine Oils',
      'Full Synthetic Petrol Oils',
      'Wiper Blades',
      'Brake Fluid & Cleaners',
    ],
  },
  {
    km: 60000,
    label: '60,000 km Full Tune & Brakes',
    summary: 'Complete filter kit + spark/glow plugs + front brake pads + engine oil',
    subcategories: [
      'Complete Service Kits',
      'Spark & Glow Plugs',
      'Brake Pads',
      'DPF-Safe Diesel Engine Oils',
      'Full Synthetic Petrol Oils',
    ],
  },
  {
    km: 100000,
    label: '100,000 km Cooling & Drivetrain',
    summary: 'Complete filter kit + OAT coolant + ATF/gear oil + pad & rotor combo',
    subcategories: [
      'Complete Service Kits',
      'Coolants & Antifreeze',
      'ATF & Gear Oils',
      'Pad & Rotor Combo Kits',
    ],
  },
  {
    km: 150000,
    label: '150,000 km Major Timing Overhaul',
    summary: 'Timing belt/chain kit + water pump & thermostat + OAT coolant + complete filters',
    subcategories: [
      'Timing Belt & Chain Kits',
      'Water Pumps & Thermostats',
      'Coolants & Antifreeze',
      'Complete Service Kits',
    ],
  },
];

/**
 * Builds a recommended logbook service kit matched strictly to the active vehicle_id
 */
export function buildServiceKitForVehicle(
  vehicleId: string,
  intervalKm: number
): Product[] {
  const interval =
    SERVICE_INTERVALS.find((s) => s.km === intervalKm) ?? SERVICE_INTERVALS[1];
  const fitMap = FITMENTS_BY_VEHICLE.get(vehicleId);
  if (!fitMap) return [];

  const compatibleProducts = ALL_PRODUCTS.filter(
    (p) => fitMap.has(p.sku) || UNIVERSAL_FITMENTS_BY_SKU.has(p.sku)
  );
  const picked: Product[] = [];
  const usedSubs = new Set<string>();

  for (const sub of interval.subcategories) {
    if (usedSubs.has(sub)) continue;
    const match = compatibleProducts.find((p) => p.subcategory_id === sub);
    if (match) {
      picked.push(match);
      usedSubs.add(sub);
    }
  }

  return picked;
}

/**
 * Fast OEM & SKU cross-reference search across all 520 consolidated physical SKUs
 */
export function searchByOemOrSku(rawQuery: string, limitCount = 12): Product[] {
  const q = rawQuery.trim().toLowerCase();
  if (q.length < 2) return [];
  const exact: Product[] = [];
  const partial: Product[] = [];

  for (const p of ALL_PRODUCTS) {
    const skuL = p.sku.toLowerCase();
    const oemL = p.oem_number.toLowerCase();
    const brandL = p.brand.toLowerCase();
    const nameL = p.part_name.toLowerCase();

    if (skuL === q || oemL === q) {
      exact.push(p);
    } else if (
      skuL.includes(q) ||
      oemL.includes(q) ||
      brandL.includes(q) ||
      nameL.includes(q)
    ) {
      partial.push(p);
    }
  }

  return [...exact, ...partial].slice(0, limitCount);
}
