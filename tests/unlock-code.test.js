// The website's unlock code (web/js/unlock-code.js): strict parsing, the Ed25519 signature checked
// offline, the revocation list, the deep link, the one activation call, the adapter that opens the
// games through createUnlock like a purchase, the transfer round trip, and that none of it can run
// in the app. Every code here is signed with a key made in this test: the real private key is never
// read (the verifier takes the public key as a parameter).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import {
  CODE_PREFIX,
  CODE_CHARS,
  MAX_INPUT,
  UNLOCK_PUBLIC_KEY,
  PAY_URL,
  WEB_PRICE,
  ACTIVATE_URL,
  DEVICE_KEY,
  b64urlEncode,
  b64urlDecode,
  extractCode,
  looksLikeCode,
  parseCode,
  verifyCode,
  takeUnlockParam,
  webCodeAllowed,
  activate,
  deviceId,
  createCodeBilling,
} from '../web/js/unlock-code.js';
import { REVOKED } from '../web/js/revoked.js';
import { createUnlock } from '../web/js/unlock.js';
import { inApp } from '../web/js/store-links.js';
import { encodeSave, decodeText, sanitizePayload, mergeTransfer, replaceTransfer, payloadOf } from '../web/js/transfer.js';
import * as storage from '../web/js/storage.js';

const WEB = fileURLToPath(new URL('../web/', import.meta.url));
const subtle = globalThis.crypto.subtle;
const ED = { name: 'Ed25519' };
const CONTEXT = new TextEncoder().encode('bazibo-unlock-v1');

const keys = await subtle.generateKey(ED, true, ['sign', 'verify']);
const PUB = b64urlEncode(new Uint8Array(await subtle.exportKey('raw', keys.publicKey)));
const other = await subtle.generateKey(ED, true, ['sign', 'verify']);
const OTHER_PUB = b64urlEncode(new Uint8Array(await subtle.exportKey('raw', other.publicKey)));

function payloadBytes({ version = 1, product = 1, day = 20419, id = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] } = {}) {
  const p = new Uint8Array(16);
  p[0] = version;
  p[1] = product;
  p[2] = (day >>> 24) & 0xff;
  p[3] = (day >>> 16) & 0xff;
  p[4] = (day >>> 8) & 0xff;
  p[5] = day & 0xff;
  p.set(id, 6);
  return p;
}

async function sign(payload, key = keys.privateKey) {
  const data = new Uint8Array(CONTEXT.length + payload.length);
  data.set(CONTEXT);
  data.set(payload, CONTEXT.length);
  return new Uint8Array(await subtle.sign(ED, key, data));
}

async function makeCode(opts = {}, key) {
  const p = payloadBytes(opts);
  return `${CODE_PREFIX}${b64urlEncode(p)}.${b64urlEncode(await sign(p, key))}`;
}

const verify = (code, opts = {}) => verifyCode(code, { publicKey: PUB, ...opts });
const VALID = await makeCode();
const ID_HEX = '0102030405060708090a';

/** The code with one character changed (never the same code: a signature can end in 'AA'). */
const flipAt = (code, i) => code.slice(0, i) + (code[i] === 'A' ? 'B' : 'A') + code.slice(i + 1);

test('base64url: round trip, one spelling only, no padding', () => {
  for (const n of [16, 32, 64]) {
    const bytes = Uint8Array.from({ length: n }, (_, i) => (i * 37 + 11) & 0xff);
    const text = b64urlEncode(bytes);
    assert.equal(text.length, Math.ceil((n * 4) / 3));
    assert.deepEqual(b64urlDecode(text, n), bytes);
  }
  const t16 = b64urlEncode(new Uint8Array(16));
  assert.equal(b64urlDecode(`${t16}==`, 16), null); // padding
  assert.equal(b64urlDecode(t16.slice(0, -1) + 'B', 16), null); // unused bits set: another spelling
  assert.equal(b64urlDecode(t16.slice(0, -1) + '+', 16), null); // plain base64
  assert.equal(b64urlDecode(t16.slice(0, -1) + '/', 16), null);
  assert.equal(b64urlDecode(t16 + 'A', 16), null);
  assert.equal(b64urlDecode(123, 16), null);
});

test('the real public key is a raw 32-byte key; the payment and activation addresses are fixed', () => {
  assert.equal(b64urlDecode(UNLOCK_PUBLIC_KEY, 32)?.length, 32);
  // the Stripe Payment Link: empty ("binnenkort") until the live link exists, never a test-mode link
  assert.ok(PAY_URL === '' || /^https:\/\/buy\.stripe\.com\/(?!test_)[A-Za-z0-9]+$/.test(PAY_URL), PAY_URL);
  assert.equal(WEB_PRICE, '€1');
  assert.equal(ACTIVATE_URL, 'https://api.westerweel.work/bazibo/activate');
  assert.equal(CODE_CHARS, 114);
  assert.equal(VALID.length, CODE_CHARS);
});

test('a valid code passes, with its id and day; the same code in a link or wrapped by a mail too', async () => {
  const r = await verify(VALID);
  assert.deepEqual(r, { ok: true, code: VALID, id: ID_HEX, day: 20419 });
  assert.equal((await verify(`  ${VALID}\n`)).ok, true);
  assert.equal((await verify(`${VALID.slice(0, 50)}\n${VALID.slice(50)}`)).ok, true);
  assert.equal((await verify(`${VALID.slice(0, 50)}\u200B${VALID.slice(50)}\uFEFF`)).ok, true); // zero-width spaces from a mail
  assert.equal((await verify(`https://bazibo.nl/?unlock=${VALID}`)).ok, true);
  assert.equal((await verify(`https://bazibo.nl/#unlock=${VALID}`)).ok, true);
  assert.equal(looksLikeCode(`https://bazibo.nl/#unlock=${VALID}`), true);
  assert.equal((await verify(`https://mwest2020.github.io/bazibo/?lang=nl&unlock=${VALID}#x`)).ok, true);
  assert.equal(extractCode(`https://bazibo.nl/?other=${VALID}`), null);
  assert.equal(looksLikeCode(VALID), true);
  assert.equal(looksLikeCode(`https://bazibo.nl/?unlock=${VALID}`), true);
  assert.equal(looksLikeCode('BZ1ABCD0101:XYZ'), false); // a transfer part
});

test('every byte flip fails: payload and signature, each bit position of each byte', async () => {
  const p = payloadBytes();
  const sig = await sign(p);
  const bytes = new Uint8Array([...p, ...sig]);
  for (let i = 0; i < bytes.length; i++) {
    for (const bit of [0x01, 0x80]) {
      const b = bytes.slice();
      b[i] ^= bit;
      const code = `${CODE_PREFIX}${b64urlEncode(b.subarray(0, 16))}.${b64urlEncode(b.subarray(16))}`;
      const r = await verify(code);
      assert.equal(r.ok, false, `byte ${i} bit ${bit} still passes`);
      assert.ok(['signature', 'version', 'product'].includes(r.reason), r.reason);
    }
  }
});

test('every changed character of the code fails', async () => {
  for (let i = 0; i < VALID.length; i++) {
    const ch = VALID[i];
    const alt = ch === 'A' ? 'B' : ch === '.' ? '-' : 'A';
    const r = await verify(VALID.slice(0, i) + alt + VALID.slice(i + 1));
    assert.equal(r.ok, false, `character ${i} changed still passes`);
  }
});

test('wrong version, product, prefix or length fails; padding and oversized input are refused', async () => {
  assert.deepEqual(await verify(await makeCode({ version: 2 })), { ok: false, reason: 'version' });
  assert.deepEqual(await verify(await makeCode({ version: 0 })), { ok: false, reason: 'version' });
  assert.deepEqual(await verify(await makeCode({ product: 2 })), { ok: false, reason: 'product' });
  const body = VALID.slice(CODE_PREFIX.length);
  for (const bad of [`BZB2.${body}`, `bzb1.${body}`, `BZ1.${body}`, `BZB1${body}`, body]) {
    assert.equal((await verify(bad)).reason, 'format', bad.slice(0, 8));
  }
  assert.equal((await verify(VALID + 'A')).reason, 'format');
  assert.equal((await verify(VALID.slice(0, -1))).reason, 'format');
  assert.equal((await verify(VALID + '=')).reason, 'format');
  const [pre, pay, sig] = VALID.split('.');
  assert.equal((await verify(`${pre}.${pay}==.${sig}`)).reason, 'format');
  assert.equal((await verify(`${pre}.${pay}.${sig}==`)).reason, 'format');
  assert.equal((await verify(`${pre}.${pay.replace(/-/g, '+')}.${sig.replace(/_/g, '/')}`)).ok, pay.includes('-') || sig.includes('_') ? false : true);
  assert.equal((await verify(VALID + ' '.repeat(MAX_INPUT))).reason, 'format');
  assert.equal((await verify('x'.repeat(10_000))).reason, 'format');
  for (const odd of [null, undefined, 42, {}, [], '', 'BZB1.', 'BZB1..']) assert.equal((await verify(odd)).ok, false);
  assert.deepEqual(parseCode(VALID + '\u0000'), { ok: false, reason: 'format' });
});

test('a code signed by another key fails; a browser without Ed25519 is told so, not "wrong"', async () => {
  assert.deepEqual(await verify(await makeCode({}, other.privateKey)), { ok: false, reason: 'signature' });
  assert.equal((await verifyCode(VALID, { publicKey: OTHER_PUB })).reason, 'signature');
  assert.equal((await verifyCode(VALID)).reason, 'signature'); // the real key never signed this test code
  const old = { importKey: async () => Promise.reject(new DOMException('Unrecognized name', 'NotSupportedError')), verify: async () => true };
  assert.deepEqual(await verify(VALID, { subtle: old }), { ok: false, reason: 'unsupported' });
  assert.deepEqual(await verify(VALID, { subtle: null }), { ok: false, reason: 'unsupported' });
  // a garbled code is "wrong" even in an old browser: the shape is checked first
  assert.equal((await verify('BZB1.nope', { subtle: old })).reason, 'format');
});

test('revocation: a revoked id is refused (after the signature), the list holds only ids', async () => {
  assert.deepEqual(await verify(VALID, { revoked: [ID_HEX] }), { ok: false, reason: 'revoked' });
  assert.deepEqual(await verify(VALID, { revoked: [ID_HEX.toUpperCase()] }), { ok: false, reason: 'revoked' });
  assert.equal((await verify(VALID, { revoked: ['ffffffffffffffffffff'] })).ok, true);
  // a forged code with a revoked id is "wrong", not "revoked"
  assert.equal((await verify(await makeCode({}, other.privateKey), { revoked: [ID_HEX] })).reason, 'signature');
  assert.ok(Array.isArray(REVOKED) && Object.isFrozen(REVOKED));
  for (const id of REVOKED) assert.match(id, /^[0-9a-f]{20}$/);
});

// ---------- the deep link ----------

function standIn(href, extra = {}) {
  const calls = [];
  const win = {
    location: new URL(href),
    history: {
      state: { k: 1 },
      replaceState(state, title, url) {
        calls.push(url);
        win.location = new URL(url, win.location.href);
      },
    },
    ...extra,
  };
  return { win, calls };
}

test('the deep link: #unlock= (the mail) and ?unlock= (before) are taken and removed, the rest stays', () => {
  const frag = standIn(`https://bazibo.nl/#unlock=${VALID}`);
  assert.equal(takeUnlockParam(frag.win), VALID);
  assert.deepEqual(frag.calls, ['/']);
  const fragTest = standIn(`https://bazibo.nl/?test&lang=en#unlock=${VALID}`);
  assert.equal(takeUnlockParam(fragTest.win), VALID);
  assert.deepEqual(fragTest.calls, ['/?test&lang=en']);
  const fragMore = standIn(`https://mwest2020.github.io/bazibo/#x=1&unlock=${VALID}`);
  assert.equal(takeUnlockParam(fragMore.win), VALID);
  assert.deepEqual(fragMore.calls, ['/bazibo/#x=1']);
  const { win, calls } = standIn(`https://bazibo.nl/?test&unlock=${VALID}&lang=en#top`);
  assert.equal(takeUnlockParam(win), VALID);
  assert.deepEqual(calls, ['/?test&lang=en#top']);
  assert.equal(win.location.href.includes('unlock'), false);
  // both: the fragment wins, both are removed
  const both = standIn(`https://bazibo.nl/?unlock=old#unlock=${VALID}`);
  assert.equal(takeUnlockParam(both.win), VALID);
  assert.deepEqual(both.calls, ['/']);
  assert.equal(takeUnlockParam(standIn('https://bazibo.nl/#top').win), null);
  const alone = standIn(`https://mwest2020.github.io/bazibo/?unlock=${VALID}`);
  assert.equal(takeUnlockParam(alone.win), VALID);
  assert.deepEqual(alone.calls, ['/bazibo/']);
  const none = standIn('https://bazibo.nl/?lang=nl');
  assert.equal(takeUnlockParam(none.win), null);
  assert.deepEqual(none.calls, []);
  const empty = standIn('https://bazibo.nl/?unlock=');
  assert.equal(takeUnlockParam(empty.win), '');
  assert.deepEqual(empty.calls, ['/']);
  const long = standIn(`https://bazibo.nl/?unlock=${'A'.repeat(5000)}`);
  assert.equal(takeUnlockParam(long.win).length, MAX_INPUT);
});

test('native hidden: in the app the deep link, the code and the payment link do not exist', () => {
  const apps = [
    { Capacitor: { isNativePlatform: () => true }, href: `https://bazibo.nl/?unlock=${VALID}` },
    { Capacitor: { isNativePlatform: () => true }, href: `https://bazibo.nl/#unlock=${VALID}` },
    { href: `https://localhost/#unlock=${VALID}` },
    { href: `https://localhost/?unlock=${VALID}` },
    { href: `capacitor://localhost/?unlock=${VALID}` },
  ];
  for (const a of apps) {
    const { win, calls } = standIn(a.href, a.Capacitor ? { Capacitor: a.Capacitor } : {});
    assert.equal(webCodeAllowed(win), false, a.href);
    assert.equal(takeUnlockParam(win), null);
    assert.deepEqual(calls, [], 'the app leaves its address alone');
  }
  for (const href of ['https://bazibo.nl/', 'https://mwest2020.github.io/bazibo/', 'http://127.0.0.1:8080/']) {
    assert.equal(webCodeAllowed(standIn(href).win), true, href);
  }
  assert.equal(webCodeAllowed(null), false);
});

test('native hidden: main.js builds the website\'s code adapter only on the website, and its UI only from it', () => {
  const main = readFileSync(join(WEB, 'js/main.js'), 'utf8');
  // the store in the app (Android: with code entry), the website's code only when not the app, otherwise nothing
  // (the partner build first: its full version is built in, partner-build.js, the Android app only)
  assert.match(main, /const billing = PARTNER_FULL\s*\?\s*fullBuiltIn\s*:\s*isNativeApp\(\)\s*\?\s*storePurchaseAllowed\(window\) \? appStore\(\) : noBilling\s*:\s*WEB_CODE\s*\?\s*codeBilling\(counted\)/);
  assert.match(main, /const counted = \{\s*activate: \(code\) => activate\(code, deviceId\(\)\),/);
  assert.match(main, /const WEB_CODE = webCodeAllowed\(window\);/);
  assert.equal(main.match(/createCodeBilling\(/g).length, 1);
  // the Android app: the same offline check, only next to its store purchase; the activation call only
  // with the release flag 'app-code-tellen' (#174), otherwise none
  assert.match(main, /appCodeAllowed\(window, isOn\('app-code-ios'\)\) \? withCodeEntry\(createNativeBilling\(\), codeBilling\(APP_COUNTS \? appCounted : offlineOnly\)\) : createNativeBilling\(\)/);
  assert.match(main, /const offlineOnly = \{ activate: async \(\) => 'offline', online: \(\) => false \};/);
  assert.match(main, /const APP_COUNTS = isOn\('app-code-tellen'\);/);
  assert.match(main, /const appCounted = \{ \.\.\.counted, onlyPending: true \};/);
  assert.equal(main.match(/activate\(code, deviceId\(\)\)/g).length, 1, 'one activation call, shared by the website and the app');
  // every way to the website's code UI and the payment link hangs on the code adapter
  assert.match(main, /if \(unlock\.kind === 'code'\) \{\s*\/\/ the website/);
  assert.match(main, /onCode: unlock\.kind === 'code' \|\| playCode\(\) \?/); // the iOS app: typed or pasted only (#163)
  assert.match(main, /if \(unlock\.kind === 'code'\) \{\s*\/\/ the mail's link first/);
  assert.equal(main.match(/showWebFull\b/g).length, 2, 'showWebFull is defined once and reached once (behind askParent)');
  assert.match(main, /askParent\(showWebFull\)/);
  assert.equal(main.match(/openPayPage\b/g).length, 2);
  // how it works, before the payment page; without a link only "Ik heb al een code"
  assert.match(main, /steps: \[t\('code\.step1'\), t\('code\.step2', price\), t\('code\.step3'\), t\('code\.step4'\)\]/);
  assert.match(main, /if \(!payUrl\(\)\) \{/);
  // the static page has none of it: the parents' button and the payment link exist only once JS puts them there
  const html = readFileSync(join(WEB, 'index.html'), 'utf8');
  assert.doesNotMatch(html, /buymeacoffee|stripe\.com|ik heb (al )?een code|BZB1/i);
  assert.match(html, /<div id="ov-parents" class="ov-parents" hidden><\/div>/);
  // Settings has a lasting way in for a parent with a code, built by JS for the code adapter only
  assert.match(main, /if \(unlock\.kind === 'code'\) codeButton\(\)\.hidden = unlock\.owned;/);
  assert.match(main, /askParent\(\(\) => askCode\(\)\)/);
  assert.doesNotMatch(html, /btn-code|settings\.haveCode/);
  // the mail's link in an open tab: listened to from the start, redeemed once ready, web only
  assert.match(main, /if \(WEB_CODE\) \{\s*window\.addEventListener\('hashchange'/);
});

test('only unlock-code.js names the payment page and the activation endpoint (and the CSP its host)', () => {
  const files = [];
  const walk = (dir) => {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(js|html|css|json|webmanifest)$/.test(f)) files.push(p);
    }
  };
  walk(WEB);
  for (const f of files) {
    const s = readFileSync(f, 'utf8');
    const rel = f.slice(WEB.length);
    assert.doesNotMatch(s, /buymeacoffee\.com/i, `${rel} still names Buy Me a Coffee's address`);
    if (/buy\.stripe\.com/i.test(s)) assert.equal(rel, 'js/unlock-code.js', `${rel} names the payment link`);
    const outsideWebOnly = s.replace(/<(section|li)\b[^>]*\bdata-web-only hidden>[\s\S]*?<\/\1>/g, '');
    if (/api\.westerweel\.work/.test(outsideWebOnly)) assert.ok(['js/unlock-code.js', 'index.html', 'js/app-csp.js'].includes(rel), `${rel} names the activation host`);
  }
});

test('native hidden: the parents\' pages speak of the web code only in data-web-only blocks, shown by store-links.js', () => {
  const pages = ['nl/privacy/index.html', 'en/privacy/index.html', 'nl/voorwaarden/index.html', 'en/terms/index.html', 'nl/vragen/index.html', 'en/help/index.html'];
  for (const page of pages) {
    const s = readFileSync(join(WEB, page), 'utf8');
    assert.match(s, /data-web-only hidden/, `${page} has its web-only part`);
    assert.match(s, /<script type="module" src="\.\.\/\.\.\/js\/store-links\.js"><\/script>/, `${page} loads store-links.js`);
    assert.match(s, /script-src 'self'/);
    // every element that says data-web-only also ships hidden
    for (const m of s.matchAll(/<[a-z]+\b[^>]*data-web-only[^>]*>/g)) assert.match(m[0], /\bhidden\b/, `${page}: ${m[0]}`);
    const rest = elementsOutside(s, 'data-web-only');
    assert.doesNotMatch(rest, /Buy Me a Coffee|buymeacoffee|Stripe|api\.westerweel|met een code|with a .?1 code|code van|Bazibo-code|Bazibo code|op de website|on the website|voor spelen in de browser|for playing in the browser|liever in de app|better to buy|kopen in de app of|buying in the app or|in de browser kopen|buy in the browser/i, `${page}: the web code is mentioned where the app shows it`);
  }
});

test('the app\'s own CSP: app-csp.js allows only the activation address, exactly where inApp is true', () => {
  const src = readFileSync(join(WEB, 'js/app-csp.js'), 'utf8');
  const cases = [
    { Capacitor: { isNativePlatform: () => true }, location: { protocol: 'https:', hostname: 'bazibo.nl' } },
    { location: { protocol: 'https:', hostname: 'localhost' } },
    { location: { protocol: 'capacitor:', hostname: 'localhost' } },
    { location: { protocol: 'https:', hostname: 'bazibo.nl' } },
    { location: { protocol: 'https:', hostname: 'mwest2020.github.io' } },
    { location: { protocol: 'http:', hostname: '127.0.0.1' } },
    { Capacitor: { isNativePlatform: () => false }, location: { protocol: 'https:', hostname: 'bazibo.nl' } },
  ];
  for (const win of cases) {
    const added = [];
    const document = {
      head: { appendChild: (el) => added.push(el) },
      createElement: () => ({ setAttribute() {} }),
    };
    vm.runInNewContext(src, { window: win, document });
    assert.equal(added.length, inApp(win) ? 1 : 0, JSON.stringify(win.location));
    if (added.length) {
      assert.equal(added[0].httpEquiv, 'Content-Security-Policy');
      assert.equal(added[0].content, "connect-src 'self' https://api.westerweel.work/bazibo/activate");
    }
  }
  // with 'app-code-tellen' off, main.js narrows the app to its own origin again (#174)
  const main = readFileSync(join(WEB, 'js/main.js'), 'utf8');
  assert.match(main, /if \(inApp\(window\) && !APP_COUNTS\) \{\s*const meta = document\.createElement\('meta'\);\s*meta\.httpEquiv = 'Content-Security-Policy';\s*meta\.content = "connect-src 'self'";/);
  assert.ok(main.indexOf('const APP_COUNTS') < main.indexOf('async function boot('), 'narrowed before anything starts');
  const html = readFileSync(join(WEB, 'index.html'), 'utf8');
  const head = html.slice(0, html.indexOf('</head>'));
  const csp = head.indexOf('http-equiv="Content-Security-Policy"');
  const appCsp = head.indexOf('<script src="js/app-csp.js"></script>');
  assert.ok(csp > 0 && appCsp > csp, 'app-csp.js comes right after the CSP');
  assert.equal(head.slice(0, appCsp).includes('<script'), false, 'no script runs before app-csp.js');
  assert.match(head, /connect-src 'self' https:\/\/api\.westerweel\.work\/bazibo\/activate;/); // the one address, not the whole host
});

// ---------- activation ----------

function fakeFetch(answer) {
  const calls = [];
  const fn = async (url, init) => {
    calls.push({ url, init, body: JSON.parse(init.body) });
    if (answer === 'throw') throw new TypeError('Failed to fetch');
    if (answer === 'hang') return new Promise(() => {});
    const [status, body] = Array.isArray(answer) ? answer : [answer, null];
    return { status, json: async () => (body === null ? Promise.reject(new SyntaxError('not JSON')) : body) };
  };
  fn.calls = calls;
  return fn;
}

test('activation: one POST with the code and the device id; 200, 409, 403 revoked and 400 count, anything else is "offline"', async () => {
  const f = fakeFetch([200, { status: 'ok' }]);
  assert.equal(await activate(VALID, 'd'.repeat(32), { fetchFn: f }), 'ok');
  assert.equal(f.calls.length, 1);
  const [{ url, init, body }] = f.calls;
  assert.equal(url, ACTIVATE_URL);
  assert.equal(init.method, 'POST');
  assert.equal(init.credentials, 'omit');
  assert.equal(init.referrerPolicy, 'no-referrer');
  assert.deepEqual(body, { code: VALID, device: 'd'.repeat(32) });
  assert.deepEqual(Object.keys(body).sort(), ['code', 'device']);
  // the server's contract (internetnl-cli, 27 Nov 2026)
  assert.equal(await activate(VALID, 'x', { fetchFn: fakeFetch([409, { error: 'limit' }]) }), 'limit');
  assert.equal(await activate(VALID, 'x', { fetchFn: fakeFetch([403, { error: 'revoked' }]) }), 'revoked');
  assert.equal(await activate(VALID, 'x', { fetchFn: fakeFetch([400, { error: 'invalid' }]) }), 'invalid');
  for (const a of [[403, { error: 'origin' }], 403, [429, { error: 'rate' }], [503, { error: 'off' }], 503, 500, 502, 404, 'throw']) {
    assert.equal(await activate(VALID, 'x', { fetchFn: fakeFetch(a) }), 'offline', JSON.stringify(a));
  }
  const t0 = Date.now();
  assert.equal(await activate(VALID, 'x', { fetchFn: fakeFetch('hang'), timeoutMs: 60 }), 'offline');
  assert.ok(Date.now() - t0 < 1000);
  assert.equal(await activate(VALID, 'x', { fetchFn: null }), 'offline'); // null, not undefined: undefined takes the default, the real fetch to our live server
});

test('the device id is random, 128 bits, made once and kept; never derived from the device', () => {
  const store = new Map();
  const ls = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  const a = deviceId(ls);
  assert.match(a, /^[0-9a-f]{32}$/);
  assert.equal(store.get(DEVICE_KEY), a);
  assert.equal(deviceId(ls), a);
  store.set(DEVICE_KEY, 'not-an-id');
  const b = deviceId(ls);
  assert.match(b, /^[0-9a-f]{32}$/);
  assert.notEqual(b, a);
  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.match(deviceId(blocked), /^[0-9a-f]{32}$/);
  assert.equal(deviceId(ls, (n) => new Uint8Array(n).fill(0xab)), b, 'a kept id is reused');
});

// ---------- the adapter: the same path as a purchase ----------

function harness({ stored = null, answer = 'ok', online = true, revoked = [] } = {}) {
  let entry = stored;
  const acts = [];
  const refused = [];
  const billing = createCodeBilling({
    load: () => (entry ? { ...entry } : null),
    keep: (e) => (entry = e ? { ...e } : null),
    verify: (code) => verify(code, { revoked }),
    activate: async (code) => (acts.push(code), typeof answer === 'function' ? answer() : answer),
    online: () => online,
    onRefused: (r) => refused.push(r),
  });
  const unlock = createUnlock({ billing, cache: { get: () => false, set() {} } });
  return { billing, unlock, acts, refused, entry: () => entry };
}

test('entry: a valid code opens everything through createUnlock, like a purchase', async () => {
  const h = harness();
  assert.equal(h.unlock.kind, 'code');
  assert.equal(h.unlock.owned, false);
  const seen = [];
  h.unlock.onChange((o) => seen.push(o));
  const r = await h.unlock.redeem(VALID);
  assert.equal(r.ok, true);
  assert.equal(h.unlock.owned, true);
  assert.deepEqual(seen, [true]);
  assert.deepEqual(h.entry(), { code: VALID, activated: true, retried: false });
  assert.deepEqual(h.acts, [VALID]);
  // the same code again: counted already, no second call
  await h.unlock.redeem(VALID);
  assert.equal(h.acts.length, 1);
  // someone else's valid code (an ungated link) never replaces the device's own, nor calls
  const OTHER = await makeCode({ id: [7, 7, 7, 7, 7, 7, 7, 7, 7, 7] });
  assert.deepEqual(await h.unlock.redeem(OTHER), { ok: true, owned: true, already: true });
  assert.equal(h.entry().code, VALID);
  assert.equal(h.acts.length, 1);
  assert.deepEqual(await harness().unlock.buy(), { ok: false, reason: 'external' }); // bought in a new tab
});

test('entry: wrong, revoked, over the limit or too old a browser never opens and keeps nothing', async () => {
  for (const [code, opts, reason] of [
    ['BZB1.garbled', {}, 'format'],
    [flipAt(VALID, VALID.length - 10), {}, 'signature'],
    [VALID, { revoked: [ID_HEX] }, 'revoked'],
    [VALID, { answer: 'limit' }, 'limit'],
    [VALID, { answer: 'revoked' }, 'revoked'],
    [VALID, { answer: 'invalid' }, 'invalid'],
  ]) {
    const h = harness(opts);
    const r = await h.unlock.redeem(code);
    assert.deepEqual(r, { ok: false, reason }, reason);
    assert.equal(h.unlock.owned, false);
    assert.equal(h.entry(), null);
    if (reason === 'format' || reason === 'signature' || opts.revoked) assert.equal(h.acts.length, 0, 'no call for a code that fails offline');
  }
});

test('entry: our server away (network, timeout, 5xx, switched off) still opens; activated: false', async () => {
  const h = harness({ answer: 'offline' });
  const r = await h.unlock.redeem(VALID);
  assert.equal(r.ok, true);
  assert.equal(h.unlock.owned, true);
  assert.deepEqual(h.entry(), { code: VALID, activated: false, retried: false });
});

test('start: a kept, activated code is checked offline only and opens; nothing kept stays locked', async () => {
  const h = harness({ stored: { code: VALID, activated: true, retried: false } });
  await h.unlock.start();
  await h.billing.retrying;
  assert.equal(h.unlock.owned, true);
  assert.equal(h.acts.length, 0, 'no call after a successful activation');
  const none = harness();
  assert.deepEqual(await none.unlock.start(), { ok: true, owned: false });
  assert.equal(none.acts.length, 0, 'no call on a plain start');
});

test('start: a tampered kept code is refused and cleared; a revoked one says so', async () => {
  for (const bad of [VALID.slice(0, 20) + (VALID[20] === 'A' ? 'B' : 'A') + VALID.slice(21), 'BZB1.x', await makeCode({}, other.privateKey)]) {
    const h = harness({ stored: { code: bad, activated: true } });
    const r = await h.unlock.start();
    assert.equal(r.owned, false);
    assert.equal(h.unlock.owned, false);
    assert.equal(h.entry(), null);
    assert.equal(h.acts.length, 0);
  }
  const rv = harness({ stored: { code: VALID, activated: true }, revoked: [ID_HEX] });
  const r = await rv.unlock.start();
  assert.deepEqual(r, { ok: true, owned: false, reason: 'revoked' });
  assert.equal(rv.unlock.owned, false);
  assert.equal(rv.entry(), null);
});

test('start: a browser without Ed25519 keeps the code for a newer one, but does not open', async () => {
  let entry = { code: VALID, activated: true };
  const billing = createCodeBilling({
    load: () => entry,
    keep: (e) => (entry = e),
    verify: (code) => verifyCode(code, { publicKey: PUB, subtle: null }),
    activate: async () => 'ok',
  });
  const u = createUnlock({ billing, cache: { get: () => false, set() {} } });
  await u.start();
  assert.equal(u.owned, false);
  assert.equal(entry.code, VALID);
});

test('start: one quiet retry of an activation that could not reach the server', async () => {
  // opened while our server was away; now it answers
  const ok = harness({ stored: { code: VALID, activated: false, retried: false }, answer: 'ok' });
  await ok.unlock.start();
  assert.equal(ok.unlock.owned, true, 'open at once, the retry does not hold the start up');
  await ok.billing.retrying;
  assert.deepEqual(ok.entry(), { code: VALID, activated: true, retried: true });
  await ok.unlock.start();
  await ok.billing.retrying;
  assert.equal(ok.acts.length, 1, 'no more calls after that');

  // a parent's own entry counted it while the retry was out: the retry keeps activated
  let raceEntry = { code: VALID, activated: false, retried: false };
  const raceBilling = createCodeBilling({
    load: () => raceEntry,
    keep: (e) => (raceEntry = e),
    verify: (code) => verify(code),
    activate: async () => ((raceEntry = { code: VALID, activated: true, retried: false }), 'offline'),
  });
  await raceBilling.start();
  await raceBilling.retrying;
  assert.equal(raceEntry.activated, true);

  // a late 400 "invalid" never closes a child out: like away, given up
  const inv = harness({ stored: { code: VALID, activated: false, retried: false }, answer: 'invalid' });
  await inv.unlock.start();
  await inv.billing.retrying;
  assert.equal(inv.unlock.owned, true);
  assert.deepEqual(inv.entry(), { code: VALID, activated: false, retried: true });

  // still away: stays open, never tried again
  const away = harness({ stored: { code: VALID, activated: false, retried: false }, answer: 'offline' });
  await away.unlock.start();
  await away.billing.retrying;
  assert.equal(away.unlock.owned, true);
  assert.deepEqual(away.entry(), { code: VALID, activated: false, retried: true });
  await away.unlock.start();
  await away.billing.retrying;
  assert.equal(away.acts.length, 1);

  // offline at start: not tried, not used up
  const off = harness({ stored: { code: VALID, activated: false, retried: false }, online: false });
  await off.unlock.start();
  await off.billing.retrying;
  assert.equal(off.acts.length, 0);
  assert.equal(off.entry().retried, false);
  assert.equal(off.unlock.owned, true);

  // the server says the limit is reached (or revoked): closed again, and the shell says why
  for (const answer of ['limit', 'revoked']) {
    const h = harness({ stored: { code: VALID, activated: false, retried: false }, answer });
    const seen = [];
    h.unlock.onChange((o) => seen.push(o));
    await h.unlock.start();
    await h.billing.retrying;
    assert.equal(h.unlock.owned, false, answer);
    assert.deepEqual(seen, [true, false]);
    assert.equal(h.entry(), null);
    assert.deepEqual(h.refused, [answer]);
  }
});

// ---------- the save and Voortgang overzetten ----------

function memoryBackend(initial = null) {
  const data = new Map(initial ? [[storage.SAVE_KEY, initial]] : []);
  return { name: 'memory', get: async (k) => data.get(k) ?? null, set: async (k, v) => data.set(k, v), data };
}

test('the save keeps the code with its activation state, and a merge after a failed read keeps it', async () => {
  const b = memoryBackend();
  await storage.init({ backend: b, legacyStorage: null });
  assert.equal(storage.loadWebUnlock(), null);
  storage.saveWebUnlock({ code: VALID, activated: true, retried: false });
  await storage.flushed();
  assert.deepEqual(JSON.parse(b.data.get(storage.SAVE_KEY)).webUnlock, { code: VALID, activated: true, retried: false });
  await storage.init({ backend: b, legacyStorage: null });
  assert.deepEqual(storage.loadWebUnlock(), { code: VALID, activated: true, retried: false });
  storage.saveWebUnlock(null);
  await storage.flushed();
  assert.equal('webUnlock' in JSON.parse(b.data.get(storage.SAVE_KEY)), false);
  const merged = storage.mergeSaves(storage.emptySave(), { ...storage.emptySave(), webUnlock: { code: VALID, activated: false } }, false);
  assert.equal(merged.webUnlock.code, VALID);
});

test('transfer round trip: the code travels, is checked for shape, counts as a new device; the purchase never', async () => {
  const sender = { ...storage.emptySave(), games: { bubbels: { stars: { 1: 3 } } }, purchase: { owned: true }, webUnlock: { code: VALID, activated: true, retried: false } };
  const payload = await decodeText(await encodeSave(sender));
  assert.equal(payload.unlockCode, VALID);
  assert.equal('purchase' in payload, false);
  assert.equal('webUnlock' in payload, false, 'the activation state stays with the sender');

  const receiver = storage.emptySave();
  for (const out of [mergeTransfer(receiver, payload), replaceTransfer(receiver, payload)]) {
    assert.deepEqual(out.webUnlock, { code: VALID, activated: false, retried: false, pending: true }); // pending: still to be counted (the apps, #174)
    assert.deepEqual(out.purchase, { owned: false });
    // ...and it opens there through the normal start (the one activation for that device)
    const h = harness({ stored: out.webUnlock });
    await h.unlock.start();
    await h.billing.retrying;
    assert.equal(h.unlock.owned, true);
    assert.deepEqual(h.acts, [VALID]);
  }
  // a device with its own code keeps it
  const OTHER = await makeCode({ id: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9] });
  const own = { ...storage.emptySave(), webUnlock: { code: OTHER, activated: true, retried: false } };
  assert.equal(mergeTransfer(own, payload).webUnlock.code, OTHER);
  assert.equal(replaceTransfer(own, payload).webUnlock.code, OTHER);
  // the app neither keeps nor sends on a web code (transfer-ui.js passes withCode: false there)
  assert.equal('webUnlock' in mergeTransfer(receiver, payload, { withCode: false }), false);
  assert.equal('webUnlock' in replaceTransfer(receiver, payload, { withCode: false }), false);
  // without a code nothing is added
  const plain = await decodeText(await encodeSave(storage.emptySave()));
  assert.equal('unlockCode' in plain, false);
  assert.equal('webUnlock' in mergeTransfer(storage.emptySave(), plain), false);
});

test('sanitizePayload: only a code of the exact shape gets through; a forged one is stopped at start', async () => {
  const base = payloadOf(storage.emptySave());
  for (const bad of ['BZB1.x', `${VALID}A`, ` ${VALID}`, `https://bazibo.nl/?unlock=${VALID}`, 42, { code: VALID }, ['x'], 'x'.repeat(5000), VALID.replace('BZB1', 'BZB2')]) {
    assert.equal('unlockCode' in sanitizePayload({ ...base, unlockCode: bad }), false, String(bad).slice(0, 20));
  }
  assert.equal(sanitizePayload({ ...base, unlockCode: VALID }).unlockCode, VALID);
  // the shape is right but the signature is not: it travels, and never opens anything
  const forged = await makeCode({}, other.privateKey);
  const p = sanitizePayload({ ...base, unlockCode: forged });
  const h = harness({ stored: mergeTransfer(storage.emptySave(), p).webUnlock });
  await h.unlock.start();
  assert.equal(h.unlock.owned, false);
  assert.equal(h.entry(), null);
});

// ---------- the Android app: a code a parent already has (Mark, 3 Dec 2026) ----------

test('app code: the Android app takes a code; the iOS app only with its flag and its own purchase (issue #163); the website not', async () => {
  const { appCodeAllowed, IOS_STORE_PURCHASE } = await import('../web/js/billing-native.js');
  const app = (platform) => ({ Capacitor: { isNativePlatform: () => true, getPlatform: () => platform } });
  assert.equal(appCodeAllowed(app('android')), true);
  assert.equal(appCodeAllowed(app('android'), false), true);
  assert.equal(appCodeAllowed(app('ios')), false, 'iOS: off without the flag');
  assert.equal(appCodeAllowed(app('ios'), 'test'), false, "a 'test' flag that was not resolved is off");
  assert.equal(appCodeAllowed(app('ios'), true), IOS_STORE_PURCHASE === true, "iOS: only next to Apple's own purchase (3.1.3(b))");
  assert.equal(appCodeAllowed({ location: { protocol: 'https:', hostname: 'bazibo.nl' } }, true), false);
  assert.equal(appCodeAllowed(app(undefined)), false);
  assert.equal(appCodeAllowed({ Capacitor: { isNativePlatform: () => false, getPlatform: () => 'android' } }), false);
  assert.equal(appCodeAllowed({ location: { protocol: 'https:', hostname: 'bazibo.nl' } }), false);
});

function fakeStore(answers = {}) {
  const listeners = [];
  const calls = [];
  return {
    calls,
    available: true,
    kind: 'store',
    start: async () => (calls.push('start'), answers.start ?? { ok: true, owned: false }),
    buy: async () => (calls.push('buy'), answers.buy ?? { ok: true, owned: true }),
    restore: async () => (calls.push('restore'), answers.restore ?? { ok: true, owned: false }),
    price: () => '€ 1,00',
    onOwnedChange: (fn) => listeners.push(fn),
    emit: (o) => listeners.forEach((fn) => fn(o)),
  };
}

/** The Android app's adapter. Offline only by default (the release flag 'app-code-tellen' off);
 *  `answer` and `online` are the counted app's (#174): what the activation answers, and navigator.onLine. */
async function appHarness({ store = fakeStore(), kept = null, revoked = [], cached = false, answer = 'offline', online = false, onlyPending = false } = {}) {
  const { withCodeEntry } = await import('../web/js/unlock.js');
  let entry = kept;
  let cache = cached;
  const acts = [];
  const refused = [];
  const code = createCodeBilling({
    load: () => (entry ? { ...entry } : null),
    keep: (e) => (entry = e ? { ...e } : null),
    verify: (c) => verify(c, { revoked }),
    activate: async (c) => (acts.push(c), typeof answer === 'function' ? answer() : answer),
    online: () => online,
    onRefused: (r) => refused.push(r),
    onlyPending,
  });
  const billing = withCodeEntry(store, code);
  const unlock = createUnlock({ billing, cache: { get: () => cache, set: (v) => (cache = v) } });
  return { unlock, billing, code, store, acts, refused, entry: () => entry, cache: () => cache };
}

/** The app with 'app-code-tellen' on (main.js `appCounted`). */
const countedApp = (o) => appHarness({ onlyPending: true, ...o });

test('app code counted (#174): one call at entry, like the website; the code still opens when our server is away', async () => {
  // counted: one call, kept as activated, no call at the next start
  const h = await countedApp({ answer: 'ok', online: true });
  assert.equal((await h.unlock.redeem(VALID)).ok, true);
  assert.equal(h.unlock.owned, true);
  assert.deepEqual(h.acts, [VALID]);
  assert.deepEqual(h.entry(), { code: VALID, activated: true, retried: false });
  const again = await countedApp({ answer: 'ok', online: true, kept: h.entry() });
  await again.unlock.start();
  await again.code.retrying;
  assert.equal(again.unlock.owned, true);
  assert.deepEqual(again.acts, [], 'a counted code is checked offline only after that');
  // no network, a timeout, 5xx, 429, 503 off, 403 origin: open anyway, never a parent locked out
  const off = await countedApp({ answer: 'offline', online: false });
  assert.equal((await off.unlock.redeem(VALID)).ok, true);
  assert.equal(off.unlock.owned, true);
  assert.deepEqual(off.entry(), { code: VALID, activated: false, retried: false, pending: true }, 'marked: still to be counted');
  // used on 10 devices already, or revoked: not open, nothing kept (the same answers as the website)
  for (const answer of ['limit', 'revoked', 'invalid']) {
    const r = await countedApp({ answer, online: true });
    assert.equal((await r.unlock.redeem(VALID)).reason, answer);
    assert.equal(r.unlock.owned, false);
    assert.equal(r.entry(), null);
  }
});

test('app code counted (#174): a code opened offline is counted once more at a later start, and never again', async () => {
  const kept = { code: VALID, activated: false, retried: false, pending: true };
  // a code kept by an app from before counting (1.17, 1.18: no `pending`) is never sent: it was entered
  // when the app promised to send nothing
  const legacy = await countedApp({ answer: 'ok', online: true, kept: { code: VALID, activated: false, retried: false } });
  await legacy.unlock.start();
  await legacy.code.retrying;
  assert.equal(legacy.unlock.owned, true);
  assert.deepEqual(legacy.acts, [], 'a legacy code is not counted');
  // offline at that start: no call, still open, still to be tried
  const offline = await countedApp({ answer: 'ok', online: false, kept });
  await offline.unlock.start();
  await offline.code.retrying;
  assert.equal(offline.unlock.owned, true);
  assert.deepEqual(offline.acts, []);
  // online: one call in the background; whatever the answer, not tried again
  for (const [answer, activated] of [['ok', true], ['offline', false], ['invalid', false]]) {
    const h = await countedApp({ answer, online: true, kept });
    await h.unlock.start();
    await h.code.retrying;
    assert.equal(h.unlock.owned, true, answer);
    assert.deepEqual(h.acts, [VALID], answer);
    assert.deepEqual({ ...h.entry(), pending: undefined }, { code: VALID, activated, retried: true, pending: undefined }, answer);
    const next = await countedApp({ answer, online: true, kept: h.entry() });
    await next.unlock.start();
    await next.code.retrying;
    assert.deepEqual(next.acts, [], `${answer}: tried once only`);
  }
  // over the limit or revoked on the server: the code closes and says why; a Play purchase stays open
  const limit = await countedApp({ answer: 'limit', online: true, kept });
  await limit.unlock.start();
  await limit.code.retrying;
  assert.equal(limit.unlock.owned, false);
  assert.equal(limit.entry(), null);
  assert.deepEqual(limit.refused, ['limit']);
  const bought = await countedApp({ answer: 'revoked', online: true, kept, store: fakeStore({ start: { ok: true, owned: true } }) });
  await bought.unlock.start();
  await bought.code.retrying;
  assert.equal(bought.unlock.owned, true, 'a refused code never relocks a store purchase');
  assert.deepEqual(bought.refused, ['revoked']);
  // the store answers late (a slow Play at start) with a purchase the cache already knew: the refused
  // count waits for that answer and never closes the app in between
  let answerStore;
  const slow = fakeStore();
  slow.start = () => new Promise((done) => (answerStore = done));
  const late = await countedApp({ answer: 'limit', online: true, kept, cached: true, store: slow });
  const seen = [];
  late.unlock.onChange((o) => seen.push(o));
  const started = late.unlock.start();
  await new Promise((done) => setTimeout(done, 20));
  assert.deepEqual(late.acts, [], 'no count before the store answered');
  assert.equal(late.unlock.owned, true);
  answerStore({ ok: true, owned: true });
  await started;
  await late.code.retrying;
  assert.deepEqual(late.acts, [VALID]);
  assert.equal(late.unlock.owned, true);
  assert.deepEqual(seen, [], 'never closed, not even for a moment');
  assert.equal(late.cache(), true);
});

test('app code counted (#174): no count while the store has not answered, so a cached purchase is never closed', async () => {
  const kept = { code: VALID, activated: false, retried: false, pending: true };
  const away = await countedApp({ answer: 'limit', online: true, kept, cached: true, store: fakeStore({ start: { ok: false, reason: 'timeout' } }) });
  await away.unlock.start();
  await away.code.retrying;
  assert.deepEqual(away.acts, [], 'not counted at a start without the store');
  assert.equal(away.unlock.owned, true);
  assert.equal(away.cache(), true);
  assert.deepEqual(away.entry(), kept, 'still to be counted, not marked as tried');
  // the next start with the store's answer counts it
  const back = await countedApp({ answer: 'ok', online: true, kept: away.entry(), store: fakeStore({ start: { ok: true, owned: false } }) });
  await back.unlock.start();
  await back.code.retrying;
  assert.deepEqual(back.acts, [VALID]);
  assert.equal(back.unlock.owned, true);
});

test('app code counted (#174): a code that came with Voortgang overzetten is marked to be counted', () => {
  const stored = { version: 1, games: {}, settings: {} };
  const out = mergeTransfer(stored, { unlockCode: VALID, games: {} }, { withCode: true });
  assert.deepEqual(out.webUnlock, { code: VALID, activated: false, retried: false, pending: true });
});

test('app code: a valid code opens everything offline, no call; kind stays "store" with code entry', async () => {
  const h = await appHarness();
  assert.equal(h.unlock.kind, 'store');
  assert.equal(h.unlock.codeEntry, true);
  assert.equal(h.unlock.price(), '€ 1,00');
  const r = await h.unlock.redeem(VALID);
  assert.equal(r.ok, true);
  assert.equal(h.unlock.owned, true);
  assert.equal(h.cache(), true);
  // the stand-in "activate" of the app never reaches a server; the code is kept as not activated, never retried
  assert.deepEqual(h.entry(), { code: VALID, activated: false, retried: false });
  // a wrong or revoked code opens nothing
  const w = await appHarness({ revoked: [ID_HEX] });
  assert.equal((await w.unlock.redeem(VALID)).reason, 'revoked');
  assert.equal((await w.unlock.redeem(flipAt(VALID, 40))).ok, false);
  assert.equal(w.unlock.owned, false);
  assert.equal(w.entry(), null);
  // the website's and the iOS app's adapters have no code entry
  assert.equal(createUnlock({ billing: fakeStore() }).codeEntry, false);
  assert.equal(harness().unlock.codeEntry, false);
});

test('app code: at start the kept code opens even when Google Play never answers (restricted profile)', async () => {
  const down = fakeStore({ start: { ok: false, reason: 'error' } });
  const h = await appHarness({ store: down, kept: { code: VALID, activated: false, retried: false } });
  const r = await h.unlock.start();
  assert.equal(r.ok, true);
  assert.equal(h.unlock.owned, true);
  // without a code and without Play: the cached answer stays (a store purchase from before keeps working)
  const none = await appHarness({ store: fakeStore({ start: { ok: false, reason: 'no-plugin' } }), cached: true });
  assert.equal((await none.unlock.start()).reason, 'no-plugin');
  assert.equal(none.unlock.owned, true);
  // buying there fails calmly with the store's reason (main.js then offers the code)
  const b = await appHarness({ store: fakeStore({ start: { ok: false, reason: 'error' }, buy: { ok: false, reason: 'error' } }) });
  assert.deepEqual(await b.unlock.buy(), { ok: false, reason: 'error' });
  assert.equal(b.unlock.owned, false);
});

test('app code: the store saying "not owned" never relocks a valid code; a refund still relocks without one', async () => {
  const h = await appHarness({ kept: { code: VALID, activated: false, retried: false } });
  await h.unlock.start(); // store: not owned
  assert.equal(h.unlock.owned, true);
  h.store.emit(false); // a receipt update
  assert.equal(h.unlock.owned, true);
  const restored = await h.unlock.restore(); // finds nothing in the store
  assert.equal(restored.owned, true);
  assert.equal(h.unlock.owned, true);
  // no code: the store decides alone, as before
  const s = await appHarness({ cached: true });
  await s.unlock.start();
  assert.equal(s.unlock.owned, false);
  // a store purchase opens and is not relocked by a code that no longer verifies
  const p = await appHarness({ store: fakeStore({ start: { ok: true, owned: true } }), kept: { code: flipAt(VALID, 40), activated: false, retried: false } });
  await p.unlock.start();
  assert.equal(p.unlock.owned, true);
  assert.equal(p.entry(), null, 'the tampered code is cleared');
});

test('app code: a revoked kept code closes at the next start, unless the store says owned', async () => {
  const h = await appHarness({ kept: { code: VALID, activated: false, retried: false }, revoked: [ID_HEX], cached: true });
  await h.unlock.start();
  assert.equal(h.unlock.owned, false);
  assert.equal(h.entry(), null);
});

test('app code: main.js shows it only through codeEntry, behind the gate, with no price or payment link', () => {
  const main = readFileSync(join(WEB, 'js/main.js'), 'utf8');
  assert.match(main, /if \(unlock\.codeEntry\) appCodeButton\(\)\.hidden = unlock\.owned;/);
  assert.match(main, /const codeLink = playCode\(\) \? \[t\('appCode\.link'\), \(\) => askParent\(\(\) => askAppCode\(\)\)\] : null;/);
  // the iOS app (#163): the way in only in Settings; nothing around Apple's offer, buy or restore
  assert.match(main, /const playCode = \(\) => unlock\.codeEntry && !isIosApp\(\);/);
  assert.equal((main.match(/showStoreDown\(/g) || []).length, 4, 'showStoreDown: defined once, reached three times');
  for (const m of main.matchAll(/^.*showStoreDown\(t\(.*$/gm)) assert.match(m[0], /playCode\(\)/, m[0]);
  assert.match(main, /if \(playCode\(\) && storeDown\) \{/);
  // the app's code card: the code, the scanner, cancel; never the website's steps, price or payment page
  const card = main.slice(main.indexOf('function askAppCode('), main.indexOf('/** Buying or restoring did not work'));
  assert.ok(card.length > 100);
  assert.doesNotMatch(card, /payUrl|openPayPage|WEB_PRICE|showWebFull|code\.step|code\.buy/);
  const strings = readFileSync(join(WEB, 'js/i18n.js'), 'utf8');
  for (const m of strings.matchAll(/'appCode\.([a-zA-Z]+)': ("[^"]*"|'[^']*')/g)) {
    // no exception: the app never names the website, a price, an address or a way to pay (Play's
    // Payments policy; Mark agreed on 3 Dec 2026 to drop "Gekocht op de website?")
    const forbidden = /€|\bprice\b|prijs|stripe|bazibo\.nl|website|https?:|www\.|\.nl\b|\.com\b|betalen|kopen op|buy it|pay /i;
    assert.doesNotMatch(m[2], forbidden, `${m[0]} names a price or a way to pay`);
  }
  assert.ok(strings.includes("'appCode.restoreNone': 'Heb je al een Bazibo-code? Vul hem hier in.'"));
  assert.ok(strings.includes("'appCode.restoreNone': 'Already have a Bazibo code? Enter it here.'"));
  assert.doesNotMatch(strings, /appCode\.webBought|Gekocht op de website|Bought on the website/);
  assert.match(main, /else if \(r\.ok && playCode\(\)\) showStoreDown\(t\('problem\.noPurchase'\), t\('appCode\.restoreNone'\)\);/);
  const html = readFileSync(join(WEB, 'index.html'), 'utf8');
  assert.doesNotMatch(html, /btn-app-code|appCode\./);
});

test('app code: a revoked kept code closes at start even when Google Play is away, and says why', async () => {
  const h = await appHarness({
    store: fakeStore({ start: { ok: false, reason: 'error' } }),
    kept: { code: VALID, activated: false, retried: false },
    revoked: [ID_HEX],
    cached: true,
  });
  const r = await h.unlock.start();
  assert.equal(h.unlock.owned, false);
  assert.equal(r.code, 'revoked');
  assert.equal(r.store.reason, 'error', 'the store\'s own answer travels for main.js (storeDown)');
  assert.equal(h.entry(), null);
});

test('app code: the Play adapter sets up once, asks again with update(), and never reports a store without a product as ready', async () => {
  const { createNativeBilling } = await import('../web/js/billing-native.js');
  const calls = [];
  let product = null;
  const store = {
    verbosity: 0,
    register() {},
    when() {
      const o = { approved: () => o, finished: () => o, receiptUpdated: () => o };
      calls.push('when');
      return o;
    },
    initialize: async () => (calls.push('initialize'), calls.filter((c) => c === 'initialize').length === 1 ? [{ code: 1 }] : []),
    update: async () => calls.push('update'),
    owned: () => false,
    get: () => product,
    order: async () => ({ code: 7 }),
    restorePurchases: async () => null,
  };
  const saved = { window: globalThis.window, document: globalThis.document };
  globalThis.window = { CdvPurchase: { LogLevel: { WARNING: 1 }, Platform: { GOOGLE_PLAY: 'gp' }, ProductType: { NON_CONSUMABLE: 'nc' }, ErrorCode: { PAYMENT_CANCELLED: 6 }, store }, Capacitor: { getPlatform: () => 'android' } };
  globalThis.document = { addEventListener() {} };
  try {
    const b = createNativeBilling();
    assert.deepEqual(await b.start(), { ok: false, reason: 'error' }); // a profile without Google Play
    assert.deepEqual(await b.start(), { ok: false, reason: 'no-product' }); // asked again: still nothing, never "ok"
    assert.deepEqual(calls, ['when', 'initialize', 'update'], 'set up and listened to once; the retry is update()');
    assert.deepEqual(await b.buy(), { ok: false, reason: 'no-product' });
    product = { pricing: { price: '€ 1,00' }, getOffer: () => ({}) };
    assert.deepEqual(await b.start(), { ok: true, owned: false });
    assert.deepEqual(await b.buy(), { ok: false, reason: 'failed' }, 'an order that does not go through is not "no store"');
  } finally {
    globalThis.window = saved.window;
    globalThis.document = saved.document;
  }
});

// Mark, 13 Dec 2026 ("misschien anders op site zetten dat aankoop per app de voorkeur heeft?"): the
// website says that a family who mostly plays in the app is better off buying in the app, and that the
// code is for the browser (and the Android app). Website text only: inside the apps there is never a
// pointer to paying elsewhere (Play's Payments policy, App Store guideline 3.1.1).
const elementsOutside = (html, attr) => {
  // drop every element that carries `attr` (and ships hidden), with whatever it holds, nested tags included
  let out = html.replace(/<!--[\s\S]*?-->/g, '');
  for (;;) {
    const open = out.match(new RegExp(`<([a-z][a-z0-9]*)\\b(?=[^>]*\\s${attr}(?=[\\s>=]))(?=[^>]*\\shidden(?=[\\s>=]))[^>]*>`));
    if (!open) return out;
    const name = open[1];
    const tag = new RegExp(`<(/?)${name}\\b[^>]*>`, 'g');
    tag.lastIndex = open.index + open[0].length;
    let depth = 1;
    let end = -1;
    for (let m; depth && (m = tag.exec(out)); ) {
      depth += m[1] ? -1 : 1;
      if (!depth) end = m.index + m[0].length;
    }
    assert.ok(end > 0, `unclosed <${name} ${attr}>`);
    out = out.slice(0, open.index) + out.slice(end);
  }
};

test('buy in the app first (Mark, 13 Dec 2026): said on the website before paying, calm, in every language', async () => {
  const { allStrings } = await import('../web/js/i18n.js');
  const T = allStrings();
  for (const [lang, key] of ['nl', 'en', 'de'].flatMap((l) => [[l, 'code.appFirst'], [l, 'code.appFirstEu']])) {
    const s = T[lang][key];
    assert.ok(s, `${key} in ${lang}`);
    assert.match(s, /Google Play/, lang);
    assert.match(s, /App Store/, lang);
    assert.match(s, /Google Play \((€1|1 €)\)/, `${lang}: the Play price`);
    assert.match(s, /App Store \((€0[,.]99|0,99 €)\)/, `${lang}: the App Store price`);
    // calm, for parents: no pressure, no fees or anybody's cut (the reason is in the docs, not on the site)
    assert.doesNotMatch(s, /!|stripe|kosten|fee|commission|provisie|gebühr|cent|%|snel|quick|schnell|nu nog|vandaag|today|heute|laatste|last chance|letzte/i, `${lang}: ${s}`);
    // the code is for the browser, also the Android app; the iPhone line follows 'app-code-ios-site'
    assert.match(T[lang]['code.where'], /browser/i, lang);
    assert.match(T[lang]['code.where'], /Android/, lang);
    assert.match(T[lang]['code.where'], /(niet|not|not yet|nicht) in (de|the|der) iPhone/, `${lang}: not yet in the iPhone app`);
    assert.doesNotMatch(T[lang]['code.where'], /1\.19/, lang);
    assert.match(T[lang]['code.whereIos'], /(in de|in the|in der) iPhone[- ]+(en|and|und) iPad[- ]app (vanaf|from|ab) (versie |version |Version )?1\.19/i, lang);
    assert.doesNotMatch(T[lang]['code.whereIos'], /niet in|not in|nicht in|noch nicht|not yet|nog niet/i, lang);
    assert.match(T[lang]['code.where'], /browser/i, lang);
  }
  // until the iPhone app is in the Dutch App Store ('app-store-nl', #187): Google Play plainly, the App Store only "if"
  assert.equal(T.nl['code.appFirst'], 'Speelt je kind vooral in de app? Koop de volledige versie dan liever in de app zelf: via Google Play (€1), of via de App Store (€0,99) als de iPhone-app in jouw land te krijgen is. Die aankoop geldt alleen in de app.');
  assert.equal(T.nl['code.appFirstEu'], 'Speelt je kind vooral in de app? Koop de volledige versie dan liever in de app zelf, via Google Play (€1) of de App Store (€0,99). Die aankoop geldt alleen in de app.');
  for (const lang of ['nl', 'en', 'de']) {
    assert.match(T[lang]['code.appFirst'], /jouw land|your country|deinem Land/, lang);
    assert.doesNotMatch(T[lang]['code.appFirstEu'], /jouw land|your country|deinem Land/, lang);
  }
  const { RELEASE } = await import('../web/js/release.js');
  assert.ok(RELEASE['app-store-nl'] === false || RELEASE['app-store-nl'] === true, "'app-store-nl' is a plain switch: true once App Store Connect shows NLD AVAILABLE");
  for (const page of ['nl/voorwaarden/index.html', 'en/terms/index.html', 'nl/vragen/index.html', 'en/help/index.html']) {
    const html = readFileSync(join(WEB, page), 'utf8');
    const on = html.match(/<span data-release="app-store-nl"[^>]*>/g) || [];
    const off = html.match(/<span data-release-off="app-store-nl"[^>]*>/g) || [];
    assert.equal(on.length, 1, page);
    assert.equal(off.length, 1, page);
    assert.match(on[0], /\shidden>/, `${page}: the plain App Store line ships hidden`);
    assert.doesNotMatch(off[0], /hidden/, `${page}: the "if" line ships visible`);
  }
  assert.equal(T.nl['code.where'], 'Deze code is voor spelen in de browser: hij werkt in elke recente browser van je gezin (tot 10 apparaten) en ook in de Android-app vanaf versie 1.17, nog niet in de iPhone- en iPad-app.');
  // only the website's card before paying uses them: after the steps, with the flag logic kept
  const main = readFileSync(join(WEB, 'js/main.js'), 'utf8');
  const card = main.slice(main.indexOf('function showWebFull('), main.indexOf('function openPayPage('));
  assert.match(card, /note: `\$\{t\(isOn\('app-code-ios-site'\) \? 'code\.whereIos' : 'code\.where'\)\} \$\{t\(isOn\('app-store-nl'\) \? 'code\.appFirstEu' : 'code\.appFirst'\)\}`,/);
  for (const key of ['code.appFirst', 'code.appFirstEu', 'code.where', 'code.whereIos']) {
    assert.equal(main.split(`'${key}'`).length - 1, 1, `${key} is used once, in showWebFull`);
  }
});

test('buy in the app first: the app build has no "buy on the web" text', async () => {
  const { allStrings } = await import('../web/js/i18n.js');
  const { isSiteOnly } = await import('../tools/site-only.mjs');
  // the strings: only the website's code card (code.*) speaks of a code for the browser; the app's own
  // strings (appCode.*, offer.app, ...) never name the browser, the website or another way to pay
  const T = allStrings();
  for (const [lang, tab] of Object.entries(T)) {
    for (const [k, v] of Object.entries(tab)) {
      if (/code/i.test(v) && /browser|website/i.test(v)) assert.match(k, /^code\./, `${lang} ${k}: ${v}`);
      if (/^(appCode|offer\.(app|buy|restore)|settings\.fullApp)/.test(k)) assert.doesNotMatch(v, /browser|website|stripe|bazibo\.nl|Bazibo-code van|liever in de app|better to buy|lieber in der App/i, `${lang} ${k}`);
    }
  }
  // the pages the apps carry (web/ without the website-only files, tools/strip-site-only.mjs): outside
  // data-web-only (hidden in the app by store-links.js) not a word about the code for the browser
  const files = [];
  const walk = (dir) => {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (f.endsWith('.html')) files.push(p);
    }
  };
  walk(WEB);
  const web = /voor spelen in de browser|for playing in the browser|zum Spielen im Browser|liever in de app|better to buy|lieber in der App|Kies dan de Bazibo-code|choose the Bazibo code|Bazibo-code van|€1 Bazibo code|Stripe|op de website|on the website|Bazibo[- ]code|kopen in de app of|buying in the app or/i;
  let siteOnly = 0;
  for (const f of files) {
    const rel = f.slice(WEB.length).split('\\').join('/');
    const s = readFileSync(f, 'utf8');
    if (isSiteOnly(rel)) {
      if (web.test(s)) siteOnly += 1;
      continue;
    }
    // every data-web-only element ships hidden (store-links.js shows it on the website only)
    for (const m of s.matchAll(/<[a-z][a-z0-9]*\b[^>]*\sdata-web-only(?=[\s>=])[^>]*>/g)) assert.match(m[0], /\shidden(?=[\s>=])/, `${rel}: ${m[0]}`);
    assert.doesNotMatch(elementsOutside(s, 'data-web-only'), web, `${rel}: the website's buying advice where the app shows it`);
  }
  assert.ok(siteOnly > 40, `the game pages say it, and they are website only (${siteOnly})`);
  // and the advice is there on the website: the terms and the FAQ, NL and EN
  for (const page of ['nl/voorwaarden/index.html', 'en/terms/index.html', 'nl/vragen/index.html', 'en/help/index.html']) {
    assert.match(readFileSync(join(WEB, page), 'utf8'), /liever in de app zelf|better to buy the full version in the app itself|better to buy in the app itself/, page);
  }
});
