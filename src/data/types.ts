export type FuelType = 'Diesel' | 'Petrol' | 'Hybrid' | 'EV';

export interface Vehicle {
  vehicle_id: string;
  year_from: number;
  year_to: number;
  make: string;
  model: string;
  series: string;
  engine_size: string;
  engine_code: string;
  fuel_type: FuelType;
  aspiration: string;
}

/**
 * 1 consolidated physical SKU = 1 canonical URL: `/parts/[category_slug]/[slug]`
 */
export interface Product {
  sku: string;
  slug: string;
  category_id: string;
  category_slug: string;
  subcategory_id: string;
  brand: string;
  part_name: string;
  oem_number: string;
  price_aud: number;
  specs_json: Record<string, string>;
  images: string[];
  badge?: string;
  in_stock: boolean;
  dangerous_goods: boolean;
  bulky_freight?: boolean;
  warranty_months: number;
  weight_kg: number;
  description: string;
}

/**
 * Relational join table mapping consolidated `Product.sku` to `Vehicle.vehicle_id`.
 */
export interface Fitment {
  sku: string;
  vehicle_id: string;
  position: string;
  fitment_notes: string;
}

export function getCanonicalProductPath(product: Pick<Product, 'category_slug' | 'slug'>): string {
  return `/parts/${product.category_slug}/${product.slug}`;
}
