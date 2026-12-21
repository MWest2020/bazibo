// Builds app receipts for the tests (tests/ios-purchase.test.js): the same shapes as Apple's (a PKCS #7 container around
// a SET of attributes; BER indefinite lengths and a chunked OCTET STRING in the outer layers, as Apple writes them).
// Nothing here is signed: apple-receipt.js reads, it does not verify.

const len = (n) => (n < 0x80 ? [n] : n < 0x100 ? [0x81, n] : n < 0x10000 ? [0x82, n >> 8, n & 0xff] : [0x83, n >> 16, (n >> 8) & 0xff, n & 0xff]);
export const tlv = (tag, bytes) => [tag, ...len(bytes.length), ...bytes];
const indefinite = (tag, bytes) => [tag, 0x80, ...bytes, 0, 0];
const int = (n) => {
  const out = [];
  do {
    out.unshift(n & 0xff);
    n = Math.floor(n / 256);
  } while (n > 0);
  if (out[0] & 0x80) out.unshift(0);
  return tlv(0x02, out);
};
const utf8 = (s) => tlv(0x0c, [...new TextEncoder().encode(s)]);
const ia5 = (s) => tlv(0x16, [...new TextEncoder().encode(s)]);
const attr = (type, value) => tlv(0x30, [...int(type), ...int(1), ...tlv(0x04, value)]);
const set = (items) => tlv(0x31, items.flat());
const OID_SIGNED_DATA = tlv(0x06, [0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x07, 0x02]);
const OID_DATA = tlv(0x06, [0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x07, 0x01]);

/** One in-app purchase record (attribute 17). `cancelled`: a cancellation date (a refund). */
export function inApp({ product = 'unlock_all', transaction = '570002915255446', cancelled = null, noCancelField = false } = {}) {
  const fields = [
    attr(1701, int(1)), // quantity
    attr(1702, utf8(product)),
    attr(1703, utf8(transaction)),
    attr(1705, utf8(transaction)),
    attr(1704, ia5('2026-12-19T18:58:39Z')),
    ...(noCancelField ? [] : [attr(1712, ia5(cancelled || ''))]),
  ];
  return attr(17, set(fields));
}

/**
 * The receipt, base64. `purchases`: inApp() records. `ber`: Apple's outer layers with indefinite lengths and the
 * payload in a chunked OCTET STRING; otherwise plain DER.
 */
export function receipt({ bundle = 'work.westerweel.bazibo', purchases = [], ber = true } = {}) {
  const payload = set([attr(0, utf8('Production')), attr(2, utf8(bundle)), attr(3, utf8('1.20.1')), ...purchases, attr(12, ia5('2026-12-21T10:00:00Z'))]);
  const cert = tlv(0x30, [...tlv(0x30, [...int(2), ...tlv(0x31, tlv(0x30, [...tlv(0x06, [0x55, 0x04, 0x03]), ...utf8('Apple')]))])]);
  const signer = tlv(0x31, tlv(0x30, [...int(1), ...tlv(0x04, new Array(64).fill(7))]));
  let content;
  if (ber) {
    const half = Math.floor(payload.length / 2);
    const chunked = indefinite(0x24, [...tlv(0x04, payload.slice(0, half)), ...tlv(0x04, payload.slice(half))]);
    const encap = indefinite(0x30, [...OID_DATA, ...indefinite(0xa0, chunked)]);
    const signedData = indefinite(0x30, [...int(1), ...set([tlv(0x30, [])]), ...encap, ...indefinite(0xa0, cert), ...signer]);
    content = indefinite(0x30, [...OID_SIGNED_DATA, ...indefinite(0xa0, signedData)]);
  } else {
    const encap = tlv(0x30, [...OID_DATA, ...tlv(0xa0, tlv(0x04, payload))]);
    const signedData = tlv(0x30, [...int(1), ...set([tlv(0x30, [])]), ...encap, ...tlv(0xa0, cert), ...signer]);
    content = tlv(0x30, [...OID_SIGNED_DATA, ...tlv(0xa0, signedData)]);
  }
  return Buffer.from(content).toString('base64');
}
