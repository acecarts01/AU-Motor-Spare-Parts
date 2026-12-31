# Security Specification — AU AUTO SPARES DIRECT (Firestore Rules TDD)

## 1. Data Invariants
1. **PII Isolation (Split Collection)**: Full customer PII (`customer_name`, `customer_email`, `customer_phone`, `shipping_address`) lives strictly in `/orders/{orderRef}` and is readable/updatable ONLY by verified admins. Public order tracking reads `/order_lookups/{orderRef}` via single-document `get` only (`list` is strictly forbidden for non-admins) and contains zero PII.
2. **Atomic Order Creation**: Creating `/orders/{orderRef}` MUST happen atomically in a single `writeBatch` alongside `/order_lookups/{orderRef}` (enforced via `existsAfter`).
3. **Initial State Integrity**: Publicly created orders MUST start at `status == 'Awaiting Payment'`, enquiries at `'New'`, and wholesale applications at `'Pending Review'`. Public callers cannot inject `Payment Verified` or `Approved Trade`.
4. **Payment Rail Restriction**: `payment_method` MUST strictly belong to `['bank_transfer', 'btc', 'usdt_trc20', 'usdt_erc20', 'zip_money', 'afterpay', 'whatsapp']` (no card or PayPal values).
5. **Verified Admin Gate**: Admin privileges require `request.auth != null && request.auth.token.email_verified == true` AND either the bootstrapped owner email (`mbamimbacham65@gmail.com`) or an existing `/admins/$(request.auth.uid)` document.
6. **Strict Schema & Size Guards**: Every document ID matches `isValidId`, every string has explicit `.size()` bounds matching `firebase-blueprint.json`, every array is bounded (`<= 40`), timestamps enforce `request.time`, and shadow keys are rejected via `hasOnly`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **PII Scraping**: Unauthenticated or non-admin user calls `get` or `list` on `/orders` -> DENIED.
2. **Order Enumeration**: Unauthenticated user calls `list` on `/order_lookups` -> DENIED.
3. **Email Spoofing**: Caller with `email: "mbamimbacham65@gmail.com"` and `email_verified: false` accesses `/orders` or writes `/settings/storefront` -> DENIED.
4. **Self-Admin Escalation**: Authenticated non-admin creates `/admins/{theirUid}` -> DENIED.
5. **Status Forgery on Create**: Public buyer creates `/orders/AASD-20261231-1234` with `status: "Payment Verified"` -> DENIED.
6. **Disallowed Payment Rail**: Public buyer creates `/orders/AASD-20261231-1234` with `payment_method: "paypal"` -> DENIED.
7. **Orphaned Order Write**: Public buyer writes `/orders/AASD-20261231-1234` without atomically creating `/order_lookups/AASD-20261231-1234` -> DENIED.
8. **Shadow Field Injection**: Public buyer creates an enquiry with extra ghost field `isVerified: true` -> DENIED.
9. **ID Poisoning**: Caller attempts `create` with a 500-character or invalid-character `orderRef` -> DENIED.
10. **Timestamp Backdating**: Caller sends client-forged `createdAt` instead of `request.time` -> DENIED.
11. **Store Settings Tampering**: Non-admin attempts to overwrite `/settings/storefront` bank BSB or BTC wallet -> DENIED.
12. **Terminal State / Immutable Field Tampering**: Attempt to mutate `order_ref` or `createdAt` during an order update -> DENIED.
13. **Unauthorized Stock Manipulation**: Non-admin attempts to set `in_stock: false` or `price_aud: 1` on `/product_stock/{sku}` -> DENIED.
14. **Forged Admin Reply on Enquiry Create**: Public caller creates `/enquiries/ENQ-123456` with `admin_reply` or `repliedBy` pre-populated -> DENIED.
15. **Payment Proof Scraping / Spoofing**: Non-admin attempts to read `/payment_proofs` or submit a proof with `status: "Verified"` or for a non-existent `orderRef` -> DENIED.
16. **Cross-User Garage Tampering**: Authenticated user A attempts to read or write `/customer_profiles/{userB_uid}` -> DENIED.
17. **Oversized Garage / Order Ref Injection**: Authenticated user attempts to write >12 vehicles or >50 order refs into `/customer_profiles/{uid}` -> DENIED.

