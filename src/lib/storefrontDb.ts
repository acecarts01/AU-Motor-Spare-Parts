import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { SITE_CONFIG } from '../data/siteConfig';
import type { OrderRecord, PaymentMethod } from '../types/catalog';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, db, handleFirestoreError, OperationType } from './firebase';

export interface StorefrontSettings {
  salesEmail: string;
  supportEmail: string;
  phoneDisplay: string;
  whatsappNumber: string;
  businessHours: string;
  eftAccountName: string;
  eftBsb: string;
  eftAccountNumber: string;
  eftPayId: string;
  btcWallet: string;
  usdtTrc20Wallet: string;
  usdtErc20Wallet: string;
  updatedAt?: string;
  updatedBy?: string;
}

export const DEFAULT_STOREFRONT_SETTINGS: StorefrontSettings = {
  salesEmail: SITE_CONFIG.contact.salesEmail,
  supportEmail: SITE_CONFIG.contact.supportEmail,
  phoneDisplay: SITE_CONFIG.contact.phoneDisplay,
  whatsappNumber: SITE_CONFIG.contact.whatsappNumber,
  businessHours: SITE_CONFIG.contact.hours,
  eftAccountName: SITE_CONFIG.commerce.eftDetails.accountName,
  eftBsb: SITE_CONFIG.commerce.eftDetails.bsb,
  eftAccountNumber: SITE_CONFIG.commerce.eftDetails.accountNumber,
  eftPayId: SITE_CONFIG.commerce.eftDetails.payId,
  btcWallet: SITE_CONFIG.commerce.cryptoWallets.btc,
  usdtTrc20Wallet: SITE_CONFIG.commerce.cryptoWallets.usdtTrc20,
  usdtErc20Wallet: SITE_CONFIG.commerce.cryptoWallets.usdtErc20,
};

export interface PersistedOrderRecord extends OrderRecord {
  admin_notes?: string;
}

export interface PublicOrderLookup {
  order_ref: string;
  status: string;
  payment_method: PaymentMethod;
  destination: string;
  vehicle_summary?: string;
  items: OrderRecord['items'];
  subtotal_aud: number;
  crypto_discount_aud: number;
  shipping_aud: number;
  gst_included_aud: number;
  total_aud: number;
  has_dangerous_goods: boolean;
  courier_tracking?: string;
  created_at: string;
}

export interface ContactEnquiryRecord {
  ticket_id: string;
  name: string;
  email: string;
  phone?: string;
  vin_or_rego?: string;
  vehicle?: string;
  subject: string;
  message: string;
  status: 'New' | 'In Progress' | 'Resolved';
  admin_reply?: string;
  replied_at?: string;
  replied_by?: string;
  created_at: string;
}

export interface WholesaleApplicationRecord {
  application_ref: string;
  business_name: string;
  abn: string;
  contact_name: string;
  email: string;
  phone: string;
  state: string;
  workshop_type?: string;
  monthly_spend?: string;
  notes?: string;
  status: 'Pending Review' | 'Approved Trade' | 'Declined';
  admin_reply?: string;
  replied_at?: string;
  replied_by?: string;
  created_at: string;
}

export interface ProductStockOverride {
  sku: string;
  in_stock: boolean;
  stock_qty: number;
  price_aud?: number;
  restock_note?: string;
  updated_at?: string;
  updated_by?: string;
}

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function clip(value: string | undefined, maxLen: number): string {
  return (value ?? '').trim().slice(0, maxLen);
}

export async function checkIsVerifiedAdmin(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists() && snap.data()?.role === 'admin';
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function fetchStorefrontSettings(): Promise<StorefrontSettings> {
  const path = 'settings/storefront';
  try {
    const snap = await getDoc(doc(db, 'settings', 'storefront'));
    if (!snap.exists()) return DEFAULT_STOREFRONT_SETTINGS;
    const d = snap.data();
    return {
      salesEmail: d.salesEmail || DEFAULT_STOREFRONT_SETTINGS.salesEmail,
      supportEmail: d.supportEmail || DEFAULT_STOREFRONT_SETTINGS.supportEmail,
      phoneDisplay: d.phoneDisplay || DEFAULT_STOREFRONT_SETTINGS.phoneDisplay,
      whatsappNumber: d.whatsappNumber || DEFAULT_STOREFRONT_SETTINGS.whatsappNumber,
      businessHours: d.businessHours || DEFAULT_STOREFRONT_SETTINGS.businessHours,
      eftAccountName: d.eftAccountName || DEFAULT_STOREFRONT_SETTINGS.eftAccountName,
      eftBsb: d.eftBsb || DEFAULT_STOREFRONT_SETTINGS.eftBsb,
      eftAccountNumber: d.eftAccountNumber || DEFAULT_STOREFRONT_SETTINGS.eftAccountNumber,
      eftPayId: d.eftPayId || DEFAULT_STOREFRONT_SETTINGS.eftPayId,
      btcWallet: d.btcWallet || DEFAULT_STOREFRONT_SETTINGS.btcWallet,
      usdtTrc20Wallet: d.usdtTrc20Wallet || DEFAULT_STOREFRONT_SETTINGS.usdtTrc20Wallet,
      usdtErc20Wallet: d.usdtErc20Wallet || DEFAULT_STOREFRONT_SETTINGS.usdtErc20Wallet,
      updatedAt: tsToIso(d.updatedAt),
      updatedBy: d.updatedBy,
    };
  } catch {
    return DEFAULT_STOREFRONT_SETTINGS;
  }
}

export async function saveStorefrontSettings(settings: StorefrontSettings): Promise<void> {
  const path = 'settings/storefront';
  const email = auth.currentUser?.email ?? BOOTSTRAPPED_ADMIN_EMAIL;
  try {
    await setDoc(doc(db, 'settings', 'storefront'), {
      salesEmail: clip(settings.salesEmail, 160),
      supportEmail: clip(settings.supportEmail, 160),
      phoneDisplay: clip(settings.phoneDisplay, 32),
      whatsappNumber: clip(settings.whatsappNumber, 24),
      businessHours: clip(settings.businessHours, 120),
      eftAccountName: clip(settings.eftAccountName, 100),
      eftBsb: clip(settings.eftBsb, 16),
      eftAccountNumber: clip(settings.eftAccountNumber, 32),
      eftPayId: clip(settings.eftPayId, 160),
      btcWallet: clip(settings.btcWallet, 128),
      usdtTrc20Wallet: clip(settings.usdtTrc20Wallet, 128),
      usdtErc20Wallet: clip(settings.usdtErc20Wallet, 128),
      updatedAt: serverTimestamp(),
      updatedBy: clip(email, 160),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

/**
 * Atomically writes full private order PII to /orders/{orderRef}
 * AND PII-free public tracking projection to /order_lookups/{orderRef}
 */
export async function persistOrderToFirestore(order: OrderRecord): Promise<void> {
  const orderRef = clip(order.order_ref, 32);
  const path = `orders/${orderRef}`;
  const cleanItems = order.items.slice(0, 40).map((item) => ({
    sku: clip(item.sku, 40),
    part_name: clip(item.part_name, 200),
    brand: clip(item.brand, 80),
    oem_number: clip(item.oem_number, 60),
    unit_price_aud: Number(item.unit_price_aud),
    quantity: Math.max(1, Math.min(50, Math.round(item.quantity))),
    dangerous_goods: Boolean(item.dangerous_goods),
  }));

  const privateDoc: Record<string, unknown> = {
    order_ref: orderRef,
    status: 'Awaiting Payment',
    payment_method: order.payment_method,
    customer_name: clip(order.customer_name, 100),
    customer_email: clip(order.customer_email, 160),
    customer_phone: clip(order.customer_phone, 32),
    shipping_address: clip(order.shipping_address, 200),
    suburb: clip(order.suburb, 80),
    state: clip(order.state, 10).toUpperCase(),
    postcode: clip(order.postcode, 4),
    items: cleanItems,
    subtotal_aud: Number(order.subtotal_aud),
    crypto_discount_aud: Number(order.crypto_discount_aud),
    shipping_aud: Number(order.shipping_aud),
    gst_included_aud: Number(order.gst_included_aud),
    total_aud: Number(order.total_aud),
    has_dangerous_goods: Boolean(order.has_dangerous_goods),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const publicLookupDoc: Record<string, unknown> = {
    order_ref: orderRef,
    status: 'Awaiting Payment',
    payment_method: order.payment_method,
    destination: clip(`${order.suburb}, ${order.state} ${order.postcode}`, 100),
    items: cleanItems,
    subtotal_aud: Number(order.subtotal_aud),
    crypto_discount_aud: Number(order.crypto_discount_aud),
    shipping_aud: Number(order.shipping_aud),
    gst_included_aud: Number(order.gst_included_aud),
    total_aud: Number(order.total_aud),
    has_dangerous_goods: Boolean(order.has_dangerous_goods),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (order.vehicle_summary) {
    privateDoc.vehicle_summary = clip(order.vehicle_summary, 180);
    publicLookupDoc.vehicle_summary = clip(order.vehicle_summary, 180);
  }

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'orders', orderRef), privateDoc);
    batch.set(doc(db, 'order_lookups', orderRef), publicLookupDoc);
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function lookupOrderInFirestore(orderRefRaw: string): Promise<PublicOrderLookup | null> {
  const orderRef = orderRefRaw.trim().toUpperCase();
  if (!/^AASD-\d{8}-\d{4}$/.test(orderRef)) return null;
  const path = `order_lookups/${orderRef}`;
  try {
    const snap = await getDoc(doc(db, 'order_lookups', orderRef));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      order_ref: d.order_ref,
      status: d.status,
      payment_method: d.payment_method,
      destination: d.destination,
      vehicle_summary: d.vehicle_summary,
      items: d.items ?? [],
      subtotal_aud: Number(d.subtotal_aud ?? 0),
      crypto_discount_aud: Number(d.crypto_discount_aud ?? 0),
      shipping_aud: Number(d.shipping_aud ?? 0),
      gst_included_aud: Number(d.gst_included_aud ?? 0),
      total_aud: Number(d.total_aud ?? 0),
      has_dangerous_goods: Boolean(d.has_dangerous_goods),
      courier_tracking: d.courier_tracking,
      created_at: tsToIso(d.createdAt),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function persistEnquiryToFirestore(payload: {
  ticket_id: string;
  name: string;
  email: string;
  phone?: string;
  vin_or_rego?: string;
  vehicle?: string;
  subject: string;
  message: string;
}): Promise<void> {
  const ticketId = clip(payload.ticket_id, 24);
  const path = `enquiries/${ticketId}`;
  const docData: Record<string, unknown> = {
    ticket_id: ticketId,
    name: clip(payload.name, 100),
    email: clip(payload.email, 160),
    subject: clip(payload.subject || 'Parts Fitment Enquiry', 120),
    message: clip(payload.message, 2000),
    status: 'New',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (payload.phone?.trim()) docData.phone = clip(payload.phone, 32);
  if (payload.vin_or_rego?.trim()) docData.vin_or_rego = clip(payload.vin_or_rego, 40);
  if (payload.vehicle?.trim()) docData.vehicle = clip(payload.vehicle, 140);

  try {
    await setDoc(doc(db, 'enquiries', ticketId), docData);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function persistWholesaleToFirestore(payload: {
  application_ref: string;
  business_name: string;
  abn: string;
  contact_name: string;
  email: string;
  phone: string;
  state: string;
  workshop_type?: string;
  monthly_spend?: string;
  notes?: string;
}): Promise<void> {
  const appRef = clip(payload.application_ref, 24);
  const path = `wholesale_applications/${appRef}`;
  const docData: Record<string, unknown> = {
    application_ref: appRef,
    business_name: clip(payload.business_name, 140),
    abn: payload.abn.replace(/\s+/g, '').slice(0, 11),
    contact_name: clip(payload.contact_name, 100),
    email: clip(payload.email, 160),
    phone: clip(payload.phone, 32),
    state: clip(payload.state, 10).toUpperCase(),
    status: 'Pending Review',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (payload.workshop_type?.trim()) docData.workshop_type = clip(payload.workshop_type, 80);
  if (payload.monthly_spend?.trim()) docData.monthly_spend = clip(payload.monthly_spend, 60);
  if (payload.notes?.trim()) docData.notes = clip(payload.notes, 1500);

  try {
    await setDoc(doc(db, 'wholesale_applications', appRef), docData);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

// --- Admin Dashboard Operations (Strictly Authenticated & Bounded) ---

export async function listOrdersAdmin(): Promise<PersistedOrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        order_ref: data.order_ref,
        created_at: tsToIso(data.createdAt),
        status: data.status,
        payment_method: data.payment_method,
        customer_name: data.customer_name,
        customer_email: data.customer_email,
        customer_phone: data.customer_phone,
        shipping_address: data.shipping_address,
        suburb: data.suburb,
        state: data.state,
        postcode: data.postcode,
        vehicle_summary: data.vehicle_summary,
        items: data.items ?? [],
        subtotal_aud: Number(data.subtotal_aud ?? 0),
        crypto_discount_aud: Number(data.crypto_discount_aud ?? 0),
        shipping_aud: Number(data.shipping_aud ?? 0),
        gst_included_aud: Number(data.gst_included_aud ?? 0),
        total_aud: Number(data.total_aud ?? 0),
        has_dangerous_goods: Boolean(data.has_dangerous_goods),
        courier_tracking: data.courier_tracking,
        admin_notes: data.admin_notes,
        webhook_dispatched: false,
      } as PersistedOrderRecord;
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updateOrderAdmin(
  orderRef: string,
  updates: { status: OrderRecord['status'] | 'Cancelled'; courier_tracking?: string; admin_notes?: string }
): Promise<void> {
  const path = `orders/${orderRef}`;
  const privatePatch: Record<string, unknown> = {
    status: updates.status,
    updatedAt: serverTimestamp(),
  };
  const publicPatch: Record<string, unknown> = {
    status: updates.status,
    updatedAt: serverTimestamp(),
  };
  if (updates.courier_tracking !== undefined && updates.courier_tracking.trim().length > 0) {
    const cleanTracking = clip(updates.courier_tracking, 80);
    privatePatch.courier_tracking = cleanTracking;
    publicPatch.courier_tracking = cleanTracking;
  }
  if (updates.admin_notes !== undefined && updates.admin_notes.trim().length > 0) {
    privatePatch.admin_notes = clip(updates.admin_notes, 500);
  }

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'orders', orderRef), privatePatch);
    batch.update(doc(db, 'order_lookups', orderRef), publicPatch);
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function listEnquiriesAdmin(): Promise<ContactEnquiryRecord[]> {
  const path = 'enquiries';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        ticket_id: data.ticket_id,
        name: data.name,
        email: data.email,
        phone: data.phone,
        vin_or_rego: data.vin_or_rego,
        vehicle: data.vehicle,
        subject: data.subject,
        message: data.message,
        status: data.status,
        admin_reply: data.admin_reply,
        replied_at: data.repliedAt ? tsToIso(data.repliedAt) : undefined,
        replied_by: data.repliedBy,
        created_at: tsToIso(data.createdAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updateEnquiryStatusAdmin(
  ticketId: string,
  status: ContactEnquiryRecord['status'],
  adminReply?: string
): Promise<void> {
  const path = `enquiries/${ticketId}`;
  const email = auth.currentUser?.email ?? BOOTSTRAPPED_ADMIN_EMAIL;
  const patch: Record<string, unknown> = {
    status,
    updatedAt: serverTimestamp(),
  };
  if (adminReply !== undefined && adminReply.trim().length > 0) {
    patch.admin_reply = clip(adminReply, 2000);
    patch.repliedAt = serverTimestamp();
    patch.repliedBy = clip(email, 160);
  }
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'enquiries', ticketId), patch);
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function listWholesaleAdmin(): Promise<WholesaleApplicationRecord[]> {
  const path = 'wholesale_applications';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        application_ref: data.application_ref,
        business_name: data.business_name,
        abn: data.abn,
        contact_name: data.contact_name,
        email: data.email,
        phone: data.phone,
        state: data.state,
        workshop_type: data.workshop_type,
        monthly_spend: data.monthly_spend,
        notes: data.notes,
        status: data.status,
        admin_reply: data.admin_reply,
        replied_at: data.repliedAt ? tsToIso(data.repliedAt) : undefined,
        replied_by: data.repliedBy,
        created_at: tsToIso(data.createdAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updateWholesaleStatusAdmin(
  appRef: string,
  status: WholesaleApplicationRecord['status'],
  adminReply?: string
): Promise<void> {
  const path = `wholesale_applications/${appRef}`;
  const email = auth.currentUser?.email ?? BOOTSTRAPPED_ADMIN_EMAIL;
  const patch: Record<string, unknown> = {
    status,
    updatedAt: serverTimestamp(),
  };
  if (adminReply !== undefined && adminReply.trim().length > 0) {
    patch.admin_reply = clip(adminReply, 2000);
    patch.repliedAt = serverTimestamp();
    patch.repliedBy = clip(email, 160);
  }
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'wholesale_applications', appRef), patch);
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// --- Live Product Stock Persistence (/product_stock/{sku}) ---

export async function fetchProductStockOverrides(): Promise<Record<string, ProductStockOverride>> {
  const path = 'product_stock';
  try {
    const q = query(collection(db, path), where('is_public', '==', true), limit(200));
    const snap = await getDocs(q);
    const out: Record<string, ProductStockOverride> = {};
    for (const d of snap.docs) {
      const data = d.data();
      const sku = String(data.sku || d.id);
      out[sku] = {
        sku,
        in_stock: Boolean(data.in_stock),
        stock_qty: Number(data.stock_qty ?? 0),
        price_aud: typeof data.price_aud === 'number' ? data.price_aud : undefined,
        restock_note: typeof data.restock_note === 'string' ? data.restock_note : undefined,
        updated_at: tsToIso(data.updatedAt),
        updated_by: data.updatedBy,
      };
    }
    return out;
  } catch {
    return {};
  }
}

export async function saveProductStockOverride(payload: {
  sku: string;
  in_stock: boolean;
  stock_qty: number;
  price_aud?: number;
  restock_note?: string;
}): Promise<void> {
  const cleanSku = clip(payload.sku.toUpperCase(), 40);
  const path = `product_stock/${cleanSku}`;
  const email = auth.currentUser?.email ?? BOOTSTRAPPED_ADMIN_EMAIL;
  const qty = Math.max(0, Math.min(99999, Math.round(payload.stock_qty)));
  const docData: Record<string, unknown> = {
    sku: cleanSku,
    in_stock: Boolean(payload.in_stock && qty > 0),
    stock_qty: qty,
    is_public: true,
    updatedAt: serverTimestamp(),
    updatedBy: clip(email, 160),
  };
  if (typeof payload.price_aud === 'number' && Number.isFinite(payload.price_aud) && payload.price_aud > 0) {
    docData.price_aud = Number(Math.min(100000, payload.price_aud).toFixed(2));
  }
  if (payload.restock_note && payload.restock_note.trim().length > 0) {
    docData.restock_note = clip(payload.restock_note, 160);
  }
  try {
    await setDoc(doc(db, 'product_stock', cleanSku), docData);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteProductStockOverride(sku: string): Promise<void> {
  const cleanSku = clip(sku.toUpperCase(), 40);
  const path = `product_stock/${cleanSku}`;
  try {
    await deleteDoc(doc(db, 'product_stock', cleanSku));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// --- Customer Payment Proofs / Crypto TXIDs (/payment_proofs/{orderRef}) ---

export interface PaymentProofRecord {
  order_ref: string;
  payment_method: PaymentMethod;
  reference_code: string;
  sender_label?: string;
  amount_sent: string;
  notes?: string;
  status: 'Submitted' | 'Verified' | 'Needs Check';
  created_at: string;
}

export async function submitPaymentProof(payload: {
  order_ref: string;
  payment_method: PaymentMethod;
  reference_code: string;
  sender_label?: string;
  amount_sent: string;
  notes?: string;
}): Promise<void> {
  const orderRef = clip(payload.order_ref.toUpperCase(), 32);
  const path = `payment_proofs/${orderRef}`;
  const docData: Record<string, unknown> = {
    order_ref: orderRef,
    payment_method: payload.payment_method,
    reference_code: clip(payload.reference_code, 160),
    amount_sent: clip(payload.amount_sent, 60),
    status: 'Submitted',
    createdAt: serverTimestamp(),
  };
  if (payload.sender_label?.trim()) {
    docData.sender_label = clip(payload.sender_label, 120);
  }
  if (payload.notes?.trim()) {
    docData.notes = clip(payload.notes, 400);
  }

  try {
    await setDoc(doc(db, 'payment_proofs', orderRef), docData);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function listPaymentProofsAdmin(): Promise<Record<string, PaymentProofRecord>> {
  const path = 'payment_proofs';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    const out: Record<string, PaymentProofRecord> = {};
    for (const d of snap.docs) {
      const data = d.data();
      const ref = String(data.order_ref || d.id);
      out[ref] = {
        order_ref: ref,
        payment_method: data.payment_method,
        reference_code: data.reference_code,
        sender_label: data.sender_label,
        amount_sent: data.amount_sent,
        notes: data.notes,
        status: data.status,
        created_at: tsToIso(data.createdAt),
      };
    }
    return out;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function verifyPaymentProofAdmin(
  orderRef: string,
  proofStatus: PaymentProofRecord['status'],
  alsoMarkOrderVerified = false
): Promise<void> {
  const cleanRef = clip(orderRef.toUpperCase(), 32);
  const path = `payment_proofs/${cleanRef}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'payment_proofs', cleanRef), { status: proofStatus });
    if (alsoMarkOrderVerified) {
      batch.update(doc(db, 'orders', cleanRef), {
        status: 'Payment Verified',
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'order_lookups', cleanRef), {
        status: 'Payment Verified',
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// --- Customer Portal Profiles (/customer_profiles/{uid}) ---

export interface CustomerSavedVehicle {
  vehicle_id: string;
  selected_year: number;
  added_at: string;
}

export interface CustomerProfileRecord {
  uid: string;
  email: string;
  displayName?: string;
  saved_vehicles: CustomerSavedVehicle[];
  saved_order_refs: string[];
  default_suburb?: string;
  default_state?: string;
  default_postcode?: string;
  updated_at?: string;
}

export async function fetchCustomerProfile(uid: string): Promise<CustomerProfileRecord | null> {
  const path = `customer_profiles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'customer_profiles', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid: d.uid,
      email: d.email,
      displayName: d.displayName,
      saved_vehicles: Array.isArray(d.saved_vehicles) ? d.saved_vehicles : [],
      saved_order_refs: Array.isArray(d.saved_order_refs) ? d.saved_order_refs : [],
      default_suburb: d.default_suburb,
      default_state: d.default_state,
      default_postcode: d.default_postcode,
      updated_at: tsToIso(d.updatedAt),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveCustomerProfile(profile: {
  uid: string;
  email: string;
  displayName?: string;
  saved_vehicles: CustomerSavedVehicle[];
  saved_order_refs: string[];
  default_suburb?: string;
  default_state?: string;
  default_postcode?: string;
}): Promise<void> {
  const path = `customer_profiles/${profile.uid}`;
  const cleanVehicles = profile.saved_vehicles.slice(0, 12).map((v) => ({
    vehicle_id: clip(v.vehicle_id, 80),
    selected_year: Math.max(1980, Math.min(2035, Math.round(v.selected_year))),
    added_at: clip(v.added_at, 40),
  }));
  const cleanRefs = Array.from(
    new Set(
      profile.saved_order_refs
        .map((r) => r.trim().toUpperCase())
        .filter((r) => /^AASD-\d{8}-\d{4}$/.test(r))
    )
  ).slice(0, 50);

  const docData: Record<string, unknown> = {
    uid: clip(profile.uid, 128),
    email: clip(profile.email, 160),
    saved_vehicles: cleanVehicles,
    saved_order_refs: cleanRefs,
    updatedAt: serverTimestamp(),
  };
  if (profile.displayName?.trim()) docData.displayName = clip(profile.displayName, 100);
  if (profile.default_suburb?.trim()) docData.default_suburb = clip(profile.default_suburb, 80);
  if (profile.default_state && ['SA', 'QLD', 'NSW', 'VIC', 'WA', 'TAS', 'ACT', 'NT'].includes(profile.default_state)) {
    docData.default_state = profile.default_state;
  }
  if (profile.default_postcode && /^\d{4}$/.test(profile.default_postcode.trim())) {
    docData.default_postcode = profile.default_postcode.trim();
  }

  try {
    await setDoc(doc(db, 'customer_profiles', profile.uid), docData);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function attachOrderRefToCurrentCustomer(orderRef: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email || !user.emailVerified) return;
  const cleanRef = orderRef.trim().toUpperCase();
  if (!/^AASD-\d{8}-\d{4}$/.test(cleanRef)) return;
  try {
    const existing = await fetchCustomerProfile(user.uid);
    const nextRefs = Array.from(new Set([cleanRef, ...(existing?.saved_order_refs ?? [])])).slice(0, 50);
    await saveCustomerProfile({
      uid: user.uid,
      email: user.email,
      displayName: user.displayName ?? existing?.displayName,
      saved_vehicles: existing?.saved_vehicles ?? [],
      saved_order_refs: nextRefs,
      default_suburb: existing?.default_suburb,
      default_state: existing?.default_state,
      default_postcode: existing?.default_postcode,
    });
  } catch {
    // Non-blocking background sync
  }
}

