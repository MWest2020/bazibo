// The store's proof of a purchase, read on the device (one code for all our apps, 'app-code-ophalen'; code-devices.js,
// docs/reference/one-code-all-apps.md). Its own module without imports: billing-native.js reads it, and billing-native.js
// is imported by store-links.js, which unlock-code.js imports (an import of code-devices.js from billing-native.js made a
// cycle that broke the app's start).

/** The one in-app product (unlock.js PRODUCT_ID; repeated so this module imports nothing). */
export const CLAIM_PRODUCT = 'unlock_all';
export const TOKEN_RE = /^[A-Za-z0-9._:-]{8,1024}$/; // a Google Play purchase token
export const TRANSACTION_RE = /^[A-Za-z0-9._-]{1,64}$/; // an App Store transaction id (digits)
const SKIP_STATES = new Set(['initiated', 'pending', 'cancelled']);
const VIRTUAL_IOS = 'appstore.application'; // StoreKit 1's whole-app receipt, not a purchase

/**
 * The store's proof of the full version, read from cordova-plugin-purchase's local receipts (`store.localReceipts`):
 *   'play'  { store: 'play', token }        the purchase token (GooglePlay receipt `purchaseToken`, or the
 *                                            transaction's `nativePurchase.purchaseToken`)
 *   'apple' { store: 'apple', transaction } the transaction's `originalTransactionId`, else its `transactionId`
 *                                            (StoreKit 1; never the whole-app receipt's virtual transaction)
 * Only a transaction of CLAIM_PRODUCT that is not pending or cancelled. Null when there is none. Nothing else
 * of the receipt is read.
 */
export function purchaseProof(receipts, platform) {
  if (!Array.isArray(receipts) || (platform !== 'play' && platform !== 'apple')) return null;
  for (const receipt of receipts) {
    const list = Array.isArray(receipt?.transactions) ? receipt.transactions : [];
    for (const tx of list) {
      if (!tx || !Array.isArray(tx.products) || !tx.products.some((p) => p?.id === CLAIM_PRODUCT)) continue;
      if (SKIP_STATES.has(tx.state) || tx.isPending === true) continue;
      if (platform === 'play') {
        const token = [tx.nativePurchase?.purchaseToken, tx.parentReceipt?.purchaseToken, receipt.purchaseToken].find((v) => typeof v === 'string' && TOKEN_RE.test(v));
        if (token) return { store: 'play', token };
      } else {
        if (tx.transactionId === VIRTUAL_IOS) continue;
        const id = [tx.originalTransactionId, tx.transactionId].find((v) => typeof v === 'string' && TRANSACTION_RE.test(v));
        if (id) return { store: 'apple', transaction: id };
      }
    }
  }
  return null;
}
