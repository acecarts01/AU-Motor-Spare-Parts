import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Boxes,
  Building2,
  Check,
  LogOut,
  Mail,
  MessageSquare,
  Package,
  Printer,
  RefreshCw,
  Reply,
  RotateCcw,
  Save,
  Search,
  Send,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { TaxInvoiceModal, type PrintableInvoiceData } from '../components/TaxInvoiceModal';
import { useStore } from '../context/StoreContext';
import { ALL_PRODUCTS } from '../data/catalog';
import { SITE_CONFIG } from '../data/siteConfig';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, signInAdminWithGoogle, signOutAdmin } from '../lib/firebase';
import { applySeoMetadata } from '../lib/seo';
import {
  checkIsVerifiedAdmin,
  deleteProductStockOverride,
  listEnquiriesAdmin,
  listOrdersAdmin,
  listPaymentProofsAdmin,
  listWholesaleAdmin,
  saveProductStockOverride,
  saveStorefrontSettings,
  updateEnquiryStatusAdmin,
  updateOrderAdmin,
  updateWholesaleStatusAdmin,
  verifyPaymentProofAdmin,
  type ContactEnquiryRecord,
  type PaymentProofRecord,
  type PersistedOrderRecord,
  type StorefrontSettings,
  type WholesaleApplicationRecord,
} from '../lib/storefrontDb';
import type { OrderRecord, Product } from '../types/catalog';

const ORDER_STATUSES: Array<OrderRecord['status'] | 'Cancelled'> = [
  'Awaiting Payment',
  'Payment Verified',
  'Picking at Burton SA Hub',
  'Dispatched via StarTrack',
  'Delivered',
  'Cancelled',
];

const STOCK_PAGE_SIZE = 25;

function normalizeAuWhatsApp(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('61')) return digits;
  if (digits.startsWith('0')) return `61${digits.slice(1)}`;
  return digits;
}

function buildMailtoHref(email: string, subject: string, body: string): string {
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function buildWhatsAppHref(phone: string, text: string): string | null {
  const num = normalizeAuWhatsApp(phone);
  if (num.length < 9) return null;
  return `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
}

function formatDateAu(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-AU', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function AdminPage() {
  const {
    storefrontSettings,
    reloadStorefrontSettings,
    stockOverrides,
    reloadStockOverrides,
    showToast,
  } = useStore();

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<
    'orders' | 'enquiries' | 'wholesale' | 'inventory' | 'settings'
  >('orders');
  const [loadingData, setLoadingData] = useState(false);

  const [orders, setOrders] = useState<PersistedOrderRecord[]>([]);
  const [enquiries, setEnquiries] = useState<ContactEnquiryRecord[]>([]);
  const [wholesaleApps, setWholesaleApps] = useState<WholesaleApplicationRecord[]>([]);
  const [paymentProofs, setPaymentProofs] = useState<Record<string, PaymentProofRecord>>({});
  const [verifyingProofRef, setVerifyingProofRef] = useState<string | null>(null);

  // Inline Order Edit State
  const [selectedOrderRef, setSelectedOrderRef] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState<OrderRecord['status'] | 'Cancelled'>('Awaiting Payment');
  const [editTracking, setEditTracking] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [savingOrder, setSavingOrder] = useState(false);
  const [invoiceToPrint, setInvoiceToPrint] = useState<PrintableInvoiceData | null>(null);

  // Enquiry Reply Composer State
  const [replyingTicketId, setReplyingTicketId] = useState<string | null>(null);
  const [enquiryReplyStatus, setEnquiryReplyStatus] =
    useState<ContactEnquiryRecord['status']>('Resolved');
  const [enquiryReplyText, setEnquiryReplyText] = useState('');
  const [savingEnquiryReply, setSavingEnquiryReply] = useState(false);

  // Wholesale Reply Composer State
  const [replyingAppRef, setReplyingAppRef] = useState<string | null>(null);
  const [wholesaleReplyStatus, setWholesaleReplyStatus] =
    useState<WholesaleApplicationRecord['status']>('Approved Trade');
  const [wholesaleReplyText, setWholesaleReplyText] = useState('');
  const [savingWholesaleReply, setSavingWholesaleReply] = useState(false);

  // Product Stock / Inventory Manager State
  const [stockSearch, setStockSearch] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'overrides' | 'out' | 'low'>('all');
  const [stockVisibleCount, setStockVisibleCount] = useState(STOCK_PAGE_SIZE);
  const [editingSku, setEditingSku] = useState<string | null>(null);
  const [draftInStock, setDraftInStock] = useState(true);
  const [draftQty, setDraftQty] = useState('12');
  const [draftPrice, setDraftPrice] = useState('');
  const [draftRestockNote, setDraftRestockNote] = useState('');
  const [savingStock, setSavingStock] = useState(false);

  // Store Settings Form State
  const [settingsDraft, setSettingsDraft] = useState<StorefrontSettings>(storefrontSettings);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setSettingsDraft(storefrontSettings);
  }, [storefrontSettings]);

  useEffect(() => {
    applySeoMetadata({
      title: 'Admin Operations & Reply Portal — AU AUTO SPARES DIRECT',
      description: 'Protected operations, reply desk, and live inventory dashboard for AUS AUTO SPARES PTY LTD.',
      canonicalPath: '/admin',
    });
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u && u.emailVerified) {
        try {
          const verified = await checkIsVerifiedAdmin();
          setIsAdmin(verified);
        } catch {
          setIsAdmin(false);
        }
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const loadAllAdminData = async () => {
    if (!isAdmin) return;
    setLoadingData(true);
    try {
      const [ordList, enqList, whList, proofMap] = await Promise.all([
        listOrdersAdmin(),
        listEnquiriesAdmin(),
        listWholesaleAdmin(),
        listPaymentProofsAdmin(),
        reloadStockOverrides(),
      ]);
      setOrders(ordList);
      setEnquiries(enqList);
      setWholesaleApps(whList);
      setPaymentProofs(proofMap);
    } catch (err) {
      showToast(err instanceof Error ? 'Failed to load Firestore records.' : 'Load error');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (authReady && isAdmin) {
      loadAllAdminData();
    }
  }, [authReady, isAdmin]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInAdminWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    }
  };

  const handleOpenOrderEditor = (order: PersistedOrderRecord) => {
    if (selectedOrderRef === order.order_ref) {
      setSelectedOrderRef(null);
      return;
    }
    setSelectedOrderRef(order.order_ref);
    setEditStatus(order.status);
    setEditTracking(order.courier_tracking ?? '');
    setEditNotes(order.admin_notes ?? '');
  };

  const handleSaveOrderUpdate = async (orderRef: string) => {
    setSavingOrder(true);
    try {
      await updateOrderAdmin(orderRef, {
        status: editStatus,
        courier_tracking: editTracking,
        admin_notes: editNotes,
      });
      showToast(`Updated ${orderRef} (${editStatus})`);
      setSelectedOrderRef(null);
      await loadAllAdminData();
    } catch {
      showToast('Failed to update order status.');
    } finally {
      setSavingOrder(false);
    }
  };

  const handleVerifyProof = async (orderRef: string) => {
    setVerifyingProofRef(orderRef);
    try {
      await verifyPaymentProofAdmin(orderRef, 'Verified', true);
      showToast(`Verified payment & updated ${orderRef} to Payment Verified`);
      await loadAllAdminData();
    } catch {
      showToast('Failed to verify payment proof.');
    } finally {
      setVerifyingProofRef(null);
    }
  };

  const handleOpenEnquiryReply = (enq: ContactEnquiryRecord) => {
    if (replyingTicketId === enq.ticket_id) {
      setReplyingTicketId(null);
      return;
    }
    setReplyingTicketId(enq.ticket_id);
    setEnquiryReplyStatus(enq.status === 'New' ? 'Resolved' : enq.status);
    setEnquiryReplyText(
      enq.admin_reply ??
        `Hi ${enq.name},\n\nThanks for contacting AUS AUTO SPARES PTY LTD (Burton SA). Regarding ${enq.vin_or_rego ? `VIN/Rego ${enq.vin_or_rego}` : enq.subject}:\n\n`
    );
  };

  const handleSaveEnquiryReply = async (ticketId: string) => {
    if (!enquiryReplyText.trim()) {
      showToast('Please enter a reply message before saving.');
      return;
    }
    setSavingEnquiryReply(true);
    try {
      await updateEnquiryStatusAdmin(ticketId, enquiryReplyStatus, enquiryReplyText.trim());
      showToast(`Reply saved to Firestore for ${ticketId}`);
      setReplyingTicketId(null);
      await loadAllAdminData();
    } catch {
      showToast('Failed to save enquiry reply.');
    } finally {
      setSavingEnquiryReply(false);
    }
  };

  const handleOpenWholesaleReply = (app: WholesaleApplicationRecord) => {
    if (replyingAppRef === app.application_ref) {
      setReplyingAppRef(null);
      return;
    }
    setReplyingAppRef(app.application_ref);
    setWholesaleReplyStatus(app.status === 'Pending Review' ? 'Approved Trade' : app.status);
    setWholesaleReplyText(
      app.admin_reply ??
        `Hi ${app.contact_name},\n\nThank you for applying for a trade account for ${app.business_name} (ABN ${app.abn}). We have reviewed your application and `
    );
  };

  const handleSaveWholesaleReply = async (appRef: string) => {
    if (!wholesaleReplyText.trim()) {
      showToast('Please enter a trade response before saving.');
      return;
    }
    setSavingWholesaleReply(true);
    try {
      await updateWholesaleStatusAdmin(appRef, wholesaleReplyStatus, wholesaleReplyText.trim());
      showToast(`Trade reply saved to Firestore for ${appRef}`);
      setReplyingAppRef(null);
      await loadAllAdminData();
    } catch {
      showToast('Failed to save trade reply.');
    } finally {
      setSavingWholesaleReply(false);
    }
  };

  const handleOpenStockEditor = (product: Product) => {
    if (editingSku === product.sku) {
      setEditingSku(null);
      return;
    }
    const existing = stockOverrides[product.sku];
    setEditingSku(product.sku);
    setDraftInStock(existing ? existing.in_stock : product.in_stock);
    setDraftQty(String(existing ? existing.stock_qty : product.in_stock ? 14 : 0));
    setDraftPrice(existing?.price_aud ? String(existing.price_aud) : String(product.price_aud));
    setDraftRestockNote(existing?.restock_note ?? '');
  };

  const handleSaveStockOverride = async (product: Product) => {
    const parsedQty = Math.max(0, Math.min(99999, Math.round(Number(draftQty) || 0)));
    const parsedPrice = Number(draftPrice);
    const hasCustomPrice =
      Number.isFinite(parsedPrice) &&
      parsedPrice > 0 &&
      Math.abs(parsedPrice - product.price_aud) >= 0.01;

    setSavingStock(true);
    try {
      await saveProductStockOverride({
        sku: product.sku,
        in_stock: draftInStock && parsedQty > 0,
        stock_qty: draftInStock ? parsedQty : 0,
        price_aud: hasCustomPrice ? parsedPrice : undefined,
        restock_note: draftRestockNote.trim() || undefined,
      });
      await reloadStockOverrides();
      showToast(`Saved live stock for ${product.sku} to Firestore`);
      setEditingSku(null);
    } catch {
      showToast('Failed to save product stock update.');
    } finally {
      setSavingStock(false);
    }
  };

  const handleResetStockOverride = async (sku: string) => {
    setSavingStock(true);
    try {
      await deleteProductStockOverride(sku);
      await reloadStockOverrides();
      showToast(`Restored default catalog stock for ${sku}`);
      setEditingSku(null);
    } catch {
      showToast('Failed to reset stock override.');
    } finally {
      setSavingStock(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await saveStorefrontSettings(settingsDraft);
      await reloadStorefrontSettings();
      showToast('Storefront contact, bank & crypto settings saved live');
    } catch {
      showToast('Failed to save Store Settings. Check field formats.');
    } finally {
      setSavingSettings(false);
    }
  };

  const stats = useMemo(() => {
    const totalRevenue = orders
      .filter((o) => (o.status as string) !== 'Cancelled')
      .reduce((sum, o) => sum + o.total_aud, 0);
    const awaitingPayment = orders.filter((o) => o.status === 'Awaiting Payment').length;
    const openEnquiries = enquiries.filter((e) => e.status !== 'Resolved').length;
    const pendingTrade = wholesaleApps.filter((w) => w.status === 'Pending Review').length;
    const overrideList = Object.values(stockOverrides);
    const outOfStockCount = overrideList.filter((s) => !s.in_stock || s.stock_qty === 0).length;
    return {
      totalRevenue,
      awaitingPayment,
      openEnquiries,
      pendingTrade,
      overrideCount: overrideList.length,
      outOfStockCount,
    };
  }, [orders, enquiries, wholesaleApps, stockOverrides]);

  const filteredStockProducts = useMemo(() => {
    const q = stockSearch.trim().toLowerCase();
    return ALL_PRODUCTS.filter((p) => {
      const ov = stockOverrides[p.sku];
      if (stockFilter === 'overrides' && !ov) return false;
      if (stockFilter === 'out') {
        const effInStock = ov ? ov.in_stock && ov.stock_qty > 0 : p.in_stock;
        if (effInStock) return false;
      }
      if (stockFilter === 'low') {
        if (!ov || !ov.in_stock || ov.stock_qty <= 0 || ov.stock_qty > 5) return false;
      }
      if (!q) return true;
      return (
        p.sku.toLowerCase().includes(q) ||
        p.part_name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.oem_number.toLowerCase().includes(q)
      );
    });
  }, [stockSearch, stockFilter, stockOverrides]);

  if (!authReady) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center text-sm text-slate-500">
        Verifying administrator session...
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
        <div className="border border-slate-200 bg-white p-8">
          <div className="flex items-center gap-2.5 text-amber-800">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-wide">
              Protected Operations &amp; Reply Portal
            </span>
          </div>
          <h1 className="mt-3 font-display text-2xl font-bold text-slate-900">
            AUS AUTO SPARES Admin Sign-In
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Sign in with your verified Google administrator account to manage persistent orders, customer replies, trade applications, live 520-SKU stock counts, and bank/crypto payment settings.
          </p>

          {user && !isAdmin && (
            <div className="mt-4 rounded-sm border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
              Signed in as <strong className="font-mono">{user.email}</strong>, which does not hold verified admin privileges (primary owner:{' '}
              <span className="font-mono">{BOOTSTRAPPED_ADMIN_EMAIL}</span>).
            </div>
          )}

          {authError && (
            <div className="mt-4 rounded-sm border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              {authError}
            </div>
          )}

          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              onClick={handleSignIn}
              className="h-11 w-full rounded-sm bg-amber-600 text-sm font-semibold text-white transition-colors hover:bg-amber-700"
            >
              Sign in with Google
            </button>
            {user && (
              <button
                type="button"
                onClick={() => signOutAdmin()}
                className="h-10 w-full rounded-sm border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Sign Out ({user.email})
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Bar */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-amber-800">{SITE_CONFIG.legalEntity}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{user.email}</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            Operations, Reply Desk &amp; Live Stock Portal
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadAllAdminData}
            disabled={loadingData}
            className="inline-flex h-10 items-center gap-1.5 rounded-sm border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:border-slate-900"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            <span>Refresh Sync</span>
          </button>
          <button
            type="button"
            onClick={() => signOutAdmin()}
            className="inline-flex h-10 items-center gap-1.5 rounded-sm border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:border-rose-600 hover:text-rose-700"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Persisted Orders</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {orders.length}
          </div>
          <div className="mt-0.5 text-xs text-amber-800">
            {stats.awaitingPayment} awaiting payment · ${stats.totalRevenue.toFixed(0)} AUD
          </div>
        </div>
        <div className="border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Open Customer Enquiries</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {stats.openEnquiries}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">{enquiries.length} total tickets</div>
        </div>
        <div className="border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Pending Trade ABNs</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {stats.pendingTrade}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">{wholesaleApps.length} applications</div>
        </div>
        <div className="border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Live Stock Overrides</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {stats.overrideCount}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            {stats.outOfStockCount} marked out of stock · 520 SKUs
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="mt-6 flex flex-wrap gap-1.5 border-b border-slate-200 pb-4">
        {[
          { id: 'orders', label: `Orders (${orders.length})`, icon: Package },
          { id: 'enquiries', label: `Enquiries & Replies (${enquiries.length})`, icon: Mail },
          { id: 'wholesale', label: `Wholesale & Replies (${wholesaleApps.length})`, icon: Building2 },
          { id: 'inventory', label: `Product Stock (${ALL_PRODUCTS.length})`, icon: Boxes },
          { id: 'settings', label: 'Store Settings', icon: Settings },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`inline-flex h-10 items-center gap-2 rounded-sm border px-4 text-xs font-semibold transition-colors ${
                active
                  ? 'border-amber-700 bg-amber-500 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: ORDERS */}
      {activeTab === 'orders' && (
        <div className="mt-6">
          {orders.length === 0 ? (
            <div className="border border-slate-200 bg-slate-50 p-10 text-center text-sm text-slate-600">
              No persisted customer orders in Firestore yet. Place a test order from the storefront checkout drawer and it will appear here immediately.
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((ord) => {
                const isEditing = selectedOrderRef === ord.order_ref;
                const orderStatusMsg = `Hi ${ord.customer_name}, update on your AU AUTO SPARES DIRECT order ${ord.order_ref}: Status is "${ord.status}"${ord.courier_tracking ? ` (Tracking: ${ord.courier_tracking})` : ''}. Total: $${ord.total_aud.toFixed(2)} AUD. Thanks — AUS AUTO SPARES PTY LTD (Burton SA).`;
                const waOrderHref = buildWhatsAppHref(ord.customer_phone, orderStatusMsg);
                const mailOrderHref = buildMailtoHref(
                  ord.customer_email,
                  `Order Update ${ord.order_ref} — ${ord.status} | AU AUTO SPARES DIRECT`,
                  orderStatusMsg
                );

                return (
                  <div key={ord.order_ref} className="border border-slate-200 bg-white p-5">
                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono text-sm font-bold text-slate-900">
                            {ord.order_ref}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-amber-800">{ord.status}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-slate-500">{ord.payment_method}</span>
                          {ord.has_dangerous_goods && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-amber-800">ADG 7.8 Road Freight</span>
                            </>
                          )}
                        </div>
                        <div className="mt-1 text-xs text-slate-600">
                          <strong>{ord.customer_name}</strong> ({ord.customer_email} · {ord.customer_phone}) —{' '}
                          {ord.shipping_address}, {ord.suburb} {ord.state} {ord.postcode}
                        </div>
                        {ord.courier_tracking && (
                          <div className="mt-1 font-mono text-xs text-emerald-700">
                            Tracking: {ord.courier_tracking}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <div className="mr-2 text-right font-mono">
                          <div className="text-base font-bold text-slate-900 tabular-nums">
                            ${ord.total_aud.toFixed(2)} AUD
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {ord.items.reduce((a, b) => a + b.quantity, 0)} items
                          </div>
                        </div>

                        <a
                          href={mailOrderHref}
                          className="inline-flex h-9 items-center gap-1.5 rounded border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:border-slate-900"
                        >
                          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Email</span>
                        </a>

                        {waOrderHref && (
                          <a
                            href={waOrderHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-9 items-center gap-1.5 rounded border border-emerald-300 bg-emerald-50 px-3 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                          >
                            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>WhatsApp</span>
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            setInvoiceToPrint({
                              order_ref: ord.order_ref,
                              created_at: ord.created_at,
                              status: ord.status,
                              payment_method: ord.payment_method,
                              customer_name: ord.customer_name,
                              customer_email: ord.customer_email,
                              customer_phone: ord.customer_phone,
                              shipping_address: ord.shipping_address,
                              destination: `${ord.suburb}, ${ord.state} ${ord.postcode}`,
                              vehicle_summary: ord.vehicle_summary,
                              items: ord.items,
                              subtotal_aud: ord.subtotal_aud,
                              crypto_discount_aud: ord.crypto_discount_aud,
                              shipping_aud: ord.shipping_aud,
                              gst_included_aud: ord.gst_included_aud,
                              total_aud: ord.total_aud,
                              has_dangerous_goods: ord.has_dangerous_goods,
                              courier_tracking: ord.courier_tracking,
                            })
                          }
                          className="inline-flex h-9 items-center gap-1.5 rounded border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:border-slate-900"
                        >
                          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Tax Invoice</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenOrderEditor(ord)}
                          className="h-9 rounded bg-amber-600 px-3.5 text-xs font-semibold text-white hover:bg-amber-700"
                        >
                          {isEditing ? 'Close' : 'Manage'}
                        </button>
                      </div>
                    </div>

                    {paymentProofs[ord.order_ref] && (
                      <div className="mt-3.5 flex flex-col justify-between gap-3 rounded-sm border border-amber-200 bg-amber-50/70 p-3.5 text-xs sm:flex-row sm:items-center">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-slate-900">
                              Payment Proof Submitted ({paymentProofs[ord.order_ref].status})
                            </span>
                            <span className="font-mono text-amber-900">
                              {paymentProofs[ord.order_ref].amount_sent}
                            </span>
                          </div>
                          <div className="mt-1 break-all font-mono text-[11px] text-slate-700">
                            Ref / TXID: {paymentProofs[ord.order_ref].reference_code}
                            {paymentProofs[ord.order_ref].sender_label
                              ? ` · From: ${paymentProofs[ord.order_ref].sender_label}`
                              : ''}
                          </div>
                          {paymentProofs[ord.order_ref].notes && (
                            <div className="mt-0.5 text-[11px] text-slate-600">
                              Note: {paymentProofs[ord.order_ref].notes}
                            </div>
                          )}
                        </div>
                        {paymentProofs[ord.order_ref].status !== 'Verified' && (
                          <button
                            type="button"
                            disabled={verifyingProofRef === ord.order_ref}
                            onClick={() => handleVerifyProof(ord.order_ref)}
                            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {verifyingProofRef === ord.order_ref
                                ? 'Verifying...'
                                : 'Approve & Mark Payment Verified'}
                            </span>
                          </button>
                        )}
                      </div>
                    )}

                    {isEditing && (
                      <div className="mt-4 border-t border-slate-200 pt-4">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                          <div>
                            <label className="mb-1 block text-xs font-medium text-slate-700">
                              Fulfilment Status
                            </label>
                            <select
                              value={editStatus}
                              onChange={(e) =>
                                setEditStatus(e.target.value as OrderRecord['status'] | 'Cancelled')
                              }
                              className="h-10 w-full rounded-sm border border-slate-300 bg-white px-3 text-xs"
                            >
                              {ORDER_STATUSES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-medium text-slate-700">
                              StarTrack / TNT / AusPost Connote
                            </label>
                            <input
                              type="text"
                              value={editTracking}
                              onChange={(e) => setEditTracking(e.target.value)}
                              placeholder="e.g., ST-SA-88421094AU"
                              className="h-10 w-full rounded-sm border border-slate-300 px-3 font-mono text-xs"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-medium text-slate-700">
                              Internal Staff Notes (Private)
                            </label>
                            <input
                              type="text"
                              value={editNotes}
                              onChange={(e) => setEditNotes(e.target.value)}
                              placeholder="e.g., OSKO cleared, packed pallet #4"
                              className="h-10 w-full rounded-sm border border-slate-300 px-3 text-xs"
                            />
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                          <div className="text-xs text-slate-500">
                            Items: {ord.items.map((i) => `${i.quantity}x ${i.sku}`).join(', ')}
                          </div>
                          <button
                            type="button"
                            disabled={savingOrder}
                            onClick={() => handleSaveOrderUpdate(ord.order_ref)}
                            className="inline-flex h-9 items-center gap-1.5 rounded bg-amber-500 px-4 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>{savingOrder ? 'Syncing...' : 'Save & Update Tracking'}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ENQUIRIES & REPLY DESK */}
      {activeTab === 'enquiries' && (
        <div className="mt-6 space-y-4">
          {enquiries.length === 0 ? (
            <div className="border border-slate-200 bg-slate-50 p-10 text-center text-sm text-slate-600">
              No VIN or parts enquiries submitted yet. Customer messages from Contact or Parts Desk persist here.
            </div>
          ) : (
            enquiries.map((enq) => {
              const isReplying = replyingTicketId === enq.ticket_id;
              const emailBody =
                enq.admin_reply ||
                `Hi ${enq.name}, thanks for contacting AU AUTO SPARES DIRECT regarding ticket ${enq.ticket_id}.`;
              const mailHref = buildMailtoHref(
                enq.email,
                `Re: [${enq.ticket_id}] ${enq.subject} — AU AUTO SPARES DIRECT`,
                emailBody
              );
              const waHref = enq.phone
                ? buildWhatsAppHref(
                    enq.phone,
                    `Hi ${enq.name}, regarding your AU AUTO SPARES DIRECT enquiry (${enq.ticket_id}): ${emailBody}`
                  )
                : null;

              return (
                <div key={enq.ticket_id} className="border border-slate-200 bg-white p-5 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-slate-900">
                          {enq.ticket_id}
                        </span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-semibold text-slate-900">{enq.subject}</span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span
                          className={`font-semibold ${
                            enq.status === 'Resolved'
                              ? 'text-emerald-700'
                              : enq.status === 'In Progress'
                                ? 'text-amber-800'
                                : 'text-amber-700'
                          }`}
                        >
                          {enq.status}
                        </span>
                      </div>
                      <div className="mt-1 text-slate-600">
                        {enq.name} · <span className="font-mono">{enq.email}</span>
                        {enq.phone ? ` · ${enq.phone}` : ''}
                        {enq.created_at ? ` · ${formatDateAu(enq.created_at)}` : ''}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label={`Status for ${enq.ticket_id}`}
                        value={enq.status}
                        onChange={async (e) => {
                          const next = e.target.value as ContactEnquiryRecord['status'];
                          await updateEnquiryStatusAdmin(enq.ticket_id, next);
                          showToast(`${enq.ticket_id} marked ${next}`);
                          loadAllAdminData();
                        }}
                        className="h-9 rounded border border-slate-300 bg-white px-2.5 text-xs font-semibold"
                      >
                        <option value="New">New</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                      </select>

                      <a
                        href={mailHref}
                        className="inline-flex h-9 items-center gap-1.5 rounded border border-slate-300 px-3 font-semibold text-slate-700 hover:border-slate-900"
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Email Customer</span>
                      </a>

                      {waHref && (
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-9 items-center gap-1.5 rounded border border-emerald-300 bg-emerald-50 px-3 font-semibold text-emerald-800 hover:bg-emerald-100"
                        >
                          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>WhatsApp</span>
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => handleOpenEnquiryReply(enq)}
                        className="inline-flex h-9 items-center gap-1.5 rounded bg-amber-600 px-3.5 font-semibold text-white hover:bg-amber-700"
                      >
                        <Reply className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isReplying ? 'Close Reply' : enq.admin_reply ? 'Edit Reply' : 'Write Reply'}</span>
                      </button>
                    </div>
                  </div>

                  {(enq.vin_or_rego || enq.vehicle) && (
                    <div className="mt-2 font-mono text-amber-800">
                      {enq.vin_or_rego ? `VIN/Rego: ${enq.vin_or_rego}` : ''}{' '}
                      {enq.vehicle ? `· Vehicle: ${enq.vehicle}` : ''}
                    </div>
                  )}

                  <p className="mt-2.5 leading-relaxed text-slate-700">{enq.message}</p>

                  {/* Saved Persisted Admin Reply */}
                  {enq.admin_reply && !isReplying && (
                    <div className="mt-4 rounded-sm border border-slate-200 bg-slate-50 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-slate-600">
                        <span>Saved Parts Desk Reply ({enq.replied_by ?? 'Admin'})</span>
                        {enq.replied_at && <span className="font-mono">{formatDateAu(enq.replied_at)}</span>}
                      </div>
                      <p className="mt-1.5 whitespace-pre-wrap leading-relaxed text-slate-800">
                        {enq.admin_reply}
                      </p>
                    </div>
                  )}

                  {/* Inline Reply Composer */}
                  {isReplying && (
                    <div className="mt-4 border-t border-slate-200 pt-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label
                          htmlFor={`reply-${enq.ticket_id}`}
                          className="text-xs font-semibold text-slate-900"
                        >
                          Official Response (Persisted to Firestore)
                        </label>
                        <select
                          value={enquiryReplyStatus}
                          onChange={(e) =>
                            setEnquiryReplyStatus(e.target.value as ContactEnquiryRecord['status'])
                          }
                          className="h-8 rounded border border-slate-300 bg-white px-2.5 text-xs font-semibold"
                        >
                          <option value="In Progress">Set Status: In Progress</option>
                          <option value="Resolved">Set Status: Resolved</option>
                          <option value="New">Keep Status: New</option>
                        </select>
                      </div>
                      <textarea
                        id={`reply-${enq.ticket_id}`}
                        rows={4}
                        value={enquiryReplyText}
                        onChange={(e) => setEnquiryReplyText(e.target.value)}
                        placeholder="Write confirmed SKU recommendations, fitment notes, or dispatch details..."
                        className="mt-2 w-full rounded-sm border border-slate-300 p-3 text-xs text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                      />
                      <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                        <a
                          href={buildMailtoHref(
                            enq.email,
                            `Re: [${enq.ticket_id}] ${enq.subject} — AU AUTO SPARES DIRECT`,
                            enquiryReplyText
                          )}
                          className="inline-flex h-9 items-center gap-1.5 rounded border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:border-slate-900"
                        >
                          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Open Draft in Email</span>
                        </a>
                        <button
                          type="button"
                          disabled={savingEnquiryReply}
                          onClick={() => handleSaveEnquiryReply(enq.ticket_id)}
                          className="inline-flex h-9 items-center gap-1.5 rounded bg-amber-500 px-4 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{savingEnquiryReply ? 'Saving...' : 'Save Reply to Firestore'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 3: WHOLESALE & TRADE REPLIES */}
      {activeTab === 'wholesale' && (
        <div className="mt-6 space-y-4">
          {wholesaleApps.length === 0 ? (
            <div className="border border-slate-200 bg-slate-50 p-10 text-center text-sm text-slate-600">
              No wholesale trade account applications submitted yet.
            </div>
          ) : (
            wholesaleApps.map((app) => {
              const isReplying = replyingAppRef === app.application_ref;
              const tradeBody =
                app.admin_reply ||
                `Hi ${app.contact_name}, update regarding your AUS AUTO SPARES PTY LTD trade application ${app.application_ref} for ${app.business_name} (ABN ${app.abn}).`;
              const mailHref = buildMailtoHref(
                app.email,
                `Trade Account ${app.application_ref} (${app.status}) — AUS AUTO SPARES PTY LTD`,
                tradeBody
              );
              const waHref = buildWhatsAppHref(app.phone, tradeBody);

              return (
                <div key={app.application_ref} className="border border-slate-200 bg-white p-5 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-slate-900">
                          {app.application_ref}
                        </span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-semibold text-slate-900">{app.business_name}</span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono text-amber-800">ABN {app.abn}</span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span>{app.state}</span>
                      </div>
                      <div className="mt-1 text-slate-600">
                        Contact: {app.contact_name} · <span className="font-mono">{app.email}</span> · {app.phone}
                        {app.workshop_type ? ` · ${app.workshop_type}` : ''}
                        {app.monthly_spend ? ` · Spend: ${app.monthly_spend}` : ''}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label={`Status for ${app.application_ref}`}
                        value={app.status}
                        onChange={async (e) => {
                          const next = e.target.value as WholesaleApplicationRecord['status'];
                          await updateWholesaleStatusAdmin(app.application_ref, next);
                          showToast(`${app.application_ref} marked ${next}`);
                          loadAllAdminData();
                        }}
                        className="h-9 rounded border border-slate-300 bg-white px-2.5 text-xs font-semibold"
                      >
                        <option value="Pending Review">Pending Review</option>
                        <option value="Approved Trade">Approved Trade</option>
                        <option value="Declined">Declined</option>
                      </select>

                      <a
                        href={mailHref}
                        className="inline-flex h-9 items-center gap-1.5 rounded border border-slate-300 px-3 font-semibold text-slate-700 hover:border-slate-900"
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Email Applicant</span>
                      </a>

                      {waHref && (
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-9 items-center gap-1.5 rounded border border-emerald-300 bg-emerald-50 px-3 font-semibold text-emerald-800 hover:bg-emerald-100"
                        >
                          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>WhatsApp</span>
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => handleOpenWholesaleReply(app)}
                        className="inline-flex h-9 items-center gap-1.5 rounded bg-amber-600 px-3.5 font-semibold text-white hover:bg-amber-700"
                      >
                        <Reply className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isReplying ? 'Close Reply' : app.admin_reply ? 'Edit Reply' : 'Reply'}</span>
                      </button>
                    </div>
                  </div>

                  {app.notes && <p className="mt-2.5 text-slate-700">{app.notes}</p>}

                  {app.admin_reply && !isReplying && (
                    <div className="mt-4 rounded-sm border border-slate-200 bg-slate-50 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-slate-600">
                        <span>Saved Trade Desk Reply ({app.replied_by ?? 'Admin'})</span>
                        {app.replied_at && <span className="font-mono">{formatDateAu(app.replied_at)}</span>}
                      </div>
                      <p className="mt-1.5 whitespace-pre-wrap leading-relaxed text-slate-800">
                        {app.admin_reply}
                      </p>
                    </div>
                  )}

                  {isReplying && (
                    <div className="mt-4 border-t border-slate-200 pt-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label
                          htmlFor={`trade-reply-${app.application_ref}`}
                          className="text-xs font-semibold text-slate-900"
                        >
                          Trade Account Decision &amp; Response (Persisted to Firestore)
                        </label>
                        <select
                          value={wholesaleReplyStatus}
                          onChange={(e) =>
                            setWholesaleReplyStatus(
                              e.target.value as WholesaleApplicationRecord['status']
                            )
                          }
                          className="h-8 rounded border border-slate-300 bg-white px-2.5 text-xs font-semibold"
                        >
                          <option value="Approved Trade">Set Status: Approved Trade</option>
                          <option value="Pending Review">Keep Status: Pending Review</option>
                          <option value="Declined">Set Status: Declined</option>
                        </select>
                      </div>
                      <textarea
                        id={`trade-reply-${app.application_ref}`}
                        rows={4}
                        value={wholesaleReplyText}
                        onChange={(e) => setWholesaleReplyText(e.target.value)}
                        placeholder="Include trade discount tier, Burton SA dispatch cut-offs, or ABN verification notes..."
                        className="mt-2 w-full rounded-sm border border-slate-300 p-3 text-xs text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                      />
                      <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                        <a
                          href={buildMailtoHref(
                            app.email,
                            `Trade Account ${app.application_ref} (${wholesaleReplyStatus}) — AUS AUTO SPARES PTY LTD`,
                            wholesaleReplyText
                          )}
                          className="inline-flex h-9 items-center gap-1.5 rounded border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:border-slate-900"
                        >
                          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Open Draft in Email</span>
                        </a>
                        <button
                          type="button"
                          disabled={savingWholesaleReply}
                          onClick={() => handleSaveWholesaleReply(app.application_ref)}
                          className="inline-flex h-9 items-center gap-1.5 rounded bg-amber-500 px-4 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{savingWholesaleReply ? 'Saving...' : 'Save Trade Reply'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 4: LIVE PRODUCT STOCK & INVENTORY (520 SKUs) */}
      {activeTab === 'inventory' && (
        <div className="mt-6">
          <div className="flex flex-col justify-between gap-3 border border-slate-200 bg-slate-50 p-4 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={stockSearch}
                onChange={(e) => {
                  setStockSearch(e.target.value);
                  setStockVisibleCount(STOCK_PAGE_SIZE);
                }}
                placeholder="Search any of 520 SKUs by SKU code, OEM number, part name, or brand..."
                className="h-10 w-full rounded-sm border border-slate-300 bg-white pl-9 pr-3 text-xs text-slate-900 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all', label: `All (${ALL_PRODUCTS.length})` },
                { id: 'overrides', label: `Saved Overrides (${stats.overrideCount})` },
                { id: 'out', label: `Out of Stock (${stats.outOfStockCount})` },
                { id: 'low', label: 'Low Stock (1–5)' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setStockFilter(f.id as typeof stockFilter);
                    setStockVisibleCount(STOCK_PAGE_SIZE);
                  }}
                  className={`h-9 rounded-sm border px-3 text-xs font-semibold transition-colors ${
                    stockFilter === f.id
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:border-slate-500'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <p className="mt-3 text-xs text-slate-500">
            Stock status, live quantity, price overrides, and restock ETAs saved here persist to Firestore (<span className="font-mono">/product_stock/&#123;sku&#125;</span>) and immediately update the storefront catalog and checkout validation.
          </p>

          <div className="mt-4 space-y-2.5">
            {filteredStockProducts.length === 0 ? (
              <div className="border border-slate-200 bg-white p-8 text-center text-xs text-slate-600">
                No products match your current inventory filter.
              </div>
            ) : (
              filteredStockProducts.slice(0, stockVisibleCount).map((product) => {
                const ov = stockOverrides[product.sku];
                const isEditing = editingSku === product.sku;
                const effInStock = ov ? ov.in_stock && ov.stock_qty > 0 : product.in_stock;
                const effPrice = ov?.price_aud ?? product.price_aud;

                return (
                  <div key={product.sku} className="border border-slate-200 bg-white p-4 text-xs">
                    <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-slate-900">{product.sku}</span>
                          <span className="text-slate-300" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-semibold text-slate-700">{product.brand}</span>
                          <span className="text-slate-300" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-mono text-slate-500">OEM {product.oem_number}</span>
                          {ov && (
                            <>
                              <span className="text-slate-300" aria-hidden="true">
                                ·
                              </span>
                              <span className="font-semibold text-amber-800">Firestore Synced</span>
                            </>
                          )}
                        </div>
                        <div className="mt-1 font-medium text-slate-900">{product.part_name}</div>
                        {ov?.restock_note && (
                          <div className="mt-0.5 text-[11px] text-amber-800">
                            Restock note: {ov.restock_note}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-4">
                        <div className="text-right font-mono tabular-nums">
                          <div className="font-bold text-slate-900">${effPrice.toFixed(2)} AUD</div>
                          <div
                            className={`text-[11px] font-semibold ${
                              effInStock ? 'text-emerald-700' : 'text-rose-700'
                            }`}
                          >
                            {effInStock
                              ? ov
                                ? `In Stock (${ov.stock_qty} units)`
                                : 'In Stock (Default)'
                              : 'Out of Stock'}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleOpenStockEditor(product)}
                          className="h-9 rounded bg-amber-600 px-3.5 text-xs font-semibold text-white hover:bg-amber-700"
                        >
                          {isEditing ? 'Close' : 'Update Stock'}
                        </button>
                      </div>
                    </div>

                    {isEditing && (
                      <div className="mt-4 border-t border-slate-200 pt-4">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                          <div>
                            <label className="mb-1 block text-xs font-medium text-slate-700">
                              Availability
                            </label>
                            <select
                              value={draftInStock ? 'in' : 'out'}
                              onChange={(e) => {
                                const inStk = e.target.value === 'in';
                                setDraftInStock(inStk);
                                if (!inStk) setDraftQty('0');
                                else if (Number(draftQty) <= 0) setDraftQty('10');
                              }}
                              className="h-10 w-full rounded-sm border border-slate-300 bg-white px-3 text-xs"
                            >
                              <option value="in">In Stock — Ready to Dispatch</option>
                              <option value="out">Out of Stock — Block Cart Add</option>
                            </select>
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-medium text-slate-700">
                              Burton SA Hub Qty
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={99999}
                              value={draftQty}
                              onChange={(e) => setDraftQty(e.target.value)}
                              className="h-10 w-full rounded-sm border border-slate-300 px-3 font-mono text-xs tabular-nums"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-medium text-slate-700">
                              Live Price AUD (Default ${product.price_aud.toFixed(2)})
                            </label>
                            <input
                              type="number"
                              step="0.01"
                              min={1}
                              max={100000}
                              value={draftPrice}
                              onChange={(e) => setDraftPrice(e.target.value)}
                              className="h-10 w-full rounded-sm border border-slate-300 px-3 font-mono text-xs tabular-nums"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-medium text-slate-700">
                              Restock / Warehouse Note
                            </label>
                            <input
                              type="text"
                              value={draftRestockNote}
                              onChange={(e) => setDraftRestockNote(e.target.value)}
                              placeholder="e.g., Restocking Friday from Adelaide supplier"
                              className="h-10 w-full rounded-sm border border-slate-300 px-3 text-xs"
                            />
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                          {ov ? (
                            <button
                              type="button"
                              disabled={savingStock}
                              onClick={() => handleResetStockOverride(product.sku)}
                              className="inline-flex h-9 items-center gap-1.5 rounded border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-rose-600 hover:text-rose-700"
                            >
                              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Reset to Catalog Default</span>
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-500">
                              Currently using default catalog availability.
                            </span>
                          )}

                          <button
                            type="button"
                            disabled={savingStock}
                            onClick={() => handleSaveStockOverride(product)}
                            className="inline-flex h-9 items-center gap-1.5 rounded bg-amber-500 px-4 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
                          >
                            <Save className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{savingStock ? 'Saving Stock...' : 'Save Live Stock'}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {stockVisibleCount < filteredStockProducts.length && (
            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={() => setStockVisibleCount((n) => n + STOCK_PAGE_SIZE)}
                className="h-10 rounded-sm border border-slate-900 bg-white px-5 text-xs font-semibold text-slate-900 hover:bg-slate-900 hover:text-white"
              >
                Load More SKUs ({filteredStockProducts.length - stockVisibleCount} remaining)
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: LIVE STORE SETTINGS */}
      {activeTab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="mt-6 max-w-3xl space-y-6 border border-slate-200 bg-white p-6">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Live Storefront Contact, Bank EFT &amp; Crypto Wallet Settings
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Changes saved here persist to Firestore and immediately update the live Checkout Drawer, Printable GST Tax Invoices, Parts Desk WhatsApp links, and Footer.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Sales Email</label>
              <input
                type="email"
                required
                value={settingsDraft.salesEmail}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, salesEmail: e.target.value })}
                className="h-10 w-full rounded-sm border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Support Email</label>
              <input
                type="email"
                required
                value={settingsDraft.supportEmail}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, supportEmail: e.target.value })}
                className="h-10 w-full rounded-sm border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Business Phone</label>
              <input
                type="text"
                required
                value={settingsDraft.phoneDisplay}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, phoneDisplay: e.target.value })}
                className="h-10 w-full rounded-sm border border-slate-300 px-3 font-mono text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">WhatsApp Number (with +61)</label>
              <input
                type="text"
                required
                value={settingsDraft.whatsappNumber}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, whatsappNumber: e.target.value })}
                className="h-10 w-full rounded-sm border border-slate-300 px-3 font-mono text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">Operating Hours</label>
              <input
                type="text"
                required
                value={settingsDraft.businessHours}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, businessHours: e.target.value })}
                className="h-10 w-full rounded-sm border border-slate-300 px-3 text-sm"
              />
            </div>
          </div>

          <div className="border-t border-slate-200 pt-5">
            <h3 className="text-sm font-semibold text-slate-900">Australian Bank Transfer (EFT / PayID / OSKO)</h3>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Account Name</label>
                <input
                  type="text"
                  required
                  value={settingsDraft.eftAccountName}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, eftAccountName: e.target.value })}
                  className="h-10 w-full rounded-sm border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">PayID / OSKO Identifier</label>
                <input
                  type="text"
                  required
                  value={settingsDraft.eftPayId}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, eftPayId: e.target.value })}
                  className="h-10 w-full rounded-sm border border-slate-300 px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">BSB</label>
                <input
                  type="text"
                  required
                  value={settingsDraft.eftBsb}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, eftBsb: e.target.value })}
                  className="h-10 w-full rounded-sm border border-slate-300 px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Account Number</label>
                <input
                  type="text"
                  required
                  value={settingsDraft.eftAccountNumber}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, eftAccountNumber: e.target.value })}
                  className="h-10 w-full rounded-sm border border-slate-300 px-3 font-mono text-sm"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-5">
            <h3 className="text-sm font-semibold text-slate-900">Cryptocurrency Wallets (5% Discount Checkout)</h3>
            <div className="mt-3 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Bitcoin (BTC) Mainnet Address</label>
                <input
                  type="text"
                  required
                  value={settingsDraft.btcWallet}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, btcWallet: e.target.value })}
                  className="h-10 w-full rounded-sm border border-slate-300 px-3 font-mono text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">USDT (TRC20 — Tron Network)</label>
                <input
                  type="text"
                  required
                  value={settingsDraft.usdtTrc20Wallet}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, usdtTrc20Wallet: e.target.value })}
                  className="h-10 w-full rounded-sm border border-slate-300 px-3 font-mono text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">USDT (ERC20 — Ethereum Network)</label>
                <input
                  type="text"
                  required
                  value={settingsDraft.usdtErc20Wallet}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, usdtErc20Wallet: e.target.value })}
                  className="h-10 w-full rounded-sm border border-slate-300 px-3 font-mono text-xs"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 pt-4">
            <span className="text-xs text-slate-500">
              {storefrontSettings.updatedBy
                ? `Last saved by ${storefrontSettings.updatedBy}`
                : 'Using default launch placeholders'}
            </span>
            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex h-11 items-center gap-2 rounded-sm bg-amber-500 px-6 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{savingSettings ? 'Saving Live Settings...' : 'Save Live Store Settings'}</span>
            </button>
          </div>
        </form>
      )}

      {invoiceToPrint && (
        <TaxInvoiceModal invoice={invoiceToPrint} onClose={() => setInvoiceToPrint(null)} />
      )}
    </div>
  );
}
