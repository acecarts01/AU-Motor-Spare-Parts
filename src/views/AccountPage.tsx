import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Car,
  Check,
  LogOut,
  MapPin,
  Package,
  Plus,
  Printer,
  RefreshCw,
  ShoppingBag,
  Trash2,
  UserCircle2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { TaxInvoiceModal, type PrintableInvoiceData } from '../components/TaxInvoiceModal';
import { useStore } from '../context/StoreContext';
import { SITE_CONFIG } from '../data/siteConfig';
import { formatVehicleLabel, VEHICLE_BY_ID, VEHICLES } from '../data/vehicles';
import { auth, signInAdminWithGoogle, signOutAdmin } from '../lib/firebase';
import { applySeoMetadata } from '../lib/seo';
import {
  fetchCustomerProfile,
  lookupOrderInFirestore,
  saveCustomerProfile,
  type CustomerProfileRecord,
  type CustomerSavedVehicle,
  type PublicOrderLookup,
} from '../lib/storefrontDb';

const AU_STATES = ['SA', 'QLD', 'NSW', 'VIC', 'WA', 'TAS', 'ACT', 'NT'] as const;

export function AccountPage() {
  const {
    garage,
    activeVehicle,
    selectVehicle,
    addMultipleToCart,
    navigate,
    showToast,
  } = useStore();

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [profile, setProfile] = useState<CustomerProfileRecord | null>(null);
  const [orders, setOrders] = useState<PublicOrderLookup[]>([]);
  const [invoiceToPrint, setInvoiceToPrint] = useState<PrintableInvoiceData | null>(null);

  // Add Vehicle & Link Order form states
  const [newVehicleId, setNewVehicleId] = useState(VEHICLES[0].vehicle_id);
  const [newVehicleYear, setNewVehicleYear] = useState(String(VEHICLES[0].year_to));
  const [linkOrderRef, setLinkOrderRef] = useState('');
  const [defaultSuburb, setDefaultSuburb] = useState('');
  const [defaultState, setDefaultState] = useState('SA');
  const [defaultPostcode, setDefaultPostcode] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    applySeoMetadata({
      title: 'My Garage & Order History — AU AUTO SPARES DIRECT',
      description:
        'Manage your saved Australian vehicles, view synced order history, reprint AUD GST tax invoices, and reorder parts in one click.',
      canonicalPath: '/account',
    });
  }, []);

  const loadAccountData = useCallback(
    async (u: User) => {
      if (!u.email) return;
      setLoadingProfile(true);
      try {
        let prof = await fetchCustomerProfile(u.uid);
        if (!prof) {
          // Initialize profile with local garage vehicles on first sign-in
          const initialVehicles: CustomerSavedVehicle[] = garage.map((g) => ({
            vehicle_id: g.vehicle_id,
            selected_year: g.selected_year,
            added_at: g.added_at,
          }));
          await saveCustomerProfile({
            uid: u.uid,
            email: u.email,
            displayName: u.displayName ?? undefined,
            saved_vehicles: initialVehicles,
            saved_order_refs: [],
          });
          prof = await fetchCustomerProfile(u.uid);
        }
        if (prof) {
          setProfile(prof);
          setDefaultSuburb(prof.default_suburb ?? '');
          setDefaultState(prof.default_state ?? 'SA');
          setDefaultPostcode(prof.default_postcode ?? '');

          // Fetch live status for each linked order ref
          const loadedOrders = await Promise.all(
            prof.saved_order_refs.slice(0, 20).map(async (ref) => {
              try {
                return await lookupOrderInFirestore(ref);
              } catch {
                return null;
              }
            })
          );
          setOrders(loadedOrders.filter((o): o is PublicOrderLookup => o !== null));
        }
      } catch {
        showToast('Could not load saved profile from Firestore.');
      } finally {
        setLoadingProfile(false);
      }
    },
    [garage, showToast]
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
      if (u && u.emailVerified) {
        void loadAccountData(u);
      } else {
        setProfile(null);
        setOrders([]);
      }
    });
    return unsub;
  }, [loadAccountData]);

  const persistProfileUpdate = async (next: {
    saved_vehicles?: CustomerSavedVehicle[];
    saved_order_refs?: string[];
    default_suburb?: string;
    default_state?: string;
    default_postcode?: string;
  }) => {
    if (!user || !user.email) return;
    setSaving(true);
    try {
      await saveCustomerProfile({
        uid: user.uid,
        email: user.email,
        displayName: user.displayName ?? profile?.displayName,
        saved_vehicles: next.saved_vehicles ?? profile?.saved_vehicles ?? [],
        saved_order_refs: next.saved_order_refs ?? profile?.saved_order_refs ?? [],
        default_suburb:
          next.default_suburb !== undefined ? next.default_suburb : profile?.default_suburb,
        default_state:
          next.default_state !== undefined ? next.default_state : profile?.default_state,
        default_postcode:
          next.default_postcode !== undefined ? next.default_postcode : profile?.default_postcode,
      });
      await loadAccountData(user);
    } catch {
      showToast('Failed to sync account changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    const veh = VEHICLE_BY_ID.get(newVehicleId);
    if (!veh) return;
    const yearNum = Number(newVehicleYear) || veh.year_to;
    const existing = (profile?.saved_vehicles ?? []).filter((v) => v.vehicle_id !== veh.vehicle_id);
    const updated: CustomerSavedVehicle[] = [
      { vehicle_id: veh.vehicle_id, selected_year: yearNum, added_at: new Date().toISOString() },
      ...existing,
    ].slice(0, 12);
    await persistProfileUpdate({ saved_vehicles: updated });
    selectVehicle(veh.vehicle_id, yearNum, true);
    showToast(`Saved ${yearNum} ${veh.make} ${veh.model} to your cloud garage`);
  };

  const handleRemoveSavedVehicle = async (vehicleId: string) => {
    const updated = (profile?.saved_vehicles ?? []).filter((v) => v.vehicle_id !== vehicleId);
    await persistProfileUpdate({ saved_vehicles: updated });
    showToast('Removed vehicle from cloud garage');
  };

  const handleLinkOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = linkOrderRef.trim().toUpperCase();
    if (!/^AASD-\d{8}-\d{4}$/.test(cleaned)) {
      showToast('Order reference must match AASD-YYYYMMDD-XXXX');
      return;
    }
    const found = await lookupOrderInFirestore(cleaned);
    if (!found) {
      showToast(`Order ${cleaned} was not found in persisted Firestore records.`);
      return;
    }
    const updatedRefs = Array.from(new Set([cleaned, ...(profile?.saved_order_refs ?? [])])).slice(0, 50);
    await persistProfileUpdate({ saved_order_refs: updatedRefs });
    setLinkOrderRef('');
    showToast(`Linked ${cleaned} to your account`);
  };

  const handleSavePostcode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPost = defaultPostcode.replace(/\D/g, '').slice(0, 4);
    if (cleanPost && cleanPost.length !== 4) {
      showToast('Please enter a valid 4-digit Australian postcode.');
      return;
    }
    await persistProfileUpdate({
      default_suburb: defaultSuburb.trim(),
      default_state: defaultState,
      default_postcode: cleanPost || undefined,
    });
    if (cleanPost) {
      try {
        window.localStorage.setItem('aasd_au_postcode_v1', cleanPost);
      } catch {
        // ignore
      }
    }
    showToast('Saved default Australian delivery location');
  };

  if (!authReady) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center text-sm text-slate-500">
        Loading customer portal...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-14 sm:px-6">
        <div className="border border-slate-200 bg-white p-8">
          <div className="flex items-center gap-2 text-amber-800">
            <UserCircle2 className="h-6 w-6" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-wide">
              Customer Portal · Cloud Sync
            </span>
          </div>
          <h1 className="mt-3 font-display text-2xl font-bold text-slate-900">
            My Garage &amp; Order History
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Sign in with Google to save multiple Australian vehicles across devices, track your AASD orders in one place, reprint AUD GST tax invoices, and reorder service kits in one click.
          </p>

          <button
            type="button"
            onClick={() => signInAdminWithGoogle().catch(() => showToast('Sign-in cancelled'))}
            className="mt-6 h-11 w-full rounded-sm bg-amber-600 text-sm font-semibold text-white transition-colors hover:bg-amber-700"
          >
            Sign in with Google
          </button>

          <p className="mt-4 text-xs text-slate-500">
            Prefer guest tracking? You can always look up any order reference without signing in on{' '}
            <a
              href="/track-order"
              onClick={(e) => {
                e.preventDefault();
                navigate('/track-order');
              }}
              className="font-semibold text-amber-800 hover:underline"
            >
              Track Order
            </a>
            .
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center">
        <div>
          <div className="text-xs font-semibold text-amber-800">
            {SITE_CONFIG.siteName} · Synced Buyer Account
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            {user.displayName ? `${user.displayName}’s Garage & Orders` : 'My Garage & Orders'}
          </h1>
          <p className="mt-1 font-mono text-xs text-slate-500">{user.email}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadAccountData(user)}
            disabled={loadingProfile}
            className="inline-flex h-10 items-center gap-1.5 rounded-sm border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:border-slate-900"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingProfile ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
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

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* LEFT COLUMN: SAVED GARAGE + DEFAULT POSTCODE */}
        <div className="space-y-6 lg:col-span-5">
          {/* Saved Multi-Vehicle Garage */}
          <section className="border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Car className="h-4 w-4 text-amber-700" aria-hidden="true" />
                <h2 className="font-display text-base font-bold text-slate-900">
                  Saved Australian Garage ({profile?.saved_vehicles.length ?? 0}/12)
                </h2>
              </div>
            </div>

            {(profile?.saved_vehicles.length ?? 0) === 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                No vehicles saved to your cloud garage yet. Add your HiLux, Ranger, D-MAX, or passenger car below to filter compatible parts in one click.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100">
                {profile?.saved_vehicles.map((sv) => {
                  const veh = VEHICLE_BY_ID.get(sv.vehicle_id);
                  if (!veh) return null;
                  const isActive = activeVehicle?.vehicle_id === sv.vehicle_id;
                  return (
                    <li key={sv.vehicle_id} className="flex items-center justify-between gap-2 py-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          selectVehicle(sv.vehicle_id, sv.selected_year, true);
                          navigate('/shop');
                        }}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="truncate text-xs font-semibold text-slate-900 hover:text-amber-800">
                          {formatVehicleLabel(veh, sv.selected_year)}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {isActive ? 'Active Fitment Lock · Click to shop' : 'Click to lock fitment & shop'}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveSavedVehicle(sv.vehicle_id)}
                        disabled={saving}
                        aria-label={`Remove ${veh.make} ${veh.model}`}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            <form onSubmit={handleAddVehicle} className="mt-4 space-y-2.5 border-t border-slate-200 pt-4">
              <div className="text-xs font-semibold text-slate-700">Add Vehicle to Cloud Garage</div>
              <select
                value={newVehicleId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setNewVehicleId(nextId);
                  const v = VEHICLE_BY_ID.get(nextId);
                  if (v) setNewVehicleYear(String(v.year_to));
                }}
                className="h-9 w-full rounded border border-slate-300 bg-white px-2.5 text-xs text-slate-900"
              >
                {VEHICLES.map((v) => (
                  <option key={v.vehicle_id} value={v.vehicle_id}>
                    {v.make} {v.model} ({v.series}) {v.engine_size} {v.engine_code} ({v.year_from}–{v.year_to})
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1995}
                  max={2026}
                  value={newVehicleYear}
                  onChange={(e) => setNewVehicleYear(e.target.value)}
                  className="h-9 w-24 rounded border border-slate-300 px-2.5 font-mono text-xs tabular-nums"
                  aria-label="Vehicle year"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded bg-amber-600 px-3 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Save &amp; Lock Vehicle</span>
                </button>
              </div>
            </form>
          </section>

          {/* Default Australian Delivery Postcode */}
          <section className="border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
              <MapPin className="h-4 w-4 text-amber-700" aria-hidden="true" />
              <h2 className="font-display text-base font-bold text-slate-900">
                Default AU Delivery Postcode
              </h2>
            </div>
            <form onSubmit={handleSavePostcode} className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <input
                  type="text"
                  value={defaultSuburb}
                  onChange={(e) => setDefaultSuburb(e.target.value)}
                  placeholder="Suburb (e.g., Burton)"
                  className="h-9 rounded border border-slate-300 px-2.5 sm:col-span-2"
                />
                <select
                  value={defaultState}
                  onChange={(e) => setDefaultState(e.target.value)}
                  className="h-9 rounded border border-slate-300 bg-white px-2"
                >
                  {AU_STATES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={4}
                  value={defaultPostcode}
                  onChange={(e) => setDefaultPostcode(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="4-digit Postcode (e.g., 5110)"
                  className="h-9 flex-1 rounded border border-slate-300 px-2.5 font-mono"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-9 items-center gap-1 rounded bg-amber-500 px-4 font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Save</span>
                </button>
              </div>
            </form>
          </section>
        </div>

        {/* RIGHT COLUMN: LINKED ORDER HISTORY */}
        <div className="lg:col-span-7">
          <section className="border border-slate-200 bg-white p-5">
            <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-amber-700" aria-hidden="true" />
                <h2 className="font-display text-base font-bold text-slate-900">
                  My Orders &amp; 1-Click Reorder ({orders.length})
                </h2>
              </div>
              <form onSubmit={handleLinkOrder} className="flex gap-2">
                <input
                  type="text"
                  value={linkOrderRef}
                  onChange={(e) => setLinkOrderRef(e.target.value)}
                  placeholder="Link AASD-YYYYMMDD-XXXX"
                  className="h-9 w-48 rounded border border-slate-300 px-2.5 font-mono text-xs uppercase"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 rounded bg-amber-600 px-3 text-xs font-semibold text-white hover:bg-amber-700"
                >
                  Link Ref
                </button>
              </form>
            </div>

            {orders.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-600">
                <p className="font-semibold text-slate-900">No linked orders yet</p>
                <p className="mt-1">
                  Orders placed while signed in appear here automatically, or link any previous <span className="font-mono">AASD-</span> order reference above.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/shop')}
                  className="mt-4 inline-flex h-10 items-center rounded-sm bg-amber-500 px-5 text-xs font-semibold text-white hover:bg-amber-700"
                >
                  Browse 520+ Parts
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {orders.map((ord) => (
                  <div key={ord.order_ref} className="rounded-sm border border-slate-200 p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-sm font-bold text-slate-900">
                          {ord.order_ref}
                        </span>
                        <span className="mx-2 text-slate-300">·</span>
                        <span className="font-semibold text-amber-800">{ord.status}</span>
                        <span className="mx-2 text-slate-300">·</span>
                        <span className="text-slate-500">{ord.destination}</span>
                      </div>
                      <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                        ${ord.total_aud.toFixed(2)} AUD
                      </span>
                    </div>

                    {ord.courier_tracking && (
                      <div className="mt-1 font-mono text-[11px] text-emerald-700">
                        Tracking Connote: {ord.courier_tracking}
                      </div>
                    )}

                    <ul className="mt-2.5 space-y-1 border-t border-slate-100 pt-2 text-[11px] text-slate-600">
                      {ord.items.map((item) => (
                        <li key={item.sku} className="flex justify-between gap-2">
                          <span>
                            {item.quantity}x {item.brand} {item.part_name} ({item.sku})
                          </span>
                          <span className="font-mono tabular-nums">
                            ${(item.unit_price_aud * item.quantity).toFixed(2)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        onClick={() => navigate(`/track-order?ref=${encodeURIComponent(ord.order_ref)}`)}
                        className="h-8 rounded border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:border-slate-900"
                      >
                        {ord.status === 'Awaiting Payment' ? 'Pay / Submit TXID' : 'Track Dispatch'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setInvoiceToPrint({
                            order_ref: ord.order_ref,
                            created_at: ord.created_at,
                            status: ord.status,
                            payment_method: ord.payment_method,
                            destination: ord.destination,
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
                        className="inline-flex h-8 items-center gap-1 rounded border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:border-slate-900"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        <span>GST Invoice</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => addMultipleToCart(ord.items.map((i) => i.sku))}
                        className="inline-flex h-8 items-center gap-1 rounded bg-amber-600 px-3 text-xs font-semibold text-white hover:bg-amber-700"
                      >
                        <ShoppingBag className="h-3.5 w-3.5" />
                        <span>Reorder Parts</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {invoiceToPrint && (
        <TaxInvoiceModal invoice={invoiceToPrint} onClose={() => setInvoiceToPrint(null)} />
      )}
    </div>
  );
}
