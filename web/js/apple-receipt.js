// The App Store's own record of the full version, read on the iPhone or iPad from the app receipt (the file
// StoreKit keeps beside the app, `Bundle.appStoreReceiptURL`; cordova-plugin-purchase hands it to the page as base64
// in its application receipt's `nativeData.appStoreReceipt`). Nothing is sent anywhere and nothing is verified here:
// it only answers "does this device's receipt list the product", so the iOS app knows at a start what StoreKit 1
// does not report by itself (bazibo #501: a purchase finished on an earlier launch is never reported again, so the
// app relocked every buyer at the next start).
//
// The receipt is a PKCS #7 container (BER: Apple uses indefinite lengths and chunked OCTET STRINGs in the outer
// layers) around a SET of attributes, each SEQUENCE { INTEGER type, INTEGER version, OCTET STRING value }. Type 2 is
// the bundle id; every type 17 is one in-app purchase, whose value is again such a SET: 1702 the product id (a
// UTF8String), 1712 the cancellation date (an IA5String, empty or absent when the purchase stands).
// Its own module without imports (billing-native.js reads it).

const MAX_NODES = 20000; // elements read per receipt; a receipt has a few hundred, a garbled one stops here
const MAX_DEPTH = 24; // nesting, counted through indefinite lengths, chunks and OCTET STRING contents

/** Thrown when a receipt needs more than MAX_NODES elements or MAX_DEPTH levels: the answer is then 'none'. */
const TOO_MUCH = new Error('receipt too large or too deep');

/** A budget shared by every read of one receipt. */
const budget = () => ({ nodes: 0 });
function spend(cost, depth) {
  if (++cost.nodes > MAX_NODES || depth > MAX_DEPTH) throw TOO_MUCH;
}

/** One BER element at `pos` of `b`: { tag, constructed, start, end, next } (content is b[start, end)), or null. */
function readTlv(b, pos, limit, cost, depth = 0) {
  spend(cost, depth);
  if (pos + 2 > limit) return null;
  const first = b[pos];
  let p = pos + 1;
  let tag = first;
  if ((first & 0x1f) === 0x1f) {
    // high tag number form (never in a receipt): at most three bytes, the last without its high bit
    let n = 0;
    for (let i = 0; ; i++) {
      if (p >= limit || i >= 3) return null;
      const byte = b[p++];
      n = (n << 7) | (byte & 0x7f);
      if (!(byte & 0x80)) break;
    }
    tag = 0x100000 | n;
  }
  if (p >= limit) return null;
  const constructed = (first & 0x20) !== 0;
  const lb = b[p++];
  if (lb === 0x80) {
    // indefinite length: constructed only, the content runs to the end-of-contents octets 00 00
    if (!constructed) return null;
    let q = p;
    for (;;) {
      if (q + 2 > limit) return null;
      if (b[q] === 0 && b[q + 1] === 0) return { tag, constructed, start: p, end: q, next: q + 2 };
      const child = readTlv(b, q, limit, cost, depth + 1);
      if (!child) return null;
      q = child.next;
    }
  }
  let len = lb;
  if (lb & 0x80) {
    const n = lb & 0x7f;
    if (n < 1 || n > 4 || p + n > limit) return null;
    len = 0;
    for (let i = 0; i < n; i++) len = len * 256 + b[p + i];
    p += n;
  }
  if (p + len > limit) return null;
  return { tag, constructed, start: p, end: p + len, next: p + len };
}

/** The children of a constructed element (null when they do not fill it exactly). */
function children(b, el, cost, depth) {
  const out = [];
  let p = el.start;
  while (p < el.end) {
    const c = readTlv(b, p, el.end, cost, depth + 1);
    if (!c) return null;
    out.push(c);
    p = c.next;
  }
  return out;
}

/** The bytes of an OCTET STRING, primitive (0x04) or chunked (0x24, BER), or null when it is not a well-formed one. */
function octets(b, el, cost, depth) {
  if (el.tag === 0x04) return b.subarray(el.start, el.end);
  if (el.tag !== 0x24) return null;
  const list = children(b, el, cost, depth);
  if (!list) return null;
  const parts = [];
  for (const c of list) {
    const o = octets(b, c, cost, depth + 1);
    if (!o) return null;
    parts.push(o);
  }
  const out = new Uint8Array(parts.reduce((n, x) => n + x.length, 0));
  let p = 0;
  for (const x of parts) {
    out.set(x, p);
    p += x.length;
  }
  return out;
}

/** A small non-negative INTEGER, or null. */
function integer(b, el) {
  const n = el.end - el.start;
  if (el.constructed || n < 1 || n > 4 || b[el.start] & 0x80) return null;
  let v = 0;
  for (let i = el.start; i < el.end; i++) v = v * 256 + b[i];
  return v;
}

/** A SET of receipt attributes as [{ type, value: Uint8Array }], or null when `el` is not one. */
function attributes(b, el, cost, depth) {
  if (el.tag !== 0x31 || !el.constructed) return null;
  const list = children(b, el, cost, depth);
  if (!list || !list.length) return null;
  const out = [];
  for (const seq of list) {
    if (seq.tag !== 0x30 || !seq.constructed) return null;
    const f = children(b, seq, cost, depth + 1);
    if (!f || f.length !== 3 || f[0].tag !== 0x02 || f[1].tag !== 0x02 || (f[2].tag !== 0x04 && f[2].tag !== 0x24)) return null;
    const type = integer(b, f[0]);
    const value = octets(b, f[2], cost, depth + 2);
    if (type === null || !value) return null;
    out.push({ type, value });
  }
  return out;
}

/** The string inside an attribute value (a UTF8String or IA5String, DER), or null. */
function text(value, cost) {
  const el = readTlv(value, 0, value.length, cost);
  if (!el || el.constructed || (el.tag !== 0x0c && el.tag !== 0x16)) return null;
  try {
    return new TextDecoder().decode(value.subarray(el.start, el.end));
  } catch {
    return null;
  }
}

function decodeBase64(s) {
  if (typeof s !== 'string' || s.length < 16 || s.length > 4_000_000) return null;
  try {
    const bin = globalThis.atob(s.replace(/\s+/g, ''));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

/** The receipt's payload: the first SET of attributes that has the bundle id (type 2), searched through the container. */
function payload(b, cost) {
  const walk = (bytes, from, to, depth) => {
    let p = from;
    while (p < to) {
      const el = readTlv(bytes, p, to, cost, depth);
      if (!el) return null;
      const attrs = attributes(bytes, el, cost, depth);
      if (attrs && attrs.some((a) => a.type === 2)) return attrs;
      if (el.tag === 0x04 || el.tag === 0x24) {
        // an OCTET STRING: the signed content (the payload's DER) sits in one
        const inner = octets(bytes, el, cost, depth);
        const found = inner && inner.length > 2 ? walk(inner, 0, inner.length, depth + 1) : null;
        if (found) return found;
      } else if (el.constructed) {
        const found = walk(bytes, el.start, el.end, depth + 1);
        if (found) return found;
      }
      p = el.next;
    }
    return null;
  };
  return walk(b, 0, b.length, 0);
}

/**
 * What the app receipt (base64) says about `productId`:
 *   'owned'      an in-app purchase of it without a cancellation date (the date empty or absent)
 *   'cancelled'  only purchases of it that Apple cancelled (refunded, or Family Sharing withdrawn)
 *   'none'       no purchase of it, a receipt of another bundle, or no readable receipt
 * Never throws; a receipt too large or too deep to read within MAX_NODES / MAX_DEPTH is 'none'.
 */
export function appleReceiptState(base64, productId, bundleId = null) {
  try {
    const cost = budget();
    const b = decodeBase64(base64);
    const attrs = b && payload(b, cost);
    if (!attrs) return 'none';
    if (bundleId) {
      const bundle = attrs.find((a) => a.type === 2);
      if (!bundle || text(bundle.value, cost) !== bundleId) return 'none';
    }
    let cancelled = false;
    for (const a of attrs) {
      if (a.type !== 17) continue;
      const el = readTlv(a.value, 0, a.value.length, cost);
      const iap = el && el.next === a.value.length && attributes(a.value, el, cost, 1);
      if (!iap) continue;
      const product = iap.find((x) => x.type === 1702);
      if (!product || text(product.value, cost) !== productId) continue;
      const cancel = iap.find((x) => x.type === 1712);
      if (cancel && text(cancel.value, cost)) cancelled = true;
      else return 'owned';
    }
    return cancelled ? 'cancelled' : 'none';
  } catch {
    return 'none';
  }
}
