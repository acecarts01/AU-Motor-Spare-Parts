'use client';

import React, { createContext, Suspense, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { PRODUCT_BY_SKU } from '../data/catalog';
import { SITE_CONFIG } from '../data/siteConfig';
import { formatVehicleLabel, VEHICLE_BY_ID } from '../data/vehicles';
import {
  DEFAULT_STOREFRONT_SETTINGS,
  fetchProductStockOverrides,
  fetchStorefrontSettings,
  type ProductStockOverride,
  type StorefrontSettings,
} from '../lib/storefrontDb';
import type { CartItem, Product, SavedGarageVehicle, Vehicle } from '../types/catalog';

export interface EffectiveProduct extends Product {
  stock_qty?: number;
  restock_note?: string;
}

const STORAGE_KEYS = {
  CART: 'aasd_cart_v1',
  GARAGE: 'aasd_garage_v1',
  ACTIVE_VEH: 'aasd_active_vehicle_v1',
  COMPARE: 'aasd_compare_v1',
};

interface ActiveVehicleState {
  vehicleId: string;
  selectedYear: number;
}

interface StoreContextValue {
  // Navigation
  pathname: string;
  searchParams: URLSearchParams;
  navigate: (to: string) => void;

  // Vehicle Fitment & My Garage
  activeVehicle: Vehicle | null;
  activeYear: number | null;
  activeVehicleLabel: string | null;
  garage: SavedGarageVehicle[];
  selectVehicle: (vehicleId: string, year: number, saveToGarage?: boolean) => void;
  clearActiveVehicle: () => void;
  removeFromGarage: (vehicleId: string) => void;

  // Cart & Checkout Drawer
  cart: CartItem[];
  cartCount: number;
  cartProducts: Array<{ item: CartItem; product: Product }>;
  cartSubtotal: number;
  hasDangerousGoods: boolean;
  hasBulkyFreight: boolean;
  standardShippingFee: number;
  isCartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (sku: string, quantity?: number) => void;
  addMultipleToCart: (skus: string[]) => void;
  updateCartQuantity: (sku: string, quantity: number) => void;
  removeFromCart: (sku: string) => void;
  clearCart: () => void;

  // Product Compare (up to 4 SKUs)
  compareSkus: string[];
  toggleCompare: (sku: string) => void;
  clearCompare: () => void;

  // Native Concierge Drawer
  isConciergeOpen: boolean;
  setConciergeOpen: (open: boolean) => void;

  // Live Editable Storefront Settings & Product Stock Overrides (Firestore backed)
  storefrontSettings: StorefrontSettings;
  reloadStorefrontSettings: () => Promise<void>;
  stockOverrides: Record<string, ProductStockOverride>;
  reloadStockOverrides: () => Promise<void>;
  getEffectiveProduct: (product: Product) => EffectiveProduct;

  // Toast Feedback
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function safeReadStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

// useSearchParams opts its nearest Suspense subtree out of server rendering, so it lives alone here.
function SearchParamsSync({ onChange }: { onChange: (params: URLSearchParams) => void }) {
  const params = useSearchParams();
  useEffect(() => {
    onChange(new URLSearchParams(params.toString()));
  }, [params, onChange]);
  return null;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const nextPathname = usePathname();
  const [searchParams, setSearchParams] = useState(() => new URLSearchParams());
  const [hydrated, setHydrated] = useState(false);
  const router = useRouter();

  const [garage, setGarage] = useState<SavedGarageVehicle[]>([]);

  const [activeSelection, setActiveSelection] = useState<ActiveVehicleState | null>(null);

  const [cart, setCart] = useState<CartItem[]>([]);

  const [compareSkus, setCompareSkus] = useState<string[]>([]);

  const [isCartOpen, setCartOpen] = useState(false);
  const [isConciergeOpen, setConciergeOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [storefrontSettings, setStorefrontSettings] = useState<StorefrontSettings>(
    DEFAULT_STOREFRONT_SETTINGS
  );
  const [stockOverrides, setStockOverrides] = useState<Record<string, ProductStockOverride>>({});

  const reloadStorefrontSettings = useCallback(async () => {
    const live = await fetchStorefrontSettings();
    setStorefrontSettings(live);
  }, []);

  const reloadStockOverrides = useCallback(async () => {
    const overrides = await fetchProductStockOverrides();
    setStockOverrides(overrides);
  }, []);

  useEffect(() => {
    void reloadStorefrontSettings();
    void reloadStockOverrides();
  }, [reloadStorefrontSettings, reloadStockOverrides]);

  const getEffectiveProduct = useCallback(
    (product: Product): EffectiveProduct => {
      const ov = stockOverrides[product.sku];
      if (!ov) return product;
      return {
        ...product,
        in_stock: ov.in_stock,
        price_aud: ov.price_aud ?? product.price_aud,
        stock_qty: ov.stock_qty,
        restock_note: ov.restock_note,
      };
    },
    [stockOverrides]
  );

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const navigate = useCallback((to: string) => {
    router.push(to);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [router]);

  useEffect(() => {
    setGarage(safeReadStorage<SavedGarageVehicle[]>(STORAGE_KEYS.GARAGE, []));
    setActiveSelection(safeReadStorage<ActiveVehicleState | null>(STORAGE_KEYS.ACTIVE_VEH, null));
    setCart(safeReadStorage<CartItem[]>(STORAGE_KEYS.CART, []));
    setCompareSkus(safeReadStorage<string[]>(STORAGE_KEYS.COMPARE, []));
    setHydrated(true);
  }, []);

  // Persist localStorage states
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.GARAGE, JSON.stringify(garage));
    } catch {
      // ignore quota errors
    }
  }, [garage, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      if (activeSelection) {
        window.localStorage.setItem(STORAGE_KEYS.ACTIVE_VEH, JSON.stringify(activeSelection));
      } else {
        window.localStorage.removeItem(STORAGE_KEYS.ACTIVE_VEH);
      }
    } catch {
      // ignore
    }
  }, [activeSelection, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.COMPARE, JSON.stringify(compareSkus));
    } catch {
      // ignore
    }
  }, [compareSkus, hydrated]);

  const activeVehicle = useMemo(() => {
    if (!activeSelection) return null;
    return VEHICLE_BY_ID.get(activeSelection.vehicleId) ?? null;
  }, [activeSelection]);

  const activeYear = activeSelection?.selectedYear ?? null;

  const activeVehicleLabel = useMemo(() => {
    if (!activeVehicle) return null;
    return formatVehicleLabel(activeVehicle, activeYear ?? undefined);
  }, [activeVehicle, activeYear]);

  const selectVehicle = useCallback(
    (vehicleId: string, year: number, saveToGarage = true) => {
      const veh = VEHICLE_BY_ID.get(vehicleId);
      if (!veh) return;
      setActiveSelection({ vehicleId, selectedYear: year });
      if (saveToGarage) {
        setGarage((prev) => {
          const filtered = prev.filter((g) => g.vehicle_id !== vehicleId);
          return [
            { vehicle_id: vehicleId, selected_year: year, added_at: new Date().toISOString() },
            ...filtered,
          ].slice(0, 6);
        });
      }
      showToast(`Fitment locked: ${year} ${veh.make} ${veh.model} (${veh.engine_code})`);
    },
    [showToast]
  );

  const clearActiveVehicle = useCallback(() => {
    setActiveSelection(null);
    showToast('Vehicle fitment filter cleared');
  }, [showToast]);

  const removeFromGarage = useCallback(
    (vehicleId: string) => {
      setGarage((prev) => prev.filter((g) => g.vehicle_id !== vehicleId));
      if (activeSelection?.vehicleId === vehicleId) {
        setActiveSelection(null);
      }
    },
    [activeSelection]
  );

  const addToCart = useCallback(
    (sku: string, quantity = 1) => {
      const base = PRODUCT_BY_SKU.get(sku);
      if (!base) return;
      const product = getEffectiveProduct(base);
      if (!product.in_stock) {
        showToast(`${product.sku} is currently out of stock. Message our Parts Desk for ETA.`);
        return;
      }
      setCart((prev) => {
        const existing = prev.find((i) => i.sku === sku);
        if (existing) {
          return prev.map((i) =>
            i.sku === sku ? { ...i, quantity: Math.min(50, i.quantity + quantity) } : i
          );
        }
        return [
          ...prev,
          { sku, quantity: Math.min(50, quantity), vehicle_label: activeVehicleLabel ?? undefined },
        ];
      });
      showToast(`Added ${product.brand} ${product.sku} to cart`);
    },
    [activeVehicleLabel, getEffectiveProduct, showToast]
  );

  const addMultipleToCart = useCallback(
    (skus: string[]) => {
      const validSkus = skus.filter((s) => PRODUCT_BY_SKU.has(s));
      if (validSkus.length === 0) return;
      setCart((prev) => {
        const next = [...prev];
        for (const sku of validSkus) {
          const idx = next.findIndex((i) => i.sku === sku);
          if (idx >= 0) {
            next[idx] = { ...next[idx], quantity: Math.min(50, next[idx].quantity + 1) };
          } else {
            next.push({
              sku,
              quantity: 1,
              vehicle_label: activeVehicleLabel ?? undefined,
            });
          }
        }
        return next;
      });
      showToast(`Added ${validSkus.length} service kit parts to cart`);
      setCartOpen(true);
    },
    [activeVehicleLabel, showToast]
  );

  const updateCartQuantity = useCallback((sku: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((i) => i.sku !== sku));
    } else {
      setCart((prev) =>
        prev.map((i) => (i.sku === sku ? { ...i, quantity: Math.min(50, quantity) } : i))
      );
    }
  }, []);

  const removeFromCart = useCallback((sku: string) => {
    setCart((prev) => prev.filter((i) => i.sku !== sku));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleCompare = useCallback(
    (sku: string) => {
      setCompareSkus((prev) => {
        if (prev.includes(sku)) {
          showToast(`Removed ${sku} from comparison`);
          return prev.filter((s) => s !== sku);
        }
        if (prev.length >= 4) {
          showToast('Comparison table supports up to 4 parts at once');
          return prev;
        }
        showToast(`Added ${sku} to comparison`);
        return [...prev, sku];
      });
    },
    [showToast]
  );

  const clearCompare = useCallback(() => setCompareSkus([]), []);

  const cartProducts = useMemo(() => {
    const out: Array<{ item: CartItem; product: Product }> = [];
    for (const item of cart) {
      const base = PRODUCT_BY_SKU.get(item.sku);
      if (base) out.push({ item, product: getEffectiveProduct(base) });
    }
    return out;
  }, [cart, getEffectiveProduct]);

  const cartCount = useMemo(() => cartProducts.reduce((sum, x) => sum + x.item.quantity, 0), [cartProducts]);

  const cartSubtotal = useMemo(
    () => Number(cartProducts.reduce((sum, x) => sum + x.product.price_aud * x.item.quantity, 0).toFixed(2)),
    [cartProducts]
  );

  const hasDangerousGoods = useMemo(
    () => cartProducts.some((x) => x.product.dangerous_goods),
    [cartProducts]
  );

  const hasBulkyFreight = useMemo(
    () => cartProducts.some((x) => x.product.bulky_freight),
    [cartProducts]
  );

  const standardShippingFee = useMemo(() => {
    if (cartProducts.length === 0) return 0;
    if (hasBulkyFreight) return SITE_CONFIG.commerce.bulkyFreightFee;
    if (hasDangerousGoods) return SITE_CONFIG.commerce.dgFreightSurcharge;
    if (cartSubtotal >= SITE_CONFIG.commerce.freeShippingThreshold) return 0;
    return SITE_CONFIG.commerce.flatShippingFee;
  }, [cartProducts.length, hasBulkyFreight, hasDangerousGoods, cartSubtotal]);

  const value: StoreContextValue = {
    pathname: nextPathname,
    searchParams,
    navigate,
    activeVehicle,
    activeYear,
    activeVehicleLabel,
    garage,
    selectVehicle,
    clearActiveVehicle,
    removeFromGarage,
    cart,
    cartCount,
    cartProducts,
    cartSubtotal,
    hasDangerousGoods,
    hasBulkyFreight,
    standardShippingFee,
    isCartOpen,
    setCartOpen,
    addToCart,
    addMultipleToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    compareSkus,
    toggleCompare,
    clearCompare,
    isConciergeOpen,
    setConciergeOpen,
    storefrontSettings,
    reloadStorefrontSettings,
    stockOverrides,
    reloadStockOverrides,
    getEffectiveProduct,
    toastMessage,
    showToast,
  };

  return <StoreContext.Provider value={value}>
      <Suspense fallback={null}>
        <SearchParamsSync onChange={setSearchParams} />
      </Suspense>
      {children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
