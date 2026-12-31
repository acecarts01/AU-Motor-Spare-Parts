import { ALL_PRODUCTS, FITMENTS_BY_VEHICLE, UNIVERSAL_FITMENTS_BY_SKU } from '../data/catalog';
import { VEHICLES } from '../data/vehicles';
import type { Product, Vehicle } from '../types/catalog';

export type AuStateCode = 'NSW' | 'VIC' | 'QLD' | 'SA' | 'WA' | 'TAS' | 'ACT' | 'NT';

export interface AuStateFormatSpec {
  code: AuStateCode;
  name: string;
  exampleFormat: string;
  pattern: RegExp;
}

export const AU_STATE_SPECS: Record<AuStateCode, AuStateFormatSpec> = {
  NSW: { code: 'NSW', name: 'New South Wales', exampleFormat: 'AB12CD / DMX90A', pattern: /^[A-Z0-9]{2,7}$/ },
  VIC: { code: 'VIC', name: 'Victoria', exampleFormat: '1AB2CD / 1VF620', pattern: /^[A-Z0-9]{2,7}$/ },
  QLD: { code: 'QLD', name: 'Queensland', exampleFormat: '123ABC / 482RNG', pattern: /^[A-Z0-9]{2,7}$/ },
  SA: { code: 'SA', name: 'South Australia', exampleFormat: 'S123ABC / S123HIL', pattern: /^[A-Z0-9]{2,7}$/ },
  WA: { code: 'WA', name: 'Western Australia', exampleFormat: '1ABC123 / 1CX520', pattern: /^[A-Z0-9]{2,9}$/ },
  TAS: { code: 'TAS', name: 'Tasmania', exampleFormat: 'A12BC / K84FOR', pattern: /^[A-Z0-9]{2,7}$/ },
  ACT: { code: 'ACT', name: 'Australian Capital Territory', exampleFormat: 'YAB12C / YRV25H', pattern: /^[A-Z0-9]{2,7}$/ },
  NT: { code: 'NT', name: 'Northern Territory', exampleFormat: 'CA12BC / CD90TR', pattern: /^[A-Z0-9]{2,7}$/ },
};

export interface VinBreakdown {
  normalizedVin: string;
  wmi: string;
  vds: string;
  vis: string;
  originCountry: string;
  manufacturerLabel: string;
  modelYear?: number;
  plantCode?: string;
  serialNumber?: string;
  checkDigitStatus: 'valid' | 'adm_non_standard' | 'not_17_chars';
  decodedEngineHint?: string;
}

export interface RegoBreakdown {
  plate: string;
  state: AuStateCode;
  stateName: string;
  matchedStateNote?: string;
  vinReference?: string;
}

export interface VinDecodeResult {
  matchedBy: 'vin_exact' | 'vin_wmi' | 'rego_exact' | 'chassis_keyword';
  confidenceLabel: string;
  candidates: Vehicle[];
  inferredYear?: number;
  autoSelected: boolean;
  validationWarning?: string;
  vinBreakdown?: VinBreakdown;
  regoBreakdown?: RegoBreakdown;
}

// ISO 3779 Model Year Codes (2005–2026)
const VIN_YEAR_CODES: Record<string, number> = {
  '5': 2005,
  '6': 2006,
  '7': 2007,
  '8': 2008,
  '9': 2009,
  A: 2010,
  B: 2011,
  C: 2012,
  D: 2013,
  E: 2014,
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
};

const VIN_TRANSLITERATION: Record<string, number> = {
  A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8,
  J: 1, K: 2, L: 3, M: 4, N: 5, P: 7, R: 9,
  S: 2, T: 3, U: 4, V: 5, W: 6, X: 7, Y: 8, Z: 9,
  '0': 0, '1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9,
};

const VIN_WEIGHTS = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];

export function verifyIso3779CheckDigit(vin17: string): boolean {
  if (vin17.length !== 17) return false;
  let sum = 0;
  for (let i = 0; i < 17; i++) {
    const val = VIN_TRANSLITERATION[vin17[i]];
    if (val === undefined) return false;
    sum += val * VIN_WEIGHTS[i];
  }
  const rem = sum % 11;
  const expected = rem === 10 ? 'X' : String(rem);
  return vin17[8] === expected;
}

export function validateVinCharacters(cleaned: string): string | null {
  if (cleaned.length === 17 && /[IOQ]/.test(cleaned)) {
    return 'ISO 3779 VINs never contain the letters I, O, or Q (check 1 vs I and 0 vs O on your build plate).';
  }
  return null;
}

interface WmiPrefixRule {
  prefixes: string[];
  make: string;
  modelHint?: string;
  originCountry: string;
  label: string;
}

const WMI_PREFIX_RULES: WmiPrefixRule[] = [
  { prefixes: ['MR0', 'MRO'], make: 'Toyota', modelHint: 'HiLux', originCountry: 'Thailand (ADM)', label: 'Toyota Motor Thailand (HiLux ADM)' },
  { prefixes: ['JTD', 'JTN', 'SB1'], make: 'Toyota', modelHint: 'Corolla', originCountry: 'Japan / UK (ADM)', label: 'Toyota Passenger (Corolla ADM)' },
  { prefixes: ['JTM'], make: 'Toyota', modelHint: 'RAV4', originCountry: 'Japan (ADM)', label: 'Toyota Takaoka Plant (RAV4 ADM)' },
  { prefixes: ['MPB', 'MNA', 'MNB', 'AF2'], make: 'Ford', modelHint: 'Ranger', originCountry: 'Thailand / South Africa (ADM)', label: 'Ford AutoAlliance Thailand (Ranger ADM)' },
  { prefixes: ['6G1'], make: 'Holden', modelHint: 'Commodore', originCountry: 'Australia (Elizabeth, SA)', label: 'GM Holden Australia (Commodore VE/VF)' },
  { prefixes: ['JM0', 'JMZ'], make: 'Mazda', modelHint: 'CX-5', originCountry: 'Japan (Hiroshima)', label: 'Mazda Motor Corp Japan (CX-5 ADM)' },
  { prefixes: ['MPA'], make: 'Isuzu', modelHint: 'D-MAX', originCountry: 'Thailand (ADM)', label: 'Isuzu Motors Thailand (D-MAX / MU-X ADM)' },
  { prefixes: ['MMB', 'MMT'], make: 'Mitsubishi', modelHint: 'Triton', originCountry: 'Thailand (Laem Chabang)', label: 'Mitsubishi Motors Thailand (Triton ADM)' },
  { prefixes: ['JMF', 'JMY'], make: 'Mitsubishi', modelHint: 'Outlander', originCountry: 'Japan (Okazaki)', label: 'Mitsubishi Motors Japan (Outlander ADM)' },
  { prefixes: ['KMH', 'TMA'], make: 'Hyundai', originCountry: 'South Korea / Czechia', label: 'Hyundai Motor Company (i30 / Tucson / Kona ADM)' },
  { prefixes: ['JF1', 'JF2'], make: 'Subaru', modelHint: 'Forester', originCountry: 'Japan (Gunma)', label: 'Subaru Corporation Japan (Forester ADM)' },
  { prefixes: ['MNT', 'VSK'], make: 'Nissan', modelHint: 'Navara', originCountry: 'Thailand (Samut Prakan)', label: 'Nissan Motor Thailand (Navara D23 NP300)' },
  { prefixes: ['JN1'], make: 'Nissan', modelHint: 'X-Trail', originCountry: 'Japan (Kyushu)', label: 'Nissan Motor Japan (X-Trail T32 / T33)' },
];

interface VdsEngineRule {
  make: string;
  vdsPattern: RegExp;
  vehicleId: string;
  engineHint: string;
}

// Australian Domestic Market (ADM) VDS (Chars 4–9) patterns mapped to exact consolidated vehicle_id
const ADM_VDS_RULES: VdsEngineRule[] = [
  // Toyota HiLux (MR0)
  { make: 'Toyota', vdsPattern: /^(HA3CD|KA3CD|BA3CD|DA3CD|GUN126|GUN136)/, vehicleId: 'TOY-HIL-1GD', engineHint: 'GUN126R/GUN136R · 2.8L 1GD-FTV Turbo Diesel' },
  { make: 'Toyota', vdsPattern: /^(FB3CD|CB3CD|DB3CD|GUN125|GUN122)/, vehicleId: 'TOY-HIL-2GD', engineHint: 'GUN125R/GUN122R · 2.4L 2GD-FTV Turbo Diesel' },
  { make: 'Toyota', vdsPattern: /^(CX3CC|EX3CC|DX3CC|TGN121)/, vehicleId: 'TOY-HIL-2TR', engineHint: 'TGN121R · 2.7L 2TR-FE Petrol' },
  { make: 'Toyota', vdsPattern: /^(GX3CD|HX3CD|GGN120|GGN125)/, vehicleId: 'TOY-HIL-1GR', engineHint: 'GGN120R/GGN125R · 4.0L 1GR-FE V6 Petrol' },
  { make: 'Toyota', vdsPattern: /^(FZ29G|EZ29G|HZ29G|KUN26|KUN16)/, vehicleId: 'TOY-HIL-1KD', engineHint: 'KUN26R/KUN16R · 3.0L 1KD-FTV Turbo Diesel' },

  // Ford Ranger (MPB / MNA / MNB)
  { make: 'Ford', vdsPattern: /^(UMFF80|CMFF80|BMFF80|YN2S)/, vehicleId: 'FOR-RAN-20B', engineHint: 'PX3/PY · 2.0L EcoBlue Bi-Turbo Diesel' },
  { make: 'Ford', vdsPattern: /^(UMFF90|CMFF90|PYV6|LIONV6)/, vehicleId: 'FOR-RAN-30V', engineHint: 'PY Next-Gen · 3.0L PowerStroke V6 Diesel' },
  { make: 'Ford', vdsPattern: /^(UMFF50|CMFF50|BMFF50|P5AT)/, vehicleId: 'FOR-RAN-32P', engineHint: 'PX/PX2/PX3 · 3.2L P5AT 5-Cyl Diesel' },
  { make: 'Ford', vdsPattern: /^(UMFF40|CMFF40|BMFF40|P4AT)/, vehicleId: 'FOR-RAN-22P', engineHint: 'PX/PX2/PX3 · 2.2L P4AT 4-Cyl Diesel' },
  { make: 'Ford', vdsPattern: /^(UMFF60|CMFF60|RAPT|NANO30)/, vehicleId: 'FOR-RAN-30E', engineHint: 'PY Raptor · 3.0L EcoBoost V6 Twin-Turbo Petrol' },

  // Toyota Corolla (JTD / JTN / SB1)
  { make: 'Toyota', vdsPattern: /^(K33BE|B33BE|ZWE18|ZWE21|ZWE2)/, vehicleId: 'TOY-COR-2ZH', engineHint: 'ZWE186R/ZWE211R · 1.8L 2ZR-FXE Hybrid' },
  { make: 'Toyota', vdsPattern: /^(B43BE|K43BE|MZEA1)/, vehicleId: 'TOY-COR-M20', engineHint: 'MZEA12R · 2.0L M20A-FKS Petrol' },
  { make: 'Toyota', vdsPattern: /^(BR32E|KU3JE|ZRE18|ZRE1)/, vehicleId: 'TOY-COR-2ZR', engineHint: 'ZRE182R · 1.8L 2ZR-FE Petrol' },

  // Toyota RAV4 (JTM)
  { make: 'Toyota', vdsPattern: /^(W23FV|W43FV|W53FV|AXAH5)/, vehicleId: 'TOY-RAV-A25', engineHint: 'AXAH52R/AXAH54R · 2.5L A25A-FXS Hybrid' },
  { make: 'Toyota', vdsPattern: /^(Z43FV|Z23FV|MXAA5)/, vehicleId: 'TOY-RAV-M20', engineHint: 'MXAA52R · 2.0L M20A-FKS Petrol' },

  // Holden Commodore VE / VF (6G1 — GM engine identifier sits at VIN char 8 = VDS index 4)
  { make: 'Holden', vdsPattern: /^[A-Z0-9]{4}W/, vehicleId: 'HOL-COM-62V', engineHint: 'VF2 SS/Redline · GM Code W (6.2L LS3 V8)' },
  { make: 'Holden', vdsPattern: /^[A-Z0-9]{4}[HY2]/, vehicleId: 'HOL-COM-60V', engineHint: 'VE/VF SS · GM Code H/Y/2 (6.0L L98/L77 V8)' },
  { make: 'Holden', vdsPattern: /^[A-Z0-9]{4}[B37V]/, vehicleId: 'HOL-COM-36V', engineHint: 'VE/VF · GM Code B/3/7 (3.6L Alloytec/SIDI V6)' },

  // Mazda CX-5 (JM0 / JMZ)
  { make: 'Mazda', vdsPattern: /^(KF4W4|KF2W4|KE104)/, vehicleId: 'MAZ-CX5-25T', engineHint: 'KF Turbo · 2.5L PY-VPTS SkyActiv-G Turbo' },
  { make: 'Mazda', vdsPattern: /^(KE102|KF2W2|KF4W2)/, vehicleId: 'MAZ-CX5-22D', engineHint: 'KE/KF · 2.2L SH-VPTS SkyActiv-D Diesel' },
  { make: 'Mazda', vdsPattern: /^(KE103|KF2W3|KF4W3)/, vehicleId: 'MAZ-CX5-25P', engineHint: 'KE/KF · 2.5L PY-VPS SkyActiv-G Petrol' },
  { make: 'Mazda', vdsPattern: /^(KE107|KF2W7|KF4W7)/, vehicleId: 'MAZ-CX5-20P', engineHint: 'KE/KF · 2.0L PE-VPS SkyActiv-G Petrol' },

  // Isuzu D-MAX / MU-X (MPA)
  { make: 'Isuzu', vdsPattern: /^(TFS40|TFR40|UCS40|UCR40)/, vehicleId: 'ISU-DMX-4JJ3', engineHint: 'RG/RJ · 3.0L 4JJ3-TCX Turbo Diesel' },
  { make: 'Isuzu', vdsPattern: /^(TFS85|TFR85|UCS85|UCR85)/, vehicleId: 'ISU-DMX-4JJ1', engineHint: 'TF/UCR · 3.0L 4JJ1-TC Turbo Diesel' },
  { make: 'Isuzu', vdsPattern: /^(TFS87|TFR87|UCS87|UCR87)/, vehicleId: 'ISU-DMX-RZ4E', engineHint: 'RG/RJ · 1.9L RZ4E-TC Turbo Diesel' },

  // Mitsubishi Triton & Outlander (MMB / MMT / JMF)
  { make: 'Mitsubishi', vdsPattern: /^(JJLC2|JNLC2|LC2T)/, vehicleId: 'MIT-TRI-4N16', engineHint: 'MV Next-Gen · 2.4L 4N16 Bi-Turbo Diesel' },
  { make: 'Mitsubishi', vdsPattern: /^(JJKL1|JNKL1|KL1T|KJ3T)/, vehicleId: 'MIT-TRI-4N15', engineHint: 'MQ/MR · 2.4L 4N15 Turbo Diesel' },
  { make: 'Mitsubishi', vdsPattern: /^(XTGM4|XGGM4|ZM25)/, vehicleId: 'MIT-OUT-PR25', engineHint: 'ZM · 2.5L PR25DD Petrol' },

  // Hyundai i30 / Tucson / Kona (KMH / TMA)
  { make: 'Hyundai', vdsPattern: /^(H351E|H251E|H551E|PD20)/, vehicleId: 'HYU-I30-G4NA', engineHint: 'i30 PD · 2.0L G4NA Nu Petrol' },
  { make: 'Hyundai', vdsPattern: /^(J381B|J281B|K381B|NX416)/, vehicleId: 'HYU-TUC-G4FP', engineHint: 'Tucson/Kona NX4/OS · 1.6L G4FP Turbo Petrol' },
  { make: 'Hyundai', vdsPattern: /^(J381C|J381D|J281D|D4HD)/, vehicleId: 'HYU-TUC-D4HD', engineHint: 'Tucson TL/NX4 · 2.0L D4HD Turbo Diesel' },

  // Subaru Forester (JF1 / JF2)
  { make: 'Subaru', vdsPattern: /^(SK9|SJ9|SK7|SJ7|SKE)/, vehicleId: 'SUB-FOR-FB25', engineHint: 'SJ/SK · 2.5L FB25 Boxer Petrol' },

  // Nissan Navara D23 & X-Trail T32/T33 (MNT / JN1)
  { make: 'Nissan', vdsPattern: /^(CCUD2|VCUD2|CNUD2|D23)/, vehicleId: 'NIS-NAV-YS23', engineHint: 'D23 NP300 · 2.3L YS23DDTT Twin-Turbo Diesel' },
  { make: 'Nissan', vdsPattern: /^(TBNT33|JBNT33|T33)/, vehicleId: 'NIS-XTR-PR25', engineHint: 'T33 · 2.5L PR25DD Petrol' },
  { make: 'Nissan', vdsPattern: /^(TBNT32|JBNT32|T32)/, vehicleId: 'NIS-XTR-QR25', engineHint: 'T32 · 2.5L QR25DE Petrol' },
];

export interface SampleAuRegistration {
  state: AuStateCode;
  plate: string;
  vehicleId: string;
  year: number;
  vinRef: string;
  shortLabel: string;
}

// Curated Australian State & Territory Registration Directory (All 8 AU Jurisdictions, Petrol/Diesel/Hybrid)
export const SAMPLE_AU_REGISTRATIONS: SampleAuRegistration[] = [
  { state: 'SA', plate: 'S123HIL', vehicleId: 'TOY-HIL-1GD', year: 2021, vinRef: 'MR0HA3CD1M0482915', shortLabel: 'SA · S123HIL (HiLux 2.8D)' },
  { state: 'QLD', plate: '482RNG', vehicleId: 'FOR-RAN-32P', year: 2019, vinRef: 'MPBUMFF50KX219844', shortLabel: 'QLD · 482RNG (Ranger 3.2D)' },
  { state: 'NSW', plate: 'DMX90A', vehicleId: 'ISU-DMX-4JJ3', year: 2022, vinRef: 'MPATFS40JNT018432', shortLabel: 'NSW · DMX90A (D-MAX 4JJ3)' },
  { state: 'VIC', plate: '1VF620', vehicleId: 'HOL-COM-62V', year: 2016, vinRef: '6G1FE5EW5GL214890', shortLabel: 'VIC · 1VF620 (VF2 LS3 V8)' },
  { state: 'WA', plate: '1CX520', vehicleId: 'MAZ-CX5-25P', year: 2020, vinRef: 'JM0KF2W3A00514289', shortLabel: 'WA · 1CX520 (CX-5 2.5P)' },
  { state: 'ACT', plate: 'YRV25H', vehicleId: 'TOY-RAV-A25', year: 2022, vinRef: 'JTMW43FV9ND091422', shortLabel: 'ACT · YRV25H (RAV4 Hybrid)' },
  { state: 'TAS', plate: 'K84FOR', vehicleId: 'SUB-FOR-FB25', year: 2021, vinRef: 'JF2SK9KL5MG042811', shortLabel: 'TAS · K84FOR (Forester FB25)' },
  { state: 'NT', plate: 'CD90TR', vehicleId: 'MIT-TRI-4N15', year: 2020, vinRef: 'MMBJJKL10LH031942', shortLabel: 'NT · CD90TR (Triton 4N15)' },
  { state: 'NSW', plate: 'COR18H', vehicleId: 'TOY-COR-2ZH', year: 2023, vinRef: 'JTDK33BE4P3081244', shortLabel: 'NSW · COR18H (Corolla Hybrid)' },
  { state: 'VIC', plate: '1RP30V', vehicleId: 'FOR-RAN-30V', year: 2024, vinRef: 'MPBUMFF90RX442108', shortLabel: 'VIC · 1RP30V (Ranger V6)' },
  { state: 'QLD', plate: '774NAV', vehicleId: 'NIS-NAV-YS23', year: 2021, vinRef: 'MNTCCUD23A0074192', shortLabel: 'QLD · 774NAV (Navara D23)' },
  { state: 'SA', plate: 'S408I30', vehicleId: 'HYU-I30-G4NA', year: 2021, vinRef: 'KMHH351EMMU152940', shortLabel: 'SA · S408I30 (i30 2.0P)' },
];

export const SAMPLE_AU_VINS: Array<{ vin: string; label: string }> = [
  { vin: 'MR0HA3CD1M0482915', label: 'HiLux 2.8L 1GD-FTV (MR0HA3CD…)' },
  { vin: 'JTMW43FV9ND091422', label: 'RAV4 2.5L Hybrid (JTMW43FV…)' },
  { vin: '6G1FE5EW5GL214890', label: 'Commodore VF2 LS3 (6G1FE5EW…)' },
  { vin: 'MPBUMFF90RX442108', label: 'Ranger PY 3.0L V6 (MPBUMFF9…)' },
];

const REGO_BY_STATE_PLATE = new Map<string, SampleAuRegistration>(
  SAMPLE_AU_REGISTRATIONS.map((r) => [`${r.state}:${r.plate}`, r])
);

const REGO_BY_PLATE_ONLY = new Map<string, SampleAuRegistration>(
  SAMPLE_AU_REGISTRATIONS.map((r) => [r.plate, r])
);

function clampYearToVehicle(year: number | undefined, v: Vehicle): number {
  if (!year) return v.year_to;
  if (year < v.year_from) return v.year_from;
  if (year > v.year_to) return v.year_to;
  return year;
}

export function decodeAustralianVinOrRego(
  inputRaw: string,
  auStateRaw: string
): VinDecodeResult | null {
  const cleaned = inputRaw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (cleaned.length < 3) return null;

  const auState = (auStateRaw.toUpperCase() in AU_STATE_SPECS ? auStateRaw.toUpperCase() : 'SA') as AuStateCode;

  // 0. Check illegal ISO 3779 characters on 17-character VIN inputs
  const invalidCharMsg = validateVinCharacters(cleaned);
  if (invalidCharMsg) {
    return {
      matchedBy: 'vin_wmi',
      confidenceLabel: 'Invalid 17-Character ISO 3779 VIN',
      candidates: [],
      autoSelected: false,
      validationWarning: invalidCharMsg,
    };
  }

  // 1. Exact State + Rego plate match (with graceful cross-state plate detection)
  const exactRego = REGO_BY_STATE_PLATE.get(`${auState}:${cleaned}`) ?? REGO_BY_PLATE_ONLY.get(cleaned);
  if (exactRego) {
    const veh = VEHICLES.find((v) => v.vehicle_id === exactRego.vehicleId);
    if (veh) {
      const stateMismatch = exactRego.state !== auState;
      return {
        matchedBy: 'rego_exact',
        confidenceLabel: `Verified AU Rego · ${exactRego.state} Plate ${exactRego.plate}`,
        candidates: [veh],
        inferredYear: exactRego.year,
        autoSelected: true,
        regoBreakdown: {
          plate: exactRego.plate,
          state: exactRego.state,
          stateName: AU_STATE_SPECS[exactRego.state].name,
          matchedStateNote: stateMismatch
            ? `Plate found in ${exactRego.state} registry (switched from ${auState})`
            : undefined,
          vinReference: exactRego.vinRef,
        },
      };
    }
  }

  // 2. ISO 3779 VIN Decoding (WMI + VDS Engine/Series + VIS Year + Check Digit)
  for (const rule of WMI_PREFIX_RULES) {
    if (rule.prefixes.some((p) => cleaned.startsWith(p))) {
      const wmi = cleaned.slice(0, 3);
      const vds = cleaned.slice(3, 9);
      const vis = cleaned.slice(9, 17);
      const yearChar = cleaned.length >= 10 ? cleaned[9] : '';
      const inferredYear = VIN_YEAR_CODES[yearChar];
      const checkDigitStatus: VinBreakdown['checkDigitStatus'] =
        cleaned.length === 17
          ? verifyIso3779CheckDigit(cleaned)
            ? 'valid'
            : 'adm_non_standard'
          : 'not_17_chars';

      // Attempt exact VDS engine/chassis resolution first
      const vdsRule =
        vds.length >= 3
          ? ADM_VDS_RULES.find((r) => r.make === rule.make && r.vdsPattern.test(vds))
          : undefined;

      if (vdsRule) {
        const exactVeh = VEHICLES.find((v) => v.vehicle_id === vdsRule.vehicleId);
        if (exactVeh) {
          const resolvedYear = clampYearToVehicle(inferredYear, exactVeh);
          return {
            matchedBy: 'vin_exact',
            confidenceLabel: `Exact ISO 3779 VIN Match · ${rule.label} (${resolvedYear})`,
            candidates: [exactVeh],
            inferredYear: resolvedYear,
            autoSelected: true,
            vinBreakdown: {
              normalizedVin: cleaned,
              wmi,
              vds,
              vis,
              originCountry: rule.originCountry,
              manufacturerLabel: rule.label,
              modelYear: resolvedYear,
              plantCode: cleaned.length >= 11 ? cleaned[10] : undefined,
              serialNumber: cleaned.length >= 12 ? cleaned.slice(11, 17) : undefined,
              checkDigitStatus,
              decodedEngineHint: vdsRule.engineHint,
            },
          };
        }
      }

      // Fallback to WMI + Model + Year narrowing
      let candidates = VEHICLES.filter((v) => v.make === rule.make);
      if (rule.modelHint) {
        const narrowed = candidates.filter((v) =>
          v.model.toLowerCase().includes(rule.modelHint!.toLowerCase())
        );
        if (narrowed.length > 0) candidates = narrowed;
      }
      if (inferredYear) {
        const yearFiltered = candidates.filter(
          (v) => inferredYear >= v.year_from && inferredYear <= v.year_to
        );
        if (yearFiltered.length > 0) candidates = yearFiltered;
      }

      return {
        matchedBy: candidates.length === 1 ? 'vin_exact' : 'vin_wmi',
        confidenceLabel: `Decoded VIN WMI (${wmi}) · ${rule.label}${inferredYear ? ` · ${inferredYear}` : ''}`,
        candidates,
        inferredYear: candidates.length === 1 ? clampYearToVehicle(inferredYear, candidates[0]) : inferredYear,
        autoSelected: candidates.length === 1,
        vinBreakdown: {
          normalizedVin: cleaned,
          wmi,
          vds,
          vis,
          originCountry: rule.originCountry,
          manufacturerLabel: rule.label,
          modelYear: inferredYear,
          plantCode: cleaned.length >= 11 ? cleaned[10] : undefined,
          serialNumber: cleaned.length >= 12 ? cleaned.slice(11, 17) : undefined,
          checkDigitStatus,
        },
      };
    }
  }

  // 3. Direct Australian chassis series / engine code / model lookup (e.g., GUN126R, 1GD-FTV, P5AT, VF2, 4JJ3, FB25, AXAH54R)
  const chassisMatches = VEHICLES.filter((v) => {
    const seriesNorm = v.series.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const engineNorm = v.engine_code.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const modelNorm = v.model.toUpperCase().replace(/[^A-Z0-9]/g, '');
    return (
      seriesNorm.includes(cleaned) ||
      engineNorm.includes(cleaned) ||
      modelNorm.includes(cleaned)
    );
  });

  if (chassisMatches.length > 0) {
    return {
      matchedBy: 'chassis_keyword',
      confidenceLabel: `Matched Australian chassis / engine code "${cleaned}"`,
      candidates: chassisMatches,
      inferredYear: chassisMatches.length === 1 ? chassisMatches[0].year_to : undefined,
      autoSelected: chassisMatches.length === 1,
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
