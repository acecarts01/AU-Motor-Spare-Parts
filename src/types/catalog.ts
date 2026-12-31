export type { Fitment, FuelType, Product, Vehicle } from '../data/types';

export interface Category {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  description: string;
  targetSkuCount: number;
  subcategories: string[];
  image: string;
  adgRelevant?: boolean;
}

export interface CartItem {
  sku: string;
  quantity: number;
  vehicle_label?: string;
}

export type PaymentMethod =
  | 'bank_transfer'
  | 'btc'
  | 'usdt_trc20'
  | 'usdt_erc20'
  | 'zip_money'
  | 'afterpay'
  | 'whatsapp';

export interface SavedGarageVehicle {
  vehicle_id: string;
  selected_year: number;
  added_at: string;
  nickname?: string;
}

export interface OrderRecord {
  order_ref: string;
  created_at: string;
  status: 'Awaiting Payment' | 'Payment Verified' | 'Picking at Burton SA Hub' | 'Dispatched via StarTrack' | 'Delivered';
  payment_method: PaymentMethod;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: string;
  suburb: string;
  state: string;
  postcode: string;
  vehicle_summary?: string;
  items: Array<{
    sku: string;
    part_name: string;
    brand: string;
    oem_number: string;
    unit_price_aud: number;
    quantity: number;
    dangerous_goods: boolean;
  }>;
  subtotal_aud: number;
  crypto_discount_aud: number;
  shipping_aud: number;
  gst_included_aud: number;
  total_aud: number;
  has_dangerous_goods: boolean;
  courier_tracking?: string;
  webhook_dispatched: boolean;
}

export interface TrustpilotReview {
  id: string;
  author: string;
  location: string;
  vehicle: string;
  partPurchased: string;
  rating: 4 | 5;
  title: string;
  body: string;
  date: string;
  verified: boolean;
}

export interface BlogArticle {
  slug: string;
  title: string;
  category: string;
  readMinutes: number;
  publishedDate: string;
  excerpt: string;
  author: string;
  authorRole: string;
  image: string;
  sections: Array<{ heading: string; body: string }>;
}
