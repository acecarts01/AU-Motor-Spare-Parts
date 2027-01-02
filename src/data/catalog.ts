import { CATEGORIES, CATEGORY_BY_SLUG } from './categories';
import { FITMENTS } from './fitments';
import { PRODUCTS } from './products';
import { brandsOf } from './taxonomy';
import type { Fitment, Product, Vehicle } from './types';
import { VEHICLE_BY_ID, VEHICLES } from './vehicles';

export { getCanonicalProductPath } from './types';
export type { Fitment, FuelType, Product, Vehicle } from './types';

export const ALL_PRODUCTS: Product[] = PRODUCTS;

export const ALL_FITMENTS: Fitment[] = FITMENTS;

export const PRODUCT_BY_SKU = new Map<string, Product>(
  ALL_PRODUCTS.map((p) => [p.sku, p])
);

export const PRODUCT_BY_SLUG = new Map<string, Product>(
  ALL_PRODUCTS.map((p) => [p.slug, p])
);

export const FITMENTS_BY_SKU = new Map<string, Fitment[]>();
export const FITMENTS_BY_VEHICLE = new Map<string, Map<string, Fitment>>();
export const UNIVERSAL_FITMENTS_BY_SKU = new Map<string, Fitment>();

for (const f of ALL_FITMENTS) {
  const list = FITMENTS_BY_SKU.get(f.sku);
  if (list) {
    list.push(f);
  } else {
    FITMENTS_BY_SKU.set(f.sku, [f]);
  }

  if (f.vehicle_id === '*' || f.vehicle_id === 'UNIVERSAL') {
    UNIVERSAL_FITMENTS_BY_SKU.set(f.sku, f);
    continue;
  }

  let vMap = FITMENTS_BY_VEHICLE.get(f.vehicle_id);
  if (!vMap) {
    vMap = new Map<string, Fitment>();
    FITMENTS_BY_VEHICLE.set(f.vehicle_id, vMap);
  }
  vMap.set(f.sku, f);
}

export function getProductFallbackImage(categorySlug: string): string {
  const matched = CATEGORY_BY_SLUG.get(categorySlug);
  if (matched) {
    return `/images/categories/${matched.slug}.webp`;
  }
  return `/images/categories/${CATEGORIES[0].slug}.webp`;
}

export function getFitmentForProductAndVehicle(
  sku: string,
  vehicleId: string | null | undefined
): Fitment | null {
  if (!vehicleId) return null;
  return (
    FITMENTS_BY_VEHICLE.get(vehicleId)?.get(sku) ??
    UNIVERSAL_FITMENTS_BY_SKU.get(sku) ??
    null
  );
}

export function getMatchingPartCountForVehicle(vehicleId: string): number {
  const vMap = FITMENTS_BY_VEHICLE.get(vehicleId);
  if (!vMap) return UNIVERSAL_FITMENTS_BY_SKU.size;
  let count = vMap.size;
  for (const sku of UNIVERSAL_FITMENTS_BY_SKU.keys()) {
    if (!vMap.has(sku)) count += 1;
  }
  return count;
}

export function getCompatibilityMatrix(sku: string): Array<{ vehicle: Vehicle; fitment: Fitment }> {
  const fitments = FITMENTS_BY_SKU.get(sku) ?? [];
  const rows: Array<{ vehicle: Vehicle; fitment: Fitment }> = [];
  for (const fitment of fitments) {
    if (fitment.vehicle_id === '*' || fitment.vehicle_id === 'UNIVERSAL') {
      for (const vehicle of VEHICLES) {
        rows.push({ vehicle, fitment });
      }
      continue;
    }
    const vehicle = VEHICLE_BY_ID.get(fitment.vehicle_id);
    if (vehicle) {
      rows.push({ vehicle, fitment });
    }
  }
  return rows.sort((a, b) => {
    if (a.vehicle.make !== b.vehicle.make) return a.vehicle.make.localeCompare(b.vehicle.make);
    if (a.vehicle.model !== b.vehicle.model) return a.vehicle.model.localeCompare(b.vehicle.model);
    return b.vehicle.year_to - a.vehicle.year_to;
  });
}

/**
 * Dynamically derives every available vehicle year directly from `VEHICLES`
 * so no year in the dropdown can ever result in an empty or "Not Listed" make list.
 */
export function getAvailableYears(): number[] {
  const yearSet = new Set<number>();
  for (const v of VEHICLES) {
    for (let y = v.year_from; y <= v.year_to; y++) {
      yearSet.add(y);
    }
  }
  return Array.from(yearSet).sort((a, b) => b - a);
}

export function getMakesForYear(year: number | null): string[] {
  const makes = new Set<string>();
  for (const v of VEHICLES) {
    if (!year || (year >= v.year_from && year <= v.year_to)) {
      makes.add(v.make);
    }
  }
  return Array.from(makes).sort();
}

export function getModelsForYearMake(year: number | null, make: string): string[] {
  const models = new Set<string>();
  for (const v of VEHICLES) {
    if (v.make === make && (!year || (year >= v.year_from && year <= v.year_to))) {
      models.add(v.model);
    }
  }
  return Array.from(models).sort();
}

export function getEnginesForSelection(
  year: number | null,
  make: string,
  model: string
): Vehicle[] {
  return VEHICLES.filter(
    (v) =>
      v.make === make &&
      v.model === model &&
      (!year || (year >= v.year_from && year <= v.year_to))
  ).sort((a, b) => {
    if (a.fuel_type !== b.fuel_type) return a.fuel_type.localeCompare(b.fuel_type);
    if (a.engine_size !== b.engine_size) return a.engine_size.localeCompare(b.engine_size);
    return a.series.localeCompare(b.series);
  });
}

export interface CatalogQueryOptions {
  categorySlug?: string;
  subcategory?: string;
  vehicleId?: string | null;
  search?: string;
  brand?: string;
  dgOnly?: boolean;
  inStockOnly?: boolean;
  sort?: 'featured' | 'price-asc' | 'price-desc' | 'name-asc';
}

export function queryCatalog(opts: CatalogQueryOptions): Product[] {
  let results = ALL_PRODUCTS;

  if (opts.vehicleId) {
    const vehicleFitMap = FITMENTS_BY_VEHICLE.get(opts.vehicleId);
    results = results.filter(
      (p) =>
        Boolean(vehicleFitMap?.has(p.sku)) || UNIVERSAL_FITMENTS_BY_SKU.has(p.sku)
    );
  }

  if (opts.categorySlug) {
    results = results.filter((p) => p.category_slug === opts.categorySlug);
  }

  if (opts.subcategory) {
    results = results.filter((p) => p.subcategory_id === opts.subcategory);
  }

  if (opts.brand) {
    results = results.filter((p) => p.brand === opts.brand || brandsOf(p.brand).includes(opts.brand!));
  }

  if (opts.dgOnly) {
    results = results.filter((p) => p.dangerous_goods);
  }

  if (opts.inStockOnly) {
    results = results.filter((p) => p.in_stock);
  }

  if (opts.search && opts.search.trim().length > 0) {
    const q = opts.search.trim().toLowerCase();
    results = results.filter(
      (p) =>
        p.part_name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.oem_number.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.subcategory_id.toLowerCase().includes(q)
    );
  }

  const sorted = [...results];
  switch (opts.sort) {
    case 'price-asc':
      sorted.sort((a, b) => a.price_aud - b.price_aud);
      break;
    case 'price-desc':
      sorted.sort((a, b) => b.price_aud - a.price_aud);
      break;
    case 'name-asc':
      sorted.sort((a, b) => a.part_name.localeCompare(b.part_name));
      break;
    default:
      sorted.sort((a, b) => {
        const aBadge = a.badge ? 1 : 0;
        const bBadge = b.badge ? 1 : 0;
        return bBadge - aBadge;
      });
      break;
  }

  return sorted;
}

export function getCatalogStats() {
  return {
    totalSkus: ALL_PRODUCTS.length,
    totalFitments: ALL_FITMENTS.length,
    totalVehicles: VEHICLES.length,
    totalCategories: CATEGORIES.length,
  };
}
