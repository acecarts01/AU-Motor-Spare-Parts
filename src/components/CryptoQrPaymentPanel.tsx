import { Check, CheckCircle2, Copy, RefreshCw, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { fetchAudCryptoRates, generateQrDataUrl, type CryptoRatesAud } from '../lib/cryptoRates';
import { submitPaymentProof } from '../lib/storefrontDb';
import type { PaymentMethod } from '../types/catalog';

interface CryptoQrPaymentPanelProps {
  orderRef: string;
  paymentMethod: PaymentMethod;
  totalAud: number;
  cryptoDiscountAud?: number;
  compact?: boolean;
}

export function CryptoQrPaymentPanel({
  orderRef,
  paymentMethod,
  totalAud,
  cryptoDiscountAud = 0,
  compact = false,
}: CryptoQrPaymentPanelProps) {
  const { storefrontSettings, showToast } = useStore();

  const isCrypto =
    paymentMethod === 'btc' || paymentMethod === 'usdt_trc20' || paymentMethod === 'usdt_erc20';
  const isBank = paymentMethod === 'bank_transfer';

  const [rates, setRates] = useState<CryptoRatesAud | null>(null);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Payment Proof / TXID Submission Form State
  const [referenceCode, setReferenceCode] = useState('');
  const [senderLabel, setSenderLabel] = useState('');
  const [amountSent, setAmountSent] = useState('');
  const [notes, setNotes] = useState('');
  const [submittingProof, setSubmittingProof] = useState(false);
  const [proofSubmitted, setProofSubmitted] = useState(false);
  const [proofError, setProofError] = useState<string | null>(null);

  const walletAddress =
    paymentMethod === 'btc'
      ? storefrontSettings.btcWallet
      : paymentMethod === 'usdt_trc20'
        ? storefrontSettings.usdtTrc20Wallet
        : storefrontSettings.usdtErc20Wallet;

  const networkLabel =
    paymentMethod === 'btc'
      ? 'Bitcoin (BTC Mainnet)'
      : paymentMethod === 'usdt_trc20'
        ? 'USDT (TRC20 — Tron Network)'
        : 'USDT (ERC20 — Ethereum Network)';

  const convertedAmountText = (() => {
    if (!isCrypto || !rates) return '';
    if (paymentMethod === 'btc') {
      return `${(totalAud / rates.btcAud).toFixed(6)} BTC`;
    }
    return `${(totalAud / rates.usdtAud).toFixed(2)} USDT`;
  })();

  useEffect(() => {
    let active = true;
    if (!isCrypto) return;
    fetchAudCryptoRates().then((r) => {
      if (active) setRates(r);
    });
    return () => {
      active = false;
    };
  }, [isCrypto]);

  useEffect(() => {
    let active = true;
    if (!isCrypto || !walletAddress) {
      setQrUrl(null);
      return;
    }
    const qrPayload =
      paymentMethod === 'btc' && rates
        ? `bitcoin:${walletAddress}?amount=${(totalAud / rates.btcAud).toFixed(6)}&label=${encodeURIComponent(orderRef)}`
        : walletAddress;

    generateQrDataUrl(qrPayload)
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {
        if (active) setQrUrl(null);
      });

    return () => {
      active = false;
    };
  }, [isCrypto, walletAddress, paymentMethod, rates, totalAud, orderRef]);

  useEffect(() => {
    if (!amountSent) {
      if (isCrypto && convertedAmountText) {
        setAmountSent(convertedAmountText);
      } else if (!isCrypto) {
        setAmountSent(`$${totalAud.toFixed(2)} AUD`);
      }
    }
  }, [isCrypto, convertedAmountText, totalAud, amountSent]);

  const handleCopy = (label: string, val: string) => {
    navigator.clipboard?.writeText(val).catch(() => undefined);
    setCopiedKey(label);
    showToast(`Copied ${label}`);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleRefreshRates = async () => {
    const fresh = await fetchAudCryptoRates();
    setRates(fresh);
    if (isCrypto) {
      setAmountSent(
        paymentMethod === 'btc'
          ? `${(totalAud / fresh.btcAud).toFixed(6)} BTC`
          : `${(totalAud / fresh.usdtAud).toFixed(2)} USDT`
      );
    }
    showToast('Updated AUD conversion rate');
  };

  const handleProofSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (referenceCode.trim().length < 4) {
      setProofError(
        isCrypto
          ? 'Please enter the blockchain transaction hash (TXID).'
          : 'Please enter your bank OSKO / EFT receipt reference.'
      );
      return;
    }
    setProofError(null);
    setSubmittingProof(true);
    try {
      await submitPaymentProof({
        order_ref: orderRef,
        payment_method: paymentMethod,
        reference_code: referenceCode.trim(),
        sender_label: senderLabel.trim() || undefined,
        amount_sent: amountSent.trim() || `$${totalAud.toFixed(2)} AUD`,
        notes: notes.trim() || undefined,
      });
      setProofSubmitted(true);
      showToast(`Payment proof logged for ${orderRef}`);
    } catch {
      setProofError(
        'Could not log payment proof automatically (order may be a sample ref or already submitted). Please send via WhatsApp if needed.'
      );
    } finally {
      setSubmittingProof(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Crypto QR + Live AUD Conversion Panel */}
      {isCrypto && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-semibold text-slate-900">{networkLabel}</h3>
              <p className="text-[11px] text-emerald-700">
                5% Crypto Discount applied
                {cryptoDiscountAud > 0 ? ` (Saved $${cryptoDiscountAud.toFixed(2)} AUD)` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={handleRefreshRates}
              className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-slate-900"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              <span>{rates?.source === 'live' ? 'Live Rate' : 'Refresh Rate'}</span>
            </button>
          </div>

          <div
            className={`mt-3 grid grid-cols-1 gap-4 ${compact ? 'sm:grid-cols-12' : 'sm:grid-cols-12'} items-center`}
          >
            {/* Scannable QR Code */}
            <div className="flex flex-col items-center justify-center rounded-sm border border-slate-200 bg-white p-3 sm:col-span-5">
              {qrUrl ? (
                <img
                  src={qrUrl}
                  alt={`QR code for ${networkLabel} payment wallet`}
                  className="h-36 w-36 object-contain"
                />
              ) : (
                <div className="flex h-36 w-36 items-center justify-center text-[11px] text-slate-400">
                  Generating QR...
                </div>
              )}
              <span className="mt-1.5 font-mono text-[10px] text-slate-500">
                Scan in wallet app
              </span>
            </div>

            {/* Live Converted Amount & Wallet Address */}
            <div className="space-y-2.5 sm:col-span-7">
              <div className="rounded border border-amber-200 bg-amber-50/70 p-2.5">
                <div className="text-[11px] text-slate-600">Exact Payable Amount</div>
                <div className="mt-0.5 flex items-center justify-between gap-2">
                  <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                    {convertedAmountText || `$${totalAud.toFixed(2)} AUD`}
                  </span>
                  {convertedAmountText && (
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          'Crypto Amount',
                          convertedAmountText.split(' ')[0] ?? convertedAmountText
                        )
                      }
                      className="inline-flex items-center gap-1 rounded border border-amber-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
                    >
                      {copiedKey === 'Crypto Amount' ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>Copy</span>
                    </button>
                  )}
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-slate-500 tabular-nums">
                  = ${totalAud.toFixed(2)} AUD incl. 10% GST
                </div>
              </div>

              <div>
                <div className="mb-1 text-[11px] font-medium text-slate-600">
                  Destination Wallet Address
                </div>
                <div className="break-all rounded border border-slate-200 bg-white p-2 font-mono text-[11px] text-slate-800">
                  {walletAddress}
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('Wallet Address', walletAddress)}
                  className="mt-1.5 inline-flex w-full items-center justify-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:border-slate-900"
                >
                  {copiedKey === 'Wallet Address' ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {copiedKey === 'Wallet Address' ? 'Wallet Copied' : 'Copy Wallet Address'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bank Transfer / EFT / PayID Summary (when used standalone on Track Order) */}
      {isBank && compact && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs">
          <h3 className="font-semibold text-slate-900">
            Direct Bank Transfer (EFT / PayID / OSKO)
          </h3>
          <div className="mt-2 grid grid-cols-1 gap-1.5 font-mono text-slate-700 sm:grid-cols-2">
            <div>Account: {storefrontSettings.eftAccountName}</div>
            <div>PayID: {storefrontSettings.eftPayId}</div>
            <div>BSB: {storefrontSettings.eftBsb}</div>
            <div>Acc #: {storefrontSettings.eftAccountNumber}</div>
          </div>
        </div>
      )}

      {/* Direct Payment Proof / TXID Submission Box (Persisted to Firestore) */}
      {(isCrypto || isBank) && (
        <div className="rounded-lg border border-slate-200 bg-white p-4 text-xs">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-semibold text-slate-900">
              {isCrypto
                ? 'Submit Blockchain TXID for Priority Dispatch'
                : 'Submit OSKO / Bank Remittance Reference'}
            </h4>
            <span className="font-mono text-[11px] text-amber-800">{orderRef}</span>
          </div>

          {proofSubmitted ? (
            <div className="mt-3 flex items-start gap-2 rounded-sm border border-emerald-200 bg-emerald-50 p-3 text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <div>
                <div className="font-semibold">Payment Proof Logged in Burton SA Accounts Queue</div>
                <p className="mt-0.5 text-[11px] text-emerald-800">
                  Reference <span className="font-mono font-semibold">{referenceCode}</span> has been recorded against {orderRef}. Once verified, your status will update to Payment Verified.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleProofSubmit} className="mt-3 space-y-2.5">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-700">
                  {isCrypto
                    ? 'Transaction Hash (TXID) *'
                    : 'Bank Transfer / OSKO Receipt Reference *'}
                </label>
                <input
                  type="text"
                  required
                  value={referenceCode}
                  onChange={(e) => setReferenceCode(e.target.value)}
                  placeholder={
                    isCrypto
                      ? 'Paste BTC or Tron/ETH transaction hash...'
                      : 'e.g., OSKO-8841290 or CommBank NetBank Ref'
                  }
                  className="h-9 w-full rounded border border-slate-300 px-2.5 font-mono text-xs text-slate-900 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-700">
                    Amount Sent *
                  </label>
                  <input
                    type="text"
                    required
                    value={amountSent}
                    onChange={(e) => setAmountSent(e.target.value)}
                    placeholder={isCrypto ? 'e.g., 0.002145 BTC' : `$${totalAud.toFixed(2)} AUD`}
                    className="h-9 w-full rounded border border-slate-300 px-2.5 font-mono text-xs text-slate-900 focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-700">
                    {isCrypto ? 'Sending Wallet / Exchange (Optional)' : 'Payer Name / Bank (Optional)'}
                  </label>
                  <input
                    type="text"
                    value={senderLabel}
                    onChange={(e) => setSenderLabel(e.target.value)}
                    placeholder={isCrypto ? 'e.g., CoinSpot / Binance / Ledger' : 'e.g., NAB / ANZ Account'}
                    className="h-9 w-full rounded border border-slate-300 px-2.5 text-xs text-slate-900 focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional note for Burton SA accounts desk..."
                  className="h-9 w-full rounded border border-slate-300 px-2.5 text-xs text-slate-900 focus:border-amber-500 focus:outline-none"
                />
              </div>

              {proofError && (
                <div className="rounded border border-rose-200 bg-rose-50 px-2.5 py-2 text-[11px] text-rose-800">
                  {proofError}
                </div>
              )}

              <button
                type="submit"
                disabled={submittingProof}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded bg-amber-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-amber-700 disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {submittingProof
                    ? 'Submitting Payment Proof...'
                    : isCrypto
                      ? 'Submit Crypto TXID for Verification'
                      : 'Submit EFT / OSKO Payment Proof'}
                </span>
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
