import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  MessageSquare,
  Minus,
  Plus,
  Printer,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { SITE_CONFIG } from '../data/siteConfig';
import { attachOrderRefToCurrentCustomer, persistOrderToFirestore } from '../lib/storefrontDb';
import type { OrderRecord, PaymentMethod } from '../types/catalog';
import { CryptoQrPaymentPanel } from './CryptoQrPaymentPanel';
import { PartImage } from './PartImage';
import { TaxInvoiceModal } from './TaxInvoiceModal';

const AU_STATES = ['SA', 'QLD', 'NSW', 'VIC', 'WA', 'TAS', 'ACT', 'NT'] as const;

const PAYMENT_OPTIONS: Array<{
  id: PaymentMethod;
  title: string;
  subtitle: string;
  discount?: string;
}> = [
  {
    id: 'bank_transfer',
    title: 'Direct Bank Transfer (EFT / PayID / OSKO)',
    subtitle: 'Instant OSKO clearing with automated AASD order reference.',
  },
  {
    id: 'btc',
    title: 'Bitcoin (BTC)',
    subtitle: 'On-chain BTC wallet settlement generated at confirmation.',
    discount: 'Save 5%',
  },
  {
    id: 'usdt_trc20',
    title: 'USDT (Tether — TRC20)',
    subtitle: 'Low-fee Tron network stablecoin transfer.',
    discount: 'Save 5%',
  },
  {
    id: 'usdt_erc20',
    title: 'USDT (Tether — ERC20)',
    subtitle: 'Ethereum network stablecoin settlement.',
    discount: 'Save 5%',
  },
  {
    id: 'zip_money',
    title: 'Zip Money',
    subtitle: 'Australian BNPL approval — invoice & Zip link issued by Burton desk.',
  },
  {
    id: 'afterpay',
    title: 'Afterpay',
    subtitle: '4 interest-free fortnightly AUD instalments (orders up to $2,000).',
  },
  {
    id: 'whatsapp',
    title: 'Direct WhatsApp Order Concierge',
    subtitle: 'Confirm VIN fitment & freight directly with our SA parts team.',
  },
];

export function CartCheckoutDrawer() {
  const {
    isCartOpen,
    setCartOpen,
    cartProducts,
    cartSubtotal,
    hasDangerousGoods,
    hasBulkyFreight,
    standardShippingFee,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    activeVehicleLabel,
    storefrontSettings,
    navigate,
    showToast,
  } = useStore();

  const [step, setStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bank_transfer');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [suburb, setSuburb] = useState('');
  const [state, setState] = useState<string>('SA');
  const [postcode, setPostcode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);

  if (!isCartOpen) return null;

  const isCrypto =
    paymentMethod === 'btc' || paymentMethod === 'usdt_trc20' || paymentMethod === 'usdt_erc20';
  const cryptoDiscount = isCrypto
    ? Number((cartSubtotal * (SITE_CONFIG.commerce.cryptoDiscountPercent / 100)).toFixed(2))
    : 0;
  const orderTotal = Number((cartSubtotal - cryptoDiscount + standardShippingFee).toFixed(2));
  const gstIncluded = Number((orderTotal / 11).toFixed(2));

  const freeShippingRemaining = Math.max(
    0,
    SITE_CONFIG.commerce.freeShippingThreshold - cartSubtotal
  );

  const handleCopy = (label: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => undefined);
    setCopiedKey(label);
    showToast(`Copied ${label}`);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  const buildWhatsappHref = (order?: OrderRecord | null) => {
    const cleanPhone = storefrontSettings.whatsappNumber.replace(/[^\d]/g, '');
    const lines = [
      `Hi AU AUTO SPARES DIRECT,`,
      order ? `Order Ref: ${order.order_ref}` : `I'd like to place a parts order:`,
      activeVehicleLabel ? `Vehicle: ${activeVehicleLabel}` : '',
      ...(order ? order.items : cartProducts.map((x) => ({
        sku: x.product.sku,
        part_name: x.product.part_name,
        quantity: x.item.quantity,
        unit_price_aud: x.product.price_aud,
      }))).map((i) => `- ${i.quantity}x ${i.sku} (${i.part_name}) @ $${i.unit_price_aud.toFixed(2)} AUD`),
      `Estimated Total: $${(order ? order.total_aud : orderTotal).toFixed(2)} AUD incl. GST`,
    ].filter(Boolean);
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const response = await fetch('/api/forms/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentMethod,
          customerName,
          customerEmail,
          customerPhone,
          shippingAddress,
          suburb,
          state,
          postcode,
          vehicleSummary: activeVehicleLabel ?? undefined,
          items: cartProducts.map((x) => ({
            sku: x.product.sku,
            quantity: x.item.quantity,
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setErrorMsg(data.error || 'Could not complete order. Please check your details.');
      } else {
        const createdOrder = data.order as OrderRecord;
        try {
          await persistOrderToFirestore(createdOrder);
          void attachOrderRefToCurrentCustomer(createdOrder.order_ref);
        } catch (persistErr) {
          console.error('Order Firestore persistence warning:', persistErr);
        }
        setConfirmedOrder(createdOrder);
        clearCart();
        setStep('confirmed');
      }
    } catch {
      setErrorMsg('Network error submitting order. Please try again or use WhatsApp Concierge.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setCartOpen(false);
    setShowInvoiceModal(false);
    if (step === 'confirmed') {
      setStep('cart');
      setConfirmedOrder(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart and Checkout"
    >
      <div className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => setStep('cart')}
                className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                aria-label="Back to cart"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <h2 className="font-display text-base font-bold text-slate-900">
              {step === 'cart' && `Your Cart (${cartProducts.reduce((a, b) => a + b.item.quantity, 0)})`}
              {step === 'checkout' && 'Direct Australian Checkout'}
              {step === 'confirmed' && 'Order Reference Confirmed'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Close drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {step === 'cart' && (
            <>
              {cartProducts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <ShoppingBag className="h-10 w-10 text-slate-300" aria-hidden="true" />
                  <p className="mt-4 text-base font-semibold text-slate-900">Your cart is empty</p>
                  <p className="mt-1 max-w-xs text-sm text-slate-500">
                    Select your vehicle in the Fitment Finder or browse all 520 consolidated SKUs.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCartOpen(false);
                      navigate('/shop');
                    }}
                    className="mt-6 rounded-sm bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-700"
                  >
                    Browse Auto Parts
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Shipping Progress / Freight Notice */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
                    {hasBulkyFreight ? (
                      <p>
                        <strong className="font-semibold text-slate-900">Bulky Freight Applies ($39.00):</strong>{' '}
                        Tow bars, exhausts, lift kits, and towing mirrors ship via dedicated StarTrack / TNT commercial road freight.
                      </p>
                    ) : hasDangerousGoods ? (
                      <p className="flex items-start gap-2 text-amber-900">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                        <span>
                          <strong>ADG 7.8 Road Freight ($24.95):</strong> Batteries, oils, and aerosols ship via licensed road freight only (physical street or workshop address required; no PO Boxes).
                        </span>
                      </p>
                    ) : freeShippingRemaining > 0 ? (
                      <div>
                        <p>
                          Add <strong className="font-mono text-slate-900">${freeShippingRemaining.toFixed(2)}</strong> more for{' '}
                          <strong className="text-amber-800">FREE Standard Express Delivery</strong> Australia-wide.
                        </p>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                          <div
                            className="h-full bg-amber-500 transition-all"
                            style={{
                              width: `${Math.min(100, (cartSubtotal / SITE_CONFIG.commerce.freeShippingThreshold) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    ) : (
                      <p className="flex items-center gap-1.5 font-semibold text-emerald-700">
                        <Check className="h-4 w-4" aria-hidden="true" />
                        <span>Unlocked: FREE Standard Australian Delivery (Over $199)</span>
                      </p>
                    )}
                  </div>

                  {/* Cart Line Items */}
                  <ul className="divide-y divide-slate-200">
                    {cartProducts.map(({ item, product }) => (
                      <li key={product.sku} className="flex gap-3.5 py-4 first:pt-0">
                        <div className="h-20 w-24 shrink-0 overflow-hidden rounded-sm border border-slate-200 bg-slate-100">
                          <PartImage
                            sku={product.sku}
                            categorySlug={product.category_slug}
                            alt={product.part_name}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setCartOpen(false);
                                navigate(`/parts/${product.category_slug}/${product.slug}`);
                              }}
                              className="text-left text-sm font-semibold text-slate-900 hover:text-amber-700"
                            >
                              {product.part_name}
                            </button>
                            <button
                              type="button"
                              onClick={() => removeFromCart(product.sku)}
                              className="p-1 text-slate-400 hover:text-rose-600"
                              aria-label={`Remove ${product.sku}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                          <div className="mt-1 font-mono text-[11px] text-slate-500">
                            {product.brand} · {product.sku} · OEM {product.oem_number}
                          </div>
                          {product.dangerous_goods && (
                            <div className="mt-1 text-[11px] font-medium text-amber-800">
                              ADG 7.8 Road Freight Item
                            </div>
                          )}
                          <div className="mt-3 flex items-center justify-between">
                            <div className="inline-flex items-center rounded-sm border border-slate-200">
                              <button
                                type="button"
                                onClick={() => updateCartQuantity(product.sku, item.quantity - 1)}
                                className="flex h-8 w-8 items-center justify-center text-slate-600 hover:bg-slate-50"
                                aria-label="Decrease quantity"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="w-8 text-center font-mono text-xs font-semibold tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateCartQuantity(product.sku, item.quantity + 1)}
                                className="flex h-8 w-8 items-center justify-center text-slate-600 hover:bg-slate-50"
                                aria-label="Increase quantity"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                              ${(product.price_aud * item.quantity).toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}

          {step === 'checkout' && (
            <form id="aasd-checkout-form" onSubmit={handleSubmitOrder} className="space-y-6">
              {errorMsg && (
                <div className="rounded-sm border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-800">
                  {errorMsg}
                </div>
              )}

              {hasDangerousGoods && (
                <div className="rounded-sm border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900">
                  <strong>ADG 7.8 Compliance Notice:</strong> {SITE_CONFIG.compliance.adgNotice}
                </div>
              )}

              {/* Customer & Physical Delivery Details */}
              <div className="space-y-3.5">
                <h3 className="text-sm font-semibold text-slate-900">1. Australian Delivery Details</h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-medium text-slate-700">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g., Lachlan Henderson"
                      className="h-10 w-full rounded-sm border border-slate-300 px-3 text-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Email (Tax Invoice) *</label>
                    <input
                      type="email"
                      required
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="you@domain.com.au"
                      className="h-10 w-full rounded-sm border border-slate-300 px-3 text-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">AU Mobile / Phone *</label>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="04XX XXX XXX"
                      className="h-10 w-full rounded-sm border border-slate-300 px-3 text-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Street / Workshop Address * {hasDangerousGoods ? '(No PO Boxes)' : ''}
                    </label>
                    <input
                      type="text"
                      required
                      value={shippingAddress}
                      onChange={(e) => setShippingAddress(e.target.value)}
                      placeholder="Unit / Street number and road name"
                      className="h-10 w-full rounded-sm border border-slate-300 px-3 text-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Suburb *</label>
                    <input
                      type="text"
                      required
                      value={suburb}
                      onChange={(e) => setSuburb(e.target.value)}
                      placeholder="e.g., Burton"
                      className="h-10 w-full rounded-sm border border-slate-300 px-3 text-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">State *</label>
                      <select
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        className="h-10 w-full rounded-sm border border-slate-300 bg-white px-2.5 text-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                      >
                        {AU_STATES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">Postcode *</label>
                      <input
                        type="text"
                        required
                        pattern="\d{4}"
                        maxLength={4}
                        value={postcode}
                        onChange={(e) => setPostcode(e.target.value.replace(/\D/g, ''))}
                        placeholder="5110"
                        className="h-10 w-full rounded-sm border border-slate-300 px-3 font-mono text-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Payment Method Selector — Strictly Permitted Methods ONLY */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">2. Payment Method</h3>
                  <span className="text-[11px] text-slate-500">Direct Rails · No Cards / No PayPal</span>
                </div>
                <div className="space-y-2">
                  {PAYMENT_OPTIONS.map((opt) => {
                    const selected = paymentMethod === opt.id;
                    return (
                      <label
                        key={opt.id}
                        className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${
                          selected
                            ? 'border-amber-500 bg-amber-50/50'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          value={opt.id}
                          checked={selected}
                          onChange={() => setPaymentMethod(opt.id)}
                          className="mt-1 h-4 w-4 accent-amber-700"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-900">{opt.title}</span>
                            {opt.discount && (
                              <span className="font-mono text-xs font-semibold text-emerald-700">
                                {opt.discount}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">{opt.subtitle}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Compliance Reminder */}
              <p className="text-[11px] leading-relaxed text-slate-500">
                {SITE_CONFIG.compliance.fitmentAdvisory}
              </p>
            </form>
          )}

          {step === 'confirmed' && confirmedOrder && (
            <div className="space-y-5">
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
                  <ShieldCheck className="h-5 w-5 text-emerald-700" aria-hidden="true" />
                  <span>Order Lodged — Reference {confirmedOrder.order_ref}</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-emerald-800">
                  Use reference <strong className="font-mono">{confirmedOrder.order_ref}</strong> when completing settlement below. A GST tax invoice from {SITE_CONFIG.legalEntity} (ABN-verified Australian business) has been queued for {confirmedOrder.customer_email}.
                </p>
              </div>

              {/* Dynamic Settlement Instructions per Payment Method */}
              {confirmedOrder.payment_method === 'bank_transfer' && (
                <div className="space-y-3">
                  <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs">
                    <h3 className="font-semibold text-slate-900">Australian Bank Transfer (EFT / PayID / OSKO)</h3>
                    <div className="grid grid-cols-2 gap-y-2 font-mono text-slate-700">
                      <span className="text-slate-500">Account Name:</span>
                      <span className="font-semibold text-slate-900">{storefrontSettings.eftAccountName}</span>
                      <span className="text-slate-500">BSB / Account:</span>
                      <span className="font-semibold text-slate-900">
                        {storefrontSettings.eftBsb} · {storefrontSettings.eftAccountNumber}
                      </span>
                      <span className="text-slate-500">PayID (OSKO):</span>
                      <span className="font-semibold text-slate-900">{storefrontSettings.eftPayId}</span>
                      <span className="text-slate-500">Payment Ref:</span>
                      <span className="font-semibold text-amber-800">{confirmedOrder.order_ref}</span>
                      <span className="text-slate-500">Amount Due:</span>
                      <span className="font-semibold text-slate-900">${confirmedOrder.total_aud.toFixed(2)} AUD</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy('Order Reference', confirmedOrder.order_ref)}
                      className="mt-2 inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>{copiedKey === 'Order Reference' ? 'Copied' : 'Copy Payment Reference'}</span>
                    </button>
                  </div>
                  <CryptoQrPaymentPanel
                    orderRef={confirmedOrder.order_ref}
                    paymentMethod="bank_transfer"
                    totalAud={confirmedOrder.total_aud}
                  />
                </div>
              )}

              {(confirmedOrder.payment_method === 'btc' ||
                confirmedOrder.payment_method === 'usdt_trc20' ||
                confirmedOrder.payment_method === 'usdt_erc20') && (
                <CryptoQrPaymentPanel
                  orderRef={confirmedOrder.order_ref}
                  paymentMethod={confirmedOrder.payment_method}
                  totalAud={confirmedOrder.total_aud}
                  cryptoDiscountAud={confirmedOrder.crypto_discount_aud}
                />
              )}

              {(confirmedOrder.payment_method === 'zip_money' ||
                confirmedOrder.payment_method === 'afterpay') && (
                <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
                  <h3 className="font-semibold text-slate-900">
                    {confirmedOrder.payment_method === 'zip_money' ? 'Zip Money' : 'Afterpay'} Australian BNPL Invoice
                  </h3>
                  <p>
                    Our Burton SA accounts desk has reserved your stock under reference{' '}
                    <strong className="font-mono text-slate-900">{confirmedOrder.order_ref}</strong> and will send your direct{' '}
                    {confirmedOrder.payment_method === 'zip_money' ? 'Zip Money' : 'Afterpay'} checkout link to{' '}
                    <strong>{confirmedOrder.customer_email}</strong> within 15 minutes during business hours.
                  </p>
                </div>
              )}

              {/* Receipt Summary */}
              <div className="rounded-lg border border-slate-200 p-4 text-xs">
                <div className="font-semibold text-slate-900">Order Receipt Summary</div>
                <ul className="mt-2 divide-y divide-slate-100">
                  {confirmedOrder.items.map((i) => (
                    <li key={i.sku} className="flex justify-between gap-2 py-2">
                      <span className="text-slate-700">
                        {i.quantity}x {i.brand} {i.sku}
                      </span>
                      <span className="font-mono font-medium text-slate-900 tabular-nums">
                        ${(i.unit_price_aud * i.quantity).toFixed(2)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-2 space-y-1 border-t border-slate-200 pt-2 font-mono text-slate-600 tabular-nums">
                  <div className="flex justify-between">
                    <span>Shipping ({confirmedOrder.has_dangerous_goods ? 'ADG 7.8 Road' : 'National'})</span>
                    <span>{confirmedOrder.shipping_aud === 0 ? 'FREE' : `$${confirmedOrder.shipping_aud.toFixed(2)}`}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>GST Included (10%)</span>
                    <span>${confirmedOrder.gst_included_aud.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between pt-1 text-sm font-bold text-slate-900">
                    <span>Total AUD</span>
                    <span>${confirmedOrder.total_aud.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => setShowInvoiceModal(true)}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-sm bg-amber-600 px-4 text-xs font-semibold text-white hover:bg-amber-700"
                >
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  <span>Print / Save PDF GST Tax Invoice</span>
                </button>
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <a
                    href={buildWhatsappHref(confirmedOrder)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-sm bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <MessageSquare className="h-4 w-4" aria-hidden="true" />
                    <span>Send Proof on WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      const ref = confirmedOrder.order_ref;
                      handleClose();
                      navigate(`/track-order?ref=${encodeURIComponent(ref)}`);
                    }}
                    className="inline-flex flex-1 items-center justify-center rounded-sm border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-900 hover:bg-slate-50"
                  >
                    Track This Order
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer Totals & Primary CTA */}
        {step !== 'confirmed' && cartProducts.length > 0 && (
          <div className="border-t border-slate-200 bg-slate-50 px-5 py-4">
            <div className="space-y-1.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Subtotal (AUD incl. GST)</span>
                <span className="font-mono font-medium text-slate-900 tabular-nums">
                  ${cartSubtotal.toFixed(2)}
                </span>
              </div>
              {step === 'checkout' && cryptoDiscount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Crypto Discount (5%)</span>
                  <span className="font-mono font-semibold tabular-nums">-${cryptoDiscount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>
                  Shipping ({hasBulkyFreight ? 'Bulky Road' : hasDangerousGoods ? 'ADG 7.8 Road' : 'Standard AU'})
                </span>
                <span className="font-mono font-medium text-slate-900 tabular-nums">
                  {standardShippingFee === 0 ? 'FREE' : `$${standardShippingFee.toFixed(2)}`}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
                <span>Total AUD (incl. ${gstIncluded.toFixed(2)} GST)</span>
                <span className="font-mono tabular-nums">${orderTotal.toFixed(2)}</span>
              </div>
            </div>

            {step === 'cart' ? (
              <div className="mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="h-11 w-full rounded-sm bg-amber-500 text-sm font-semibold text-white transition-colors hover:bg-amber-700"
                >
                  Proceed to Direct Checkout
                </button>
                <a
                  href={buildWhatsappHref(null)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-sm border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-100"
                >
                  <MessageSquare className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  <span>Order via WhatsApp Concierge</span>
                </a>
              </div>
            ) : (
              <button
                type="submit"
                form="aasd-checkout-form"
                disabled={submitting}
                className="mt-4 h-11 w-full rounded-sm bg-amber-500 text-sm font-semibold text-white transition-colors hover:bg-amber-700 disabled:opacity-60"
              >
                {submitting ? 'Generating Order Reference...' : `Confirm Order · $${orderTotal.toFixed(2)} AUD`}
              </button>
            )}
          </div>
        )}
      </div>
      {showInvoiceModal && confirmedOrder && (
        <TaxInvoiceModal
          invoice={{
            order_ref: confirmedOrder.order_ref,
            created_at: confirmedOrder.created_at,
            status: confirmedOrder.status,
            payment_method: confirmedOrder.payment_method,
            customer_name: confirmedOrder.customer_name,
            customer_email: confirmedOrder.customer_email,
            customer_phone: confirmedOrder.customer_phone,
            shipping_address: confirmedOrder.shipping_address,
            destination: `${confirmedOrder.suburb}, ${confirmedOrder.state} ${confirmedOrder.postcode}`,
            vehicle_summary: confirmedOrder.vehicle_summary,
            items: confirmedOrder.items,
            subtotal_aud: confirmedOrder.subtotal_aud,
            crypto_discount_aud: confirmedOrder.crypto_discount_aud,
            shipping_aud: confirmedOrder.shipping_aud,
            gst_included_aud: confirmedOrder.gst_included_aud,
            total_aud: confirmedOrder.total_aud,
            has_dangerous_goods: confirmedOrder.has_dangerous_goods,
            courier_tracking: confirmedOrder.courier_tracking,
          }}
          onClose={() => setShowInvoiceModal(false)}
        />
      )}
    </div>
  );
}
