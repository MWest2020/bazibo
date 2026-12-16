// One code for all our apps (Mark, 16 Dec 2026: "Ja bouwen. Straks moet een aankoop overal onze apps kunnen
// vrijgeven, zolang het niet in strijd is met de T&C van de stores. En we moeten een mechanisme hebben dat een
// code niet x keer gebruikt wordt, en daar moeten we duidelijk over zijn."). docs/reference/one-code-all-apps.md.
//
// Two parts, each behind its own release flag (both 'test' until Mark says "live"):
// - 'apparaten-vergeten' (web and apps): a parent frees the slots of a code on our server himself.
//   `forgetDevices` POSTs to FORGET_URL with the code, this device's random id, the app and a scope:
//   'others' (every other device of this code in this app; this one stays or gets counted) or 'this'
//   (this device's own slot, before a tablet is given away). The server counts at most DEVICE_LIMIT devices
//   per code per app. The activation call then also says which app it is (`app`, unlock-code.js `activate`).
// - 'app-code-ophalen' (the Android and iOS apps only): a parent whose full version comes from the store's own
//   purchase asks our issuer for the code of that purchase, to use it on the website and other devices.
//   `purchaseProof` reads the store's purchase record on the device (cordova-plugin-purchase 13.20: Google
//   Play's purchase token, or the App Store transaction id) and `claimCode` POSTs only that to CLAIM_URL,
//   with the store, the app's package and the product: nothing about the child, no device information,
//   no account. Never a price, a link or a word about buying outside the store (Google Play Payments policy;
//   App Store guidelines 3.1.1 and 3.1.3(b)).
//
// Every answer that is not a clear yes or no is "try later": our server being away never closes anything.
// Never logs a code, a token or an id.
import { ACTIVATE_URL, ACTIVATE_TIMEOUT_MS, parseCode } from './unlock-code.js';

/** This app's name for the issuer (Zirabo says 'zirabo'). */
export const APP_ID = 'bazibo';
/** The Android package and the iOS bundle id (the same string in both stores). */
export const APP_PACKAGE = 'work.westerweel.bazibo';
/** The one in-app product (unlock.js PRODUCT_ID; repeated so this module stays free of the shell). */
export const CLAIM_PRODUCT = 'unlock_all';
/** The two new addresses, each a single address (the CSP never names a whole host). */
export const FORGET_URL = 'https://api.westerweel.work/bazibo/devices/forget';
export const CLAIM_URL = 'https://api.westerweel.work/bazibo/store-claim';
/** Devices per code in its home app (where it was bought) and in each of our other apps (Mark, 16 Dec 2026). The
 *  server decides; these are only the defaults of the wording. A code's home is kept on the server (the code's
 *  format does not change): every code from bazibo.nl, Google Play or the App Store of Bazibo has home 'bazibo'. */
export const DEVICE_LIMIT = 10;
export const OTHER_APP_LIMIT = 3;
const HOME_RE = /^[a-z][a-z0-9-]{1,19}$/; // an app id of ours ('bazibo', 'zirabo', later more)
export const SCOPES = Object.freeze(['others', 'this']);

const TOKEN_RE = /^[A-Za-z0-9._:-]{8,1024}$/; // a Google Play purchase token
const TRANSACTION_RE = /^[A-Za-z0-9._-]{1,64}$/; // an App Store transaction id (digits)
const SKIP_STATES = new Set(['initiated', 'pending', 'cancelled']);
const VIRTUAL_IOS = 'appstore.application'; // StoreKit 1's whole-app receipt, not a purchase

/** One JSON POST with a timeout. Resolves { status, json } (json null when unreadable) or null (no network,
 *  a timeout, no fetch). Never throws. */
async function post(url, body, { fetchFn, timeoutMs }) {
  if (typeof fetchFn !== 'function') return null;
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  let timer;
  const late = new Promise((done) => {
    timer = setTimeout(() => {
      ctrl?.abort();
      done(null);
    }, timeoutMs);
  });
  try {
    return await Promise.race([
      (async () => {
        const res = await fetchFn(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
          credentials: 'omit',
          cache: 'no-store',
          referrerPolicy: 'no-referrer',
          signal: ctrl?.signal,
        });
        let json = null;
        try {
          json = await res.json();
        } catch {
          json = null;
        }
        return { status: res?.status, json: json && typeof json === 'object' ? json : null };
      })(),
      late,
    ]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const small = (n, min) => Number.isInteger(n) && n >= min && n <= 1000;

/** The server's optional count, { devices, limit, home? }, or null when it sent none (an older server) or nonsense.
 *  `limit` is this app's (10 at home, 3 in our other app); `home` only when the server named a known app. */
export function readCount(json) {
  if (!json || typeof json !== 'object') return null;
  const { devices, limit } = json;
  if (!small(devices, 0) || !small(limit, 1)) return null;
  const home = readHome(json);
  return home ? { devices, limit, home } : { devices, limit };
}

/** The code's home app from a reply, or null (older servers omit it; the wording then says Bazibo's). */
export const readHome = (json) => (typeof json?.home === 'string' && HOME_RE.test(json.home) ? json.home : null);

/** An app id as a name ('zirabo' -> 'Zirabo'). */
export const appName = (id) => (typeof id === 'string' && id ? id[0].toUpperCase() + id.slice(1) : '');

// ---------- forget devices ('apparaten-vergeten') ----------

/**
 * Forget devices of a code in this app. scope 'others': every other device (this one stays, or is counted
 * now); 'this': this device's own slot. Resolves { result, forgotten?, count? }:
 *   'ok'       200 {"status":"ok","forgotten":k,"devices":n,"limit":10}
 *   'unknown'  404 {"error":"unknown"}: scope 'this', and this device was never counted
 *   'revoked'  403 {"error":"revoked"}
 *   'invalid'  400 {"error":"invalid"} (or a scope we do not know: then nothing is sent)
 *   'later'    anything else: no network, a timeout, 429, 503 "off", 403 "origin", 5xx
 */
export async function forgetDevices(code, device, scope, { app = APP_ID, fetchFn = globalThis.fetch, timeoutMs = ACTIVATE_TIMEOUT_MS } = {}) {
  if (!SCOPES.includes(scope) || typeof code !== 'string' || typeof device !== 'string') return { result: 'invalid' };
  const r = await post(FORGET_URL, { code, device, app, scope }, { fetchFn, timeoutMs });
  if (!r) return { result: 'later' };
  if (r.status === 200) {
    const forgotten = Number.isInteger(r.json?.forgotten) && r.json.forgotten >= 0 ? r.json.forgotten : 0;
    return { result: 'ok', forgotten, count: readCount(r.json) };
  }
  if (r.status === 400) return { result: 'invalid' };
  if (r.status === 404 && r.json?.error === 'unknown') return { result: 'unknown' };
  if (r.status === 403 && r.json?.error === 'revoked') return { result: 'revoked' };
  return { result: 'later' };
}

// ---------- the code of a store purchase ('app-code-ophalen') ----------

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

/** The claim's body, exactly these keys (the issuer's contract), or null for anything that is not a proof. */
export function claimBody(proof) {
  if (proof?.store === 'play' && typeof proof.token === 'string' && TOKEN_RE.test(proof.token)) {
    return { store: 'play', package: APP_PACKAGE, product: CLAIM_PRODUCT, token: proof.token };
  }
  if (proof?.store === 'apple' && typeof proof.transaction === 'string' && TRANSACTION_RE.test(proof.transaction)) {
    return { store: 'apple', bundle: APP_PACKAGE, product: CLAIM_PRODUCT, transaction: proof.transaction };
  }
  return null;
}

/**
 * Ask the issuer for the code of this store purchase (asking again gives the same code). Resolves
 * { ok: true, code, home } (home null when the server did not say) or { ok: false, reason }:
 *   'no-purchase'  no proof on this device: nothing was sent
 *   'not-paid'     402: pending, cancelled or unknown to the store
 *   'refunded'     410
 *   'invalid'      400 {"error":"invalid"|"product"}
 *   'later'        anything else: 429, 502 "store", 503 "off", no network, a timeout, an answer without a code
 * `check(code)` (main.js: the offline signature check) may refuse a code; a refused code is 'later'.
 */
export async function claimCode(proof, { fetchFn = globalThis.fetch, timeoutMs = ACTIVATE_TIMEOUT_MS, check = null } = {}) {
  const body = claimBody(proof);
  if (!body) return { ok: false, reason: 'no-purchase' };
  const r = await post(CLAIM_URL, body, { fetchFn, timeoutMs });
  if (!r) return { ok: false, reason: 'later' };
  if (r.status === 200) {
    const p = parseCode(typeof r.json?.code === 'string' ? r.json.code : '');
    if (!p.ok || p.code !== r.json.code) return { ok: false, reason: 'later' };
    let good = true;
    try {
      good = check ? (await check(p.code)) !== false : true;
    } catch {
      good = false;
    }
    return good ? { ok: true, code: p.code, home: readHome(r.json) } : { ok: false, reason: 'later' };
  }
  if (r.status === 402) return { ok: false, reason: 'not-paid' };
  if (r.status === 410) return { ok: false, reason: 'refunded' };
  if (r.status === 400) return { ok: false, reason: 'invalid' };
  return { ok: false, reason: 'later' };
}

// ---------- the network these flags allow ----------

/**
 * The extra Content-Security-Policy main.js adds so that a flag that is off reaches nothing new (two policies
 * are both enforced: a later one can only narrow). index.html (shipped in the apps too) and app-csp.js allow
 * the three addresses: activation, forget and the store claim. The website never claims (that is the apps'
 * store purchase), so there the claim is always taken away again. Null: nothing to narrow.
 *   app:    inside the Android or iOS app (store-links.js inApp)
 *   counts: 'app-code-tellen' (the apps count a code at all)
 *   forget: 'apparaten-vergeten'
 *   claim:  'app-code-ophalen'
 */
export function narrowConnect({ app = false, counts = false, forget = false, claim = false } = {}) {
  const allowed = app ? [counts && ACTIVATE_URL, counts && forget && FORGET_URL, claim && CLAIM_URL].filter(Boolean) : [ACTIVATE_URL, forget && FORGET_URL].filter(Boolean);
  if (allowed.length === 3) return null;
  return ['connect-src', "'self'", ...allowed].join(' ');
}
