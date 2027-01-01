// One code for all our apps (Mark, 16 Dec 2026; docs/reference/one-code-all-apps.md): the store purchase's code
// ('app-code-ophalen', the apps) and forgetting devices ('apparaten-vergeten', web and apps). The issuer is not deployed
// yet: every call here goes to a mocked fetch. What is sent (exactly these keys, nothing about the child or the device),
// what each answer does, the CSP naming exactly the new single addresses, and that with the flags off nothing is built,
// sent or reachable.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import {
  APP_ID,
  APP_PACKAGE,
  CLAIM_PRODUCT,
  FORGET_URL,
  CLAIM_URL,
  readCount,
  readHome,
  appName,
  forgetDevices,
  purchaseProof,
  claimBody,
  claimCode,
  narrowConnect,
} from '../web/js/code-devices.js';
import { ACTIVATE_URL, activate, b64urlEncode, createCodeBilling } from '../web/js/unlock-code.js';
import { PRODUCT_ID } from '../web/js/unlock.js';
import { RELEASE } from '../web/js/release.js';
import { LANGS, allStrings, setLang, t } from '../web/js/i18n.js';
import { GROUPS as TILE_GROUPS, ICONS } from '../web/js/settings-tiles.js';

const WEB = new URL('../web/', import.meta.url);
const read = (p) => readFileSync(new URL(p, WEB), 'utf8');

// a code of the right shape (parseCode checks no signature; claimCode's `check` does that in the app)
const payload = new Uint8Array(16);
payload[0] = 1;
payload[1] = 1;
payload.fill(7, 6);
const CODE = `BZB1.${b64urlEncode(payload)}.${b64urlEncode(new Uint8Array(64).fill(9))}`;
const DEVICE = 'a'.repeat(32);
const TOKEN = 'kpaobjdlgkmhdmejdlmfmcgo.AO-J1OzxYrQ4Zp_SMxj3pTfDkM9iT8';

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
const LATER = [[429, { error: 'rate' }], [503, { error: 'off' }], [502, { error: 'store' }], [403, { error: 'origin' }], 500, 'throw'];

test('the flags are new and wait for Mark: both test', () => {
  assert.equal(RELEASE['app-code-ophalen'], 'test');
  assert.equal(RELEASE['apparaten-vergeten'], 'test');
  assert.equal(CLAIM_PRODUCT, PRODUCT_ID, 'the one in-app product');
  assert.equal(APP_ID, 'bazibo');
  assert.equal(APP_PACKAGE, 'work.westerweel.bazibo');
});

// ---------- activation ----------

test('activation: "app" only when main.js passes it (the flag), the count read when the server sends one', async () => {
  const plain = fakeFetch([200, { status: 'ok' }]);
  assert.equal(await activate(CODE, DEVICE, { fetchFn: plain }), 'ok');
  assert.deepEqual(plain.calls[0].body, { code: CODE, device: DEVICE }, 'flag off: the body as before');
  const counts = [];
  const withApp = fakeFetch([200, { status: 'ok', devices: 3, limit: 10, home: 'bazibo' }]);
  assert.equal(await activate(CODE, DEVICE, { fetchFn: withApp, app: 'bazibo', onCount: (c) => counts.push(c) }), 'ok');
  assert.equal(withApp.calls[0].url, ACTIVATE_URL);
  assert.deepEqual(withApp.calls[0].body, { code: CODE, device: DEVICE, app: 'bazibo' });
  assert.deepEqual(counts, [{ devices: 3, limit: 10, home: 'bazibo' }]);
  assert.equal(await activate(CODE, DEVICE, { fetchFn: fakeFetch([409, { error: 'limit', devices: 3, limit: 3, home: 'zirabo' }]), app: 'bazibo', onCount: (c) => counts.push(c) }), 'limit');
  assert.deepEqual(counts.at(-1), { devices: 3, limit: 3, home: 'zirabo' });
  // an older server sends no count: nothing called, the answer the same
  assert.equal(await activate(CODE, DEVICE, { fetchFn: fakeFetch([200, { status: 'ok' }]), onCount: (c) => counts.push(c) }), 'ok');
  assert.equal(await activate(CODE, DEVICE, { fetchFn: fakeFetch(200), onCount: (c) => counts.push(c) }), 'ok');
  assert.equal(counts.length, 2);
});

test('the count and the home are read strictly', () => {
  assert.deepEqual(readCount({ devices: 1, limit: 10 }), { devices: 1, limit: 10 });
  assert.deepEqual(readCount({ devices: 0, limit: 3, home: 'zirabo' }), { devices: 0, limit: 3, home: 'zirabo' });
  for (const bad of [null, {}, { devices: '1', limit: 10 }, { devices: -1, limit: 10 }, { devices: 1, limit: 0 }, { devices: 1.5, limit: 10 }, { devices: 1, limit: 1e6 }]) assert.equal(readCount(bad), null, JSON.stringify(bad));
  assert.equal(readHome({ home: '<b>x</b>' }), null);
  assert.equal(readHome({}), null);
  assert.equal(appName('zirabo'), 'Cortibo', 'the issuer\'s id for Cortibo stays zirabo');
});

// ---------- forget devices ----------

test('forget: one POST with exactly code, device, app and scope; each answer', async () => {
  for (const scope of ['others', 'this']) {
    const f = fakeFetch([200, { status: 'ok', forgotten: 4, devices: 1, limit: 10 }]);
    assert.deepEqual(await forgetDevices(CODE, DEVICE, scope, { fetchFn: f }), { result: 'ok', forgotten: 4, count: { devices: 1, limit: 10 } });
    assert.equal(f.calls.length, 1);
    const [{ url, init, body }] = f.calls;
    assert.equal(url, FORGET_URL);
    assert.equal(init.method, 'POST');
    assert.equal(init.headers['Content-Type'], 'application/json');
    assert.equal(init.credentials, 'omit');
    assert.equal(init.referrerPolicy, 'no-referrer');
    assert.deepEqual(body, { code: CODE, device: DEVICE, app: 'bazibo', scope });
  }
  const r = async (a, scope = 'others') => (await forgetDevices(CODE, DEVICE, scope, { fetchFn: fakeFetch(a) })).result;
  assert.equal(await r([403, { error: 'revoked' }]), 'revoked');
  assert.equal(await r([400, { error: 'invalid' }]), 'invalid');
  assert.equal(await r([404, { error: 'unknown' }], 'this'), 'unknown');
  for (const a of LATER) assert.equal(await r(a), 'later', JSON.stringify(a));
  assert.equal((await forgetDevices(CODE, DEVICE, 'others', { fetchFn: fakeFetch('hang'), timeoutMs: 50 })).result, 'later');
  // a scope we do not know, or no fetch: nothing sent
  const none = fakeFetch(200);
  assert.equal((await forgetDevices(CODE, DEVICE, 'all', { fetchFn: none })).result, 'invalid');
  assert.equal(none.calls.length, 0);
  assert.equal((await forgetDevices(CODE, DEVICE, 'this', { fetchFn: null })).result, 'later');
});

test('the code adapter: drop() takes the code off and closes it; counted() marks it counted', async () => {
  let entry = { code: CODE, activated: false, retried: false, pending: true };
  const seen = [];
  const billing = createCodeBilling({ load: () => entry, keep: (e) => (entry = e), verify: async () => ({ ok: true, code: CODE }), activate: async () => 'ok' });
  billing.onOwnedChange((o) => seen.push(o));
  billing.counted('BZB1.someone-else');
  assert.equal(entry.activated, false, 'only the kept code');
  billing.counted(CODE);
  assert.deepEqual(entry, { code: CODE, activated: true, retried: false });
  billing.drop();
  assert.equal(entry, null);
  assert.deepEqual(seen, [false]);
  billing.drop(); // nothing kept: nothing happens
  assert.deepEqual(seen, [false]);
});

// ---------- the store purchase's code ----------

// what cordova-plugin-purchase 13.20 keeps: a Google Play receipt (with fields we must never send) and StoreKit 1's
const playReceipts = (state = 'finished', product = 'unlock_all') => [
  {
    platform: 'android-playstore',
    purchaseToken: TOKEN,
    orderId: 'GPA.1234-5678-9012-34567',
    transactions: [
      {
        platform: 'android-playstore',
        transactionId: 'GPA.1234-5678-9012-34567',
        state,
        products: [{ id: product }],
        nativePurchase: { purchaseToken: TOKEN, orderId: 'GPA.1234-5678-9012-34567', packageName: 'work.westerweel.bazibo', accountId: 'acc', profileId: 'p', signature: 'sig' },
      },
    ],
  },
];
const appleReceipts = (tx) => [
  {
    platform: 'ios-appstore',
    nativeData: { appStoreReceipt: 'MIIx...', bundleIdentifier: 'work.westerweel.bazibo' },
    transactions: [{ transactionId: 'appstore.application', state: 'approved', products: [{ id: 'work.westerweel.bazibo' }] }, { state: 'finished', products: [{ id: 'unlock_all' }], ...tx }],
  },
];

test('the proof: only the purchase token (Play) or the transaction id (Apple) of unlock_all, nothing else', () => {
  assert.deepEqual(purchaseProof(playReceipts(), 'play'), { store: 'play', token: TOKEN });
  assert.deepEqual(purchaseProof(playReceipts('approved'), 'play'), { store: 'play', token: TOKEN });
  // the receipt's token when the transaction has none
  const r = playReceipts();
  delete r[0].transactions[0].nativePurchase;
  assert.deepEqual(purchaseProof(r, 'play'), { store: 'play', token: TOKEN });
  for (const s of ['pending', 'cancelled', 'initiated']) assert.equal(purchaseProof(playReceipts(s), 'play'), null, s);
  assert.equal(purchaseProof(playReceipts('finished', 'other'), 'play'), null);
  // Apple: the original transaction id first, else the transaction id; never the whole-app receipt
  assert.deepEqual(purchaseProof(appleReceipts({ transactionId: '2000000123', originalTransactionId: '1000000999' }), 'apple'), { store: 'apple', transaction: '1000000999' });
  assert.deepEqual(purchaseProof(appleReceipts({ transactionId: '2000000123' }), 'apple'), { store: 'apple', transaction: '2000000123' });
  assert.equal(purchaseProof(appleReceipts({ transactionId: '2000000123', isPending: true }), 'apple'), null);
  assert.equal(purchaseProof([{ transactions: [{ transactionId: 'appstore.application', state: 'approved', products: [{ id: 'unlock_all' }] }] }], 'apple'), null);
  for (const bad of [null, [], [{}], [{ transactions: [null] }]]) assert.equal(purchaseProof(bad, 'play'), null);
  assert.equal(purchaseProof(playReceipts(), 'web'), null);
});

test('the claim: the exact Play and Apple bodies, nothing extra', async () => {
  const play = fakeFetch([200, { code: CODE, home: 'bazibo' }]);
  assert.deepEqual(await claimCode({ store: 'play', token: TOKEN }, { fetchFn: play }), { ok: true, code: CODE, home: 'bazibo' });
  assert.equal(play.calls.length, 1);
  assert.equal(play.calls[0].url, CLAIM_URL);
  assert.equal(play.calls[0].init.method, 'POST');
  assert.equal(play.calls[0].init.headers['Content-Type'], 'application/json');
  assert.equal(play.calls[0].init.credentials, 'omit');
  assert.deepEqual(play.calls[0].body, { store: 'play', package: 'work.westerweel.bazibo', product: 'unlock_all', token: TOKEN });
  const apple = fakeFetch([200, { code: CODE }]);
  assert.deepEqual(await claimCode({ store: 'apple', transaction: '1000000999', extra: 'never' }, { fetchFn: apple }), { ok: true, code: CODE, home: null });
  assert.deepEqual(apple.calls[0].body, { store: 'apple', bundle: 'work.westerweel.bazibo', product: 'unlock_all', transaction: '1000000999' });
  // straight from the plugin's receipts: the same bodies, none of the receipt's other fields
  assert.deepEqual(claimBody(purchaseProof(playReceipts(), 'play')), { store: 'play', package: APP_PACKAGE, product: 'unlock_all', token: TOKEN });
  assert.deepEqual(Object.keys(claimBody(purchaseProof(appleReceipts({ transactionId: '7' }), 'apple'))).sort(), ['bundle', 'product', 'store', 'transaction']);
  for (const bad of [null, {}, { store: 'play' }, { store: 'play', token: 'x y' }, { store: 'apple', transaction: '' }, { store: 'web', token: TOKEN }]) assert.equal(claimBody(bad), null, JSON.stringify(bad));
});

test("the claim's answers: not-paid, refunded, invalid, and everything else is try later", async () => {
  const proof = { store: 'play', token: TOKEN };
  const r = async (a, opts = {}) => (await claimCode(proof, { fetchFn: fakeFetch(a), ...opts })).reason;
  assert.equal(await r([402, { error: 'not-paid' }]), 'not-paid');
  assert.equal(await r([410, { error: 'refunded' }]), 'refunded');
  assert.equal(await r([400, { error: 'invalid' }]), 'invalid');
  assert.equal(await r([400, { error: 'product' }]), 'invalid');
  for (const a of LATER) assert.equal(await r(a), 'later', JSON.stringify(a));
  assert.equal(await r('hang', { timeoutMs: 50 }), 'later');
  // a 200 without a code of ours, or one the offline check refuses: never shown
  for (const body of [{}, { code: 'BZB1.nope' }, { code: `${CODE} ` }, { code: 42 }]) assert.equal(await r([200, body]), 'later', JSON.stringify(body));
  assert.equal(await r([200, { code: CODE }], { check: async () => false }), 'later');
  assert.equal(await r([200, { code: CODE }], { check: async () => { throw new Error('x'); } }), 'later');
  assert.equal((await claimCode(proof, { fetchFn: fakeFetch([200, { code: CODE }]), check: async () => true })).ok, true);
  // no proof on this device: nothing is sent
  const none = fakeFetch(200);
  assert.deepEqual(await claimCode(null, { fetchFn: none }), { ok: false, reason: 'no-purchase' });
  assert.equal(none.calls.length, 0);
});

// ---------- the network: CSP ----------

test('the CSP names exactly the single new addresses, and main.js takes each away while its flag is off', () => {
  const ALL = [ACTIVATE_URL, FORGET_URL, CLAIM_URL];
  for (const u of ALL) assert.match(u, /^https:\/\/api\.westerweel\.work\/bazibo\/[a-z/-]+$/, 'a single address, never a whole host');
  const html = read('index.html');
  const connect = /connect-src ([^;"]+)/.exec(html.slice(0, html.indexOf('</head>')))[1].trim().split(/\s+/);
  assert.deepEqual(connect, ["'self'", ...ALL]);
  // app-csp.js: exactly the same addresses, in the app only
  const src = read('js/app-csp.js');
  const added = [];
  const doc = { head: { appendChild: (el) => added.push(el) }, createElement: () => ({ setAttribute() {} }) };
  vm.runInNewContext(src, { window: { Capacitor: { isNativePlatform: () => true }, location: { protocol: 'https:', hostname: 'localhost' } }, document: doc });
  assert.deepEqual(added[0].content.split(' ').slice(1), ["'self'", ...ALL]);
  // the narrowing: the website never reaches the store claim, the forget address only with its flag
  assert.equal(narrowConnect({ app: false, forget: false }), `connect-src 'self' ${ACTIVATE_URL}`);
  assert.equal(narrowConnect({ app: false, forget: true, claim: true }), `connect-src 'self' ${ACTIVATE_URL} ${FORGET_URL}`);
  // the apps: as shipped today (counting on, both new flags off) only the activation
  assert.equal(narrowConnect({ app: true, counts: true }), `connect-src 'self' ${ACTIVATE_URL}`);
  assert.equal(narrowConnect({ app: true, counts: true, forget: true }), `connect-src 'self' ${ACTIVATE_URL} ${FORGET_URL}`);
  assert.equal(narrowConnect({ app: true, counts: true, claim: true }), `connect-src 'self' ${ACTIVATE_URL} ${CLAIM_URL}`);
  assert.equal(narrowConnect({ app: true, counts: true, forget: true, claim: true }), null, 'all on: app-csp.js already says exactly that');
  assert.equal(narrowConnect({ app: true, counts: false, forget: true }), "connect-src 'self'", 'no counting: nothing outside');
  assert.equal(narrowConnect({ app: true, counts: false, claim: true }), `connect-src 'self' ${CLAIM_URL}`);
  const main = read('js/main.js');
  assert.match(main, /const NARROW = narrowConnect\(\{ app: inApp\(window\), counts: APP_COUNTS, forget: FORGET_ON && !PARTNER_FULL, claim: CLAIM_ON && !PARTNER_FULL \}\);\s*if \(NARROW\) \{/);
  assert.ok(main.indexOf('const NARROW') < main.indexOf('async function boot('), 'narrowed before anything starts');
  // the smoke test reads data-app-csp-offline as "the app reaches nothing outside" (#174): only for connect-src 'self'
  assert.match(main, /meta\.setAttribute\(NARROW === "connect-src 'self'" \? 'data-app-csp-offline' : 'data-csp-narrow', ''\);/);
});

test('no import cycle: billing-native.js reaches the proof through a module that imports nothing', () => {
  // store-links.js imports billing-native.js, and unlock-code.js imports store-links.js: billing-native.js importing
  // code-devices.js made a cycle that broke the app's start on the emulator (CI, PR #467)
  const imports = (f) => [...read(f).matchAll(/^import [^;]*? from '([^']+)'/gm)].map((m) => m[1]);
  assert.deepEqual(imports('js/billing-native.js').sort(), ['./apple-receipt.js', './store-proof.js', './unlock.js']);
  assert.deepEqual(imports('js/store-proof.js'), []);
  assert.deepEqual(imports('js/apple-receipt.js'), [], 'the app receipt reader (#501) imports nothing either');
  assert.deepEqual(imports('js/unlock.js'), ['./partner-build.js']);
});

// ---------- main.js: flags off, nothing ----------

test('main.js: flags off, no block, no call, the activation body as before', () => {
  const main = read('js/main.js');
  assert.match(main, /const FORGET_ON = isOn\('apparaten-vergeten'\);/);
  assert.match(main, /const CLAIM_ON = isOn\('app-code-ophalen'\);/);
  assert.match(main, /if \(!PARTNER_FULL && \(FORGET_ON \|\| OTHER_APPS_ON \|\| \(CLAIM_ON && inApp\(window\)\)\)\) \{\s*codeDevices = setupCodeDevices\(/);
  assert.equal(main.match(/setupCodeDevices\(/g).length, 1);
  assert.match(main, /activate\(code, deviceId\(\), FORGET_ON \? \{ app: APP_ID, onCount: \(c\) => \(codeDevices \? codeDevices\.setCount\(c, code\) : \(earlyCount = \[c, code\]\)\) \} : \{\}\)/);
  assert.match(main, /if \(earlyCount\) codeDevices\.setCount\(\.\.\.earlyCount\);/);
  // the claim and forget calls live only in code-devices.js, called only from code-devices-ui.js
  assert.doesNotMatch(main, /claimCode|forgetDevices/);
  assert.doesNotMatch(read('js/billing-native.js'), /fetch\(|XMLHttpRequest|sendBeacon/, 'the store adapter only reads the proof');
});

// ---------- the Settings block and the limit card (a tiny DOM) ----------

class El {
  constructor(tag) {
    this.tag = tag;
    this.children = [];
    this.hidden = false;
    this.textContent = '';
    this.handlers = {};
    this.classList = { add() {}, toggle() {} };
  }
  append(...c) {
    this.children.push(...c);
  }
  after(el) {
    this.next = el;
  }
  addEventListener(type, fn) {
    this.handlers[type] = fn;
  }
  click() {
    this.handlers.click?.();
  }
  closest() {
    return this;
  }
}

function setup(opts = {}) {
  globalThis.document = { createElement: (tag) => new El(tag) };
  const els = { '#setting-parents': new El('div'), '#ov-note': new El('p'), '#screen-about .about-text': new El('article') };
  const cards = [];
  const gates = [];
  const opened = [];
  const fetchFn = opts.fetchFn || fakeFetch(500);
  let entry = opts.entry === undefined ? { code: CODE, activated: true, retried: false } : opts.entry;
  const adapter = createCodeBilling({ load: () => entry, keep: (e) => (entry = e), verify: async () => ({ ok: true, code: CODE }), activate: async () => 'ok' });
  return import('../web/js/code-devices-ui.js').then(({ setupCodeDevices }) => {
    const ui = setupCodeDevices({
      $: (s) => els[s] || null,
      t: (k, v) => (v ? `${k}${JSON.stringify(v)}` : k),
      askParent: (fn) => (gates.push(1), fn()),
      showOverlay: (card) => {
        cards.push(card);
        return card.field ? { value: '', readOnly: false, classList: { add() {} }, focus() {}, select() {} } : null;
      },
      hideOverlay: () => cards.push('hidden'),
      tap() {},
      starting: () => false,
      claimOn: opts.claimOn ?? false,
      forgetOn: opts.forgetOn ?? false,
      otherOn: opts.otherOn ?? false,
      openPage: () => opened.push(1),
      owned: () => opts.owned ?? false,
      native: () => opts.native ?? null,
      code: () => adapter,
      kept: () => entry,
      canForget: () => opts.canForget ?? true,
      device: () => DEVICE,
      verify: async () => ({ ok: true, code: CODE }),
      fetchFn,
      inApp: opts.inApp ?? false,
      linkInApp: opts.linkInApp ?? false,
    });
    const block = els['#setting-parents'].next;
    const [, text, mine, devices, which] = block.children;
    const about = els['#screen-about .about-text'].next; // Over Bazibo's block, under Mark's words
    const [aboutText, aboutWhich = null] = about.children;
    return { ui, block, text, mine, devices, which, about, aboutText, aboutWhich, cards, gates, opened, fetchFn, entry: () => entry };
  });
}

test('flags off: the block stays hidden and nothing is sent', async () => {
  const s = await setup({ native: { ownedByStore: () => true, proof: () => ({ store: 'play', token: TOKEN }) } });
  assert.equal(s.block.hidden, true);
  assert.equal(s.which.hidden, true);
  assert.equal(s.about.hidden, true, 'no block under Over Bazibo');
  assert.equal(s.ui.otherLine(), '');
  assert.equal(s.ui.otherButton(), null);
  assert.equal(s.mine.hidden, true);
  assert.equal(s.devices.hidden, true);
  assert.equal(s.ui.line(), '', 'no wording line without the flag');
  assert.equal(s.fetchFn.calls.length, 0);
});

test('the claim button: only for a store purchase, behind the gate; the code shown read-only with the line', async () => {
  const none = await setup({ claimOn: true, native: { ownedByStore: () => false } });
  assert.equal(none.mine.hidden, true, 'owned through a code (or not at all): no button');
  const f = fakeFetch([200, { code: CODE }]);
  const s = await setup({ claimOn: true, forgetOn: true, fetchFn: f, native: { ownedByStore: () => true, proof: () => ({ store: 'apple', transaction: '1000000999' }) } });
  assert.equal(s.mine.hidden, false);
  assert.equal(s.mine.textContent, 'myCode.get');
  s.mine.click();
  await new Promise((done) => setTimeout(done, 10));
  assert.equal(s.gates.length, 1, 'behind the parental gate');
  assert.equal(f.calls.length, 1);
  const shown = s.cards.at(-1);
  assert.equal(shown.title, 'myCode.shownTitle');
  assert.equal(shown.note, 'code.devicesLine');
  assert.ok(shown.buttons.some(([label]) => label === 'myCode.copy'));
  assert.equal(s.entry().code, CODE, 'the kept web code is untouched; the claimed code is shown, not kept');
  // each refusal: a calm card with its own words, never the label
  for (const [answer, key] of [[[402, { error: 'not-paid' }], 'myCode.notPaid'], [[410, { error: 'refunded' }], 'myCode.refunded'], [[503, { error: 'off' }], 'myCode.later'], [[502, { error: 'store' }], 'myCode.later'], ['throw', 'myCode.later']]) {
    const e = await setup({ claimOn: true, fetchFn: fakeFetch(answer), native: { ownedByStore: () => true, proof: () => ({ store: 'play', token: TOKEN }) } });
    await e.ui.fetchMine();
    assert.equal(e.cards.at(-1).text, key, JSON.stringify(answer));
  }
  const noProof = await setup({ claimOn: true, native: { ownedByStore: () => true, proof: () => null } });
  await noProof.ui.fetchMine();
  assert.equal(noProof.cards.at(-1).text, 'myCode.notPaid');
  assert.equal(noProof.fetchFn.calls.length, 0);
});

test('forget others / this from Settings; the done cards; this device takes the code off', async () => {
  const none = await setup({ forgetOn: true, entry: null });
  assert.equal(none.devices.hidden, true, 'no code kept: nothing to forget');
  const off = await setup({ forgetOn: true, canForget: false });
  assert.equal(off.devices.hidden, true, 'an app that does not count codes cannot reach the address');
  const f = fakeFetch([200, { status: 'ok', forgotten: 9, devices: 1, limit: 10 }]);
  const s = await setup({ forgetOn: true, fetchFn: f, entry: { code: CODE, activated: false, retried: true } });
  assert.equal(s.devices.hidden, false);
  assert.equal(s.block.hidden, false);
  s.devices.click();
  const card = s.cards.at(-1);
  assert.equal(card.title, 'devices.title');
  assert.deepEqual(card.buttons.map(([l]) => l), ['devices.others', 'devices.this', 'common.cancel']);
  await s.ui.forget('others', CODE);
  assert.deepEqual(f.calls[0].body, { code: CODE, device: DEVICE, app: 'bazibo', scope: 'others' });
  assert.equal(s.entry().activated, true, 'this device counts now');
  assert.match(s.cards.at(-1).text, /devices\.othersDone devices\.count\{"n":1,"limit":10\}/);
  // this device: confirm first, then the code comes off
  s.devices.click();
  s.cards.at(-1).buttons[1][2]();
  assert.equal(s.cards.at(-1).text, 'devices.thisConfirm');
  const g = await setup({ forgetOn: true, fetchFn: fakeFetch([404, { error: 'unknown' }]) });
  await g.ui.forget('this', CODE);
  assert.equal(g.entry(), null, 'never counted: forgotten all the same');
  assert.equal(g.cards.at(-1).text, 'devices.thisDone');
  const revoked = await setup({ forgetOn: true, fetchFn: fakeFetch([403, { error: 'revoked' }]) });
  await revoked.ui.forget('this', CODE);
  assert.equal(revoked.entry(), null, 'forget this device of a revoked code: the code comes off all the same');
  assert.equal(revoked.cards.at(-1).text, 'code.revoked');
  // another code's "forget others" never marks the kept code as counted
  const other = await setup({ forgetOn: true, fetchFn: fakeFetch([200, { status: 'ok', forgotten: 1 }]), entry: { code: CODE, activated: false, retried: false, pending: true } });
  await other.ui.forget('others', 'BZB1.another');
  assert.deepEqual(other.entry(), { code: CODE, activated: false, retried: false, pending: true });
  const later = await setup({ forgetOn: true, fetchFn: fakeFetch([503, { error: 'off' }]) });
  await later.ui.forget('this', CODE);
  assert.equal(later.entry().code, CODE, 'our server away: nothing changes');
  assert.equal(later.cards.at(-1).text, 'devices.later');
});

test('the limit message (409) offers to forget the other devices, then enters the code again', async () => {
  const f = fakeFetch([200, { status: 'ok', forgotten: 10, devices: 1, limit: 10 }]);
  const s = await setup({ forgetOn: true, fetchFn: f, entry: null });
  let retried = 0;
  s.ui.limitCard(CODE, () => retried++, { gate: true });
  const card = s.cards.at(-1);
  assert.match(card.text, /^devices\.limit\{"limit":10\} code\.devicesLine$/);
  assert.equal(card.buttons[0][0], 'devices.others');
  card.buttons[0][2]();
  await new Promise((done) => setTimeout(done, 10));
  assert.equal(s.gates.length, 1, 'the mail link and the late count come without the gate: asked here');
  assert.deepEqual(f.calls[0].body, { code: CODE, device: DEVICE, app: 'bazibo', scope: 'others' });
  assert.equal(retried, 1);
  // main.js shows it for a 409 whenever forgetting is possible
  const main = read('js/main.js');
  assert.match(main, /r\.reason === 'limit' && codeDevices\?\.canForget\(\)/);
  assert.match(main, /reason === 'limit' && code && codeDevices\?\.canForget\(\)\) return codeDevices\.limitCard/);
});

test('the wording follows the code\'s home: Bazibo by default, the other app\'s with its own limit', async () => {
  const s = await setup({ forgetOn: true });
  assert.equal(s.ui.line(CODE), 'code.devicesLine');
  s.ui.setCount({ devices: 2, limit: 3, home: 'zirabo' }, CODE);
  assert.equal(s.ui.line(CODE), 'code.devicesLineOther{"home":"Cortibo","limit":3}');
  assert.equal(s.ui.line('BZB1.other'), 'code.devicesLine', "another code never gets this one's home");
  assert.equal(s.ui.line(), 'code.devicesLine', 'the entry card (no code yet): Bazibo\'s line');
  s.ui.setCount({ devices: 2, limit: 10 }, CODE); // a reply without home keeps what the server said of this code
  assert.equal(s.ui.line(CODE), 'code.devicesLineOther{"home":"Cortibo","limit":10}');
  s.ui.setCount({ devices: 2, limit: 10, home: 'bazibo' }, CODE);
  assert.equal(s.ui.line(CODE), 'code.devicesLine');
  // the empty entry card (store-compliance.md): in the apps only the neutral half, never the other apps or the website
  assert.equal(s.ui.entryLine(), 'code.devicesLine', 'the website: the whole line');
  const app = await setup({ forgetOn: true, inApp: true });
  assert.equal(app.ui.entryLine(), 'code.devicesNeutral');
  assert.equal((await setup({ inApp: true })).ui.entryLine(), '', 'flag off: nothing');
  const main = read('js/main.js');
  assert.equal(main.match(/codeDevices\?\.entryLine\(\)/g).length, 2, 'both entry cards (website and apps)');
  assert.doesNotMatch(main, /codeDevices\?\.line\(\)/);
});

// ---------- the words ----------

test('every new string in all five languages; the store card never names a price, a link or buying', () => {
  const tables = allStrings();
  const keys = Object.keys(tables.nl).filter((k) => /^(myCode|devices)\./.test(k) || k.startsWith('code.devicesLine'));
  assert.ok(keys.length >= 28, String(keys.length));
  for (const l of LANGS) for (const k of keys) assert.ok(typeof tables[l][k] === 'string' && tables[l][k].length, `${l} ${k}`);
  setLang('nl');
  assert.equal(t('code.devicesLine'), 'Werkt op 10 apparaten in Bazibo. In onze andere apps op 3 apparaten per app. Je kunt oude apparaten zelf weghalen.');
  assert.equal(t('code.devicesLineOther', { home: 'Cortibo', limit: 3 }), 'Deze Cortibo-code werkt op 3 apparaten in Bazibo. Je kunt oude apparaten zelf weghalen.');
  assert.equal(t('code.devicesNeutral'), 'Je kunt oude apparaten zelf weghalen.');
  for (const l of LANGS) assert.doesNotMatch(tables[l]['code.devicesNeutral'], /Cortibo|Zirabo|Bazibo|web|site|10|3/i, l);
  // Mark, 24 Dec 2026: "Niet 1 app noemen": the devices line names only the code's home app, no other app as an example
  for (const l of LANGS) assert.doesNotMatch(tables[l]['code.devicesLine'], /Cortibo|Zirabo|Nines|Attago/, l);
  assert.equal(t('myCode.notPaid'), 'We konden je aankoop nog niet bevestigen. Probeer het later nog eens.');
  setLang('en');
  assert.equal(t('code.devicesLine'), 'Works on 10 devices in Bazibo. In our other apps, on 3 devices per app. You can remove old devices yourself.');
  setLang('de');
  assert.equal(t('code.devicesLine'), 'Funktioniert auf 10 Geräten in Bazibo. In unseren anderen Apps auf 3 Geräten pro App. Alte Geräte kannst du selbst entfernen.');
  assert.doesNotMatch(Object.values(tables.de).filter((v) => keys.some((k) => tables.de[k] === v)).join(' '), /\bSie\b|\bIhr(e|en)?\b/, 'German: du');
  setLang('nl');
  for (const l of LANGS) {
    for (const k of keys.filter((x) => x.startsWith('myCode.') || x.startsWith('code.devicesLine'))) {
      // the one address allowed: our contact mail as plain text on the store purchase's "Mijn code" card (myCode.store),
      // as Over Bazibo's contact line has it; never the website
      const v = k === 'myCode.store' ? tables[l][k].replace('hallo@bazibo.nl', '') : tables[l][k];
      assert.doesNotMatch(v, /https?:|www\.|bazibo\.nl|@|€|\$|\d+[,.]\d\d|\b(kopen|koop|buy|kaufen|acheter|achète|comprar)\b/i, `${l} ${k}: ${v}`);
    }
  }
});

test('Settings as tiles: a tile for each new button, behind the gate', () => {
  const parents = TILE_GROUPS.find((g) => g.id === 'parents').tiles;
  for (const [id, press] of [['mycode', '#btn-my-code'], ['devices', '#btn-code-devices'], ['codeapps', '#btn-code-apps']]) {
    const tile = parents.find((x) => x.id === id);
    assert.equal(tile.press, press);
    assert.equal(tile.gate, true);
    assert.ok(ICONS[id]);
  }
});

test('the site pages say the wording behind the flag, shipped hidden', () => {
  for (const [page, line] of [
    ['nl/voorwaarden/index.html', 'Werkt op 10 apparaten in Bazibo.'],
    ['en/terms/index.html', 'Works on 10 devices in Bazibo.'],
    ['nl/vragen/index.html', 'Werkt op 10 apparaten in Bazibo.'],
    ['en/help/index.html', 'Works on 10 devices in Bazibo.'],
    ['nl/privacy/index.html', 'Werkt op 10 apparaten in Bazibo.'],
    ['en/privacy/index.html', 'Works on 10 devices in Bazibo.'],
  ]) {
    const html = read(page);
    assert.ok(html.includes(line), page);
    for (const m of html.matchAll(/<[a-z]+[^>]*data-release="(app-code-ophalen|apparaten-vergeten)"[^>]*>/g)) assert.match(m[0], /\shidden[\s>]/, `${page}: ${m[0]}`);
  }
  for (const page of ['nl/privacy/index.html', 'en/privacy/index.html']) assert.match(read(page), /data-release="app-code-ophalen" hidden>[^<]*(purchase token|aankoopnummer)/, page);
});

// ---------- 'code-andere-apps': the line about our other apps (Mark, 23 Dec 2026) ----------

test("'code-andere-apps' is live (Mark, 24 Dec 2026: \"Code live\") and sends nothing", () => {
  assert.ok(RELEASE['code-andere-apps'] === true || RELEASE['code-andere-apps'] === false, 'true, or false after a kill');
  const main = read('js/main.js');
  assert.match(main, /const OTHER_APPS_ON = isOn\('code-andere-apps'\);/);
  assert.match(main, /if \(!PARTNER_FULL && \(FORGET_ON \|\| OTHER_APPS_ON \|\| \(CLAIM_ON && inApp\(window\)\)\)\)/);
  assert.match(main, /openPage: \(\) => openOutside\(CODE_PAGE_URL\(\)\)/);
  assert.match(main, /'https:\/\/westerweel\.work\/code\/' : 'https:\/\/westerweel\.work\/en\/code\/'/);
  // only after a code opened everything: never after a store purchase or a restore
  assert.equal(main.match(/showUnlocked\(t\('unlocked\.code'\), after, \{ code: true(?:, review: \{ passed: !!again \})? \}\)/g).length, 1);
  assert.doesNotMatch(main, /showUnlocked\(t\('unlocked\.(bought|restored)'\)[^)]*code: true/);
});

test('the other-apps line: where a code is kept, and on the website a button behind the gate', async () => {
  const none = await setup({ otherOn: true, entry: null });
  assert.equal(none.block.hidden, true, 'no code kept: nothing to say');
  const web = await setup({ otherOn: true });
  assert.equal(web.block.hidden, false);
  assert.equal(web.text.textContent, 'code.otherApps');
  assert.equal(web.which.hidden, false);
  assert.equal(web.which.textContent, 'code.otherAppsMore');
  web.which.click();
  assert.equal(web.gates.length, 1, 'behind the parental gate');
  assert.equal(web.opened.length, 1);
  const [label, , press] = web.ui.otherButton();
  assert.equal(label, 'code.otherAppsMore');
  press();
  assert.equal(web.gates.length, 2);
  assert.equal(web.opened.length, 2);
  // with the devices line on, both lines
  const both = await setup({ otherOn: true, forgetOn: true });
  assert.equal(both.text.textContent, 'code.devicesLine code.otherApps');
  // in the apps: the line, on a card from Settings, never the page
  const app = await setup({ otherOn: true, inApp: true });
  assert.equal(app.block.hidden, false);
  assert.equal(app.text.textContent, 'code.otherApps');
  assert.equal(app.which.hidden, false);
  assert.equal(app.which.textContent, 'code.otherAppsTile', 'in the apps no "Zie welke apps": the card only repeats the line');
  app.which.click();
  assert.equal(app.gates.length, 1);
  assert.equal(app.opened.length, 0, 'nothing leaves the app');
  assert.equal(app.cards.at(-1).title, 'code.otherAppsTile');
  assert.equal(app.cards.at(-1).text, 'code.otherApps');
  assert.deepEqual(app.cards.at(-1).buttons.map(([l]) => l), ['common.ok']);
  assert.equal(app.ui.otherButton(), null);
  assert.equal(app.ui.entryLine(), '', 'the empty entry card names no other app');
  // the store purchase's code card and the devices card carry it too
  const f = fakeFetch([200, { code: CODE }]);
  const claim = await setup({ otherOn: true, claimOn: true, inApp: true, fetchFn: f, native: { ownedByStore: () => true, proof: () => ({ store: 'play', token: TOKEN }) } });
  await claim.ui.fetchMine();
  assert.equal(claim.cards.at(-1).note, 'code.otherApps');
  assert.ok(!claim.cards.at(-1).buttons.some(([l]) => l === 'code.otherAppsMore'), 'no way out of the app on the store card');
  const dev = await setup({ otherOn: true, forgetOn: true });
  dev.devices.click();
  assert.match(dev.cards.at(-1).text, /code\.otherApps$/);
});

test('the other-apps strings in every language: no single app named, no price, link or buying (Mark, 24 Dec 2026)', () => {
  const tables = allStrings();
  for (const l of LANGS) {
    for (const k of ['code.otherApps', 'code.otherAppsMore', 'code.otherAppsTile', 'code.otherAppsTileSub', 'about.oneCode']) {
      const v = tables[l][k];
      assert.ok(typeof v === 'string' && v.length, `${l} ${k}`);
      assert.doesNotMatch(v, /https?:|www\.|\.nl|\.work|westerweel|€|\$|\b(kopen|koop|buy|kaufen|acheter|comprar|köp|satın)\b/i, `${l} ${k}: ${v}`);
      // "Niet 1 app noemen": not Cortibo, not Bazibo, not any other app of ours
      assert.doesNotMatch(v, /Cortibo|Zirabo|Bazibo|Nines|Attago|\{brand\}/, `${l} ${k}: ${v}`);
    }
  }
  setLang('nl');
  assert.equal(t('code.otherApps'), 'Deze code werkt in meerdere apps van ons.');
  assert.equal(t('code.otherAppsMore'), 'Zie welke apps');
  assert.equal(t('about.oneCode'), 'Eén code voor meerdere apps: met de code van de volledige versie open je ook onze andere apps.');
  setLang('en');
  assert.equal(t('code.otherApps'), 'This code works in several of our apps.');
  assert.equal(t('code.otherAppsMore'), 'See which apps');
  setLang('nl');
});

test('Over Bazibo: a block of its own under Mark\'s words; the website always with the gated button, the apps text only once open', async () => {
  // Mark's words stay as they were: nothing about the code in the sheet itself (AGENTS.md: only his own words)
  const html = read('index.html');
  const sheet = html.slice(html.indexOf('<article class="about-text">'), html.indexOf('</article>', html.indexOf('<article class="about-text">')));
  assert.doesNotMatch(sheet, /oneCode|about-code|otherApps/);
  assert.doesNotMatch(html, /id="about-code"/, 'built by code-devices-ui.js, never in index.html');
  const off = await setup({ otherOn: false });
  assert.equal(off.about.hidden, true, 'flag off: nothing');
  // the website: always, also without a code; "Zie welke apps" behind the gate opens westerweel.work's page
  const web = await setup({ otherOn: true, entry: null });
  assert.equal(web.about.hidden, false);
  assert.equal(web.aboutText.textContent, 'about.oneCode');
  assert.equal(web.aboutWhich.textContent, 'code.otherAppsMore');
  web.aboutWhich.click();
  assert.equal(web.gates.length, 1, 'behind the parental gate');
  assert.equal(web.opened.length, 1);
  // the apps: text only (no button, no link, no address), and only once the full version is open (rule 6)
  const closed = await setup({ otherOn: true, inApp: true, entry: null, owned: false });
  assert.equal(closed.about.hidden, true, 'nothing about other apps before a code or a purchase');
  const app = await setup({ otherOn: true, inApp: true, owned: true });
  assert.equal(app.about.hidden, false);
  assert.equal(app.aboutText.textContent, 'about.oneCode');
  assert.equal(app.aboutWhich, null, 'no button in the apps');
  assert.equal(app.about.children.length, 1);
  assert.equal(app.opened.length, 0);
  const main = read('js/main.js');
  assert.match(main, /owned: \(\) => !!unlock\?\.owned,/);
  assert.match(main, /if \(name === 'about'\) codeDevices\?\.render\(\);/);
});

test('in the app builds no link and no address to the code page unless app-code-link is on: only the website opens it', () => {
  const ui = read('js/code-devices-ui.js');
  // the one way out is openPage(), reached only where pageOut is true: the website, or the apps with 'app-code-link' (#540)
  assert.match(ui, /const pageOut = !inApp \|\| linkInApp;/);
  assert.match(ui, /inApp = false, linkInApp = false \} = deps;/, 'off unless main.js passes it');
  assert.match(ui, /askParent\(\(\) => \(pageOut \? \(hideOverlay\(\), openPage\(\)\) : otherCard\(\)\)\)/);
  assert.match(ui, /const aboutWhich = pageOut \? document\.createElement\('button'\) : null;/);
  assert.match(ui, /otherOn && pageOut\s*\?/);
  assert.match(read('js/main.js'), /linkInApp: isOn\('app-code-link'\),/);
  const code = ui.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''); // the code, not its comments
  assert.doesNotMatch(code, /westerweel\.work|href|<a\b|innerHTML/, 'no address or anchor in the UI module');
  const tables = allStrings();
  for (const [l, table] of Object.entries(tables)) {
    for (const [k, v] of Object.entries(table)) {
      if (/^(code\.|about\.|myCode\.|devices\.)/.test(k)) assert.doesNotMatch(String(v), /westerweel\.work\/(en\/)?code/, `${l} ${k}`);
    }
  }
});

// ---------- 'Mijn code' (Mark's mail of 24 Dec 2026, 10:32: "Ik denk bij For Parent (and caretakers) een tile met My code") ----------

test('Mijn code: the kept code to copy with the line; on the website also "Zie welke apps"; behind the gate', async () => {
  const off = await setup({ otherOn: false, owned: true });
  assert.equal(off.mine.hidden, true, 'flag off: no tile');
  const closed = await setup({ otherOn: true, owned: false, entry: null });
  assert.equal(closed.mine.hidden, true, 'nothing open: no code to show');
  const testBuild = await setup({ otherOn: true, owned: true, entry: null });
  assert.equal(testBuild.mine.hidden, true, 'open without a code or a store purchase (the test build): no tile');
  for (const inApp of [false, true]) {
    const s = await setup({ otherOn: true, owned: true, inApp });
    assert.equal(s.mine.hidden, false, `inApp ${inApp}`);
    assert.equal(s.block.hidden, false);
    assert.equal(s.mine.textContent, 'myCode.tile');
    s.mine.click();
    assert.equal(s.gates.length, 1, 'behind the parental gate');
    const card = s.cards.at(-1);
    assert.equal(card.title, 'myCode.shownTitle');
    assert.equal(card.text, 'myCode.keptText');
    assert.equal(card.note, 'code.otherApps');
    assert.equal(card.field.kind, 'code');
    const labels = card.buttons.map(([l]) => l);
    assert.deepEqual(labels, inApp ? ['myCode.copy', 'common.ok'] : ['myCode.copy', 'code.otherAppsMore', 'common.ok']);
    assert.equal(s.fetchFn.calls.length, 0, 'the kept code is shown from this device: no call');
    assert.equal(s.opened.length, 0);
    if (!inApp) {
      card.buttons[1][2]();
      assert.equal(s.gates.length, 2, '"Zie welke apps" asks a grown-up again');
      assert.equal(s.opened.length, 1);
    }
  }
  // with the devices line on, both lines under the code
  const both = await setup({ otherOn: true, forgetOn: true, owned: true });
  both.mine.click();
  assert.equal(both.cards.at(-1).note, 'code.devicesLine code.otherApps');
});

test('Mijn code after a store purchase: no code, an honest card; the claim only with its own flag', async () => {
  const store = { ownedByStore: () => true, proof: () => ({ store: 'play', token: TOKEN }) };
  const s = await setup({ otherOn: true, owned: true, inApp: true, entry: null, native: store });
  assert.equal(s.mine.hidden, false);
  assert.equal(s.mine.textContent, 'myCode.tile');
  s.mine.click();
  assert.equal(s.gates.length, 1);
  const card = s.cards.at(-1);
  assert.equal(card.title, 'myCode.tile');
  assert.equal(card.text, 'myCode.store');
  assert.deepEqual(card.buttons.map(([l]) => l), ['common.ok']);
  assert.equal(card.field, undefined);
  assert.equal(s.fetchFn.calls.length, 0, 'nothing sent without app-code-ophalen');
  // with 'app-code-ophalen' on: the issuer's code, as before
  const f = fakeFetch([200, { code: CODE }]);
  const claim = await setup({ otherOn: true, claimOn: true, owned: true, inApp: true, entry: null, fetchFn: f, native: store });
  assert.equal(claim.mine.textContent, 'myCode.get');
  claim.mine.click();
  await new Promise((done) => setTimeout(done, 10));
  assert.equal(f.calls.length, 1);
  assert.equal(claim.cards.at(-1).text, 'myCode.shown');
  // a code kept on this device wins over asking the issuer
  const kept = await setup({ otherOn: true, claimOn: true, owned: true, inApp: true, native: store });
  kept.mine.click();
  assert.equal(kept.cards.at(-1).text, 'myCode.keptText');
  assert.equal(kept.fetchFn.calls.length, 0);
});

test('Mijn code strings: all eight languages; the store card names no website, no price, only our contact mail', () => {
  const tables = allStrings();
  for (const l of LANGS) {
    for (const k of ['myCode.keptText', 'myCode.store']) assert.ok(typeof tables[l][k] === 'string' && tables[l][k].length > 20, `${l} ${k}`);
    assert.ok(tables[l]['myCode.store'].includes('hallo@bazibo.nl'), `${l}: the contact mail`);
    assert.equal(tables[l]['myCode.store'].split('@').length, 2, `${l}: one address`);
    assert.doesNotMatch(tables[l]['myCode.keptText'], /@|bazibo\.nl|website|web\b|site|Cortibo|Zirabo/i, `${l} keptText names no website or app`);
    assert.doesNotMatch(tables[l]['myCode.store'].replace('hallo@bazibo.nl', ''), /https?:|www\.|bazibo\.nl|website|\bsite\b|€|\$|\d/i, `${l} store`);
    // the restore button is named as the app names it
    assert.ok(tables[l]['myCode.store'].includes(tables[l]['offer.restore'].replace(/\u00ad/g, '')), `${l}: names ${tables[l]['offer.restore']}`);
  }
  setLang('nl');
  assert.equal(t('myCode.tile'), 'Mijn code');
  assert.match(t('myCode.store'), /^Je hebt de volledige versie via de winkel gekocht\./);
  assert.doesNotMatch(read('js/code-devices-ui.js').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''), /mailto|hallo@/, 'the address only in the strings, plain text');
});

// ---------- #540: the link in the apps (Mark's mail of 25 Dec 2026, 11:26: "Link. Zeker. Zit toch achter ouderslot.") ----------

test("app-code-link: the apps open westerweel.work's page too, only behind the gate and only where a code is", async () => {
  // Settings' block: "Zie welke apps", the gate, then the page
  const app = await setup({ otherOn: true, inApp: true, linkInApp: true });
  assert.equal(app.which.hidden, false);
  assert.equal(app.which.textContent, 'code.otherAppsMore');
  app.which.click();
  assert.equal(app.gates.length, 1, 'behind the parental gate');
  assert.equal(app.opened.length, 1);
  // the cards' button: behind the gate again
  const [label, , press] = app.ui.otherButton();
  assert.equal(label, 'code.otherAppsMore');
  press();
  assert.equal(app.gates.length, 2);
  assert.equal(app.opened.length, 2);
  // Mijn code's card carries it
  const mine = await setup({ otherOn: true, inApp: true, linkInApp: true, owned: true });
  mine.mine.click();
  assert.deepEqual(mine.cards.at(-1).buttons.map(([l]) => l), ['myCode.copy', 'code.otherAppsMore', 'common.ok']);
  assert.equal(mine.opened.length, 0, 'nothing opened before a parent asks for it');
  // Over Bazibo: the button, only once the full version is open (rule 6)
  assert.equal(mine.aboutWhich?.textContent, 'code.otherAppsMore');
  mine.aboutWhich.click();
  assert.equal(mine.opened.length, 1);
  const closed = await setup({ otherOn: true, forgetOn: true, inApp: true, linkInApp: true, entry: null, owned: false });
  assert.equal(closed.about.hidden, true, 'nothing about other apps before a code or a purchase');
  assert.equal(closed.which.hidden, true);
  assert.equal(closed.ui.entryLine(), 'code.devicesNeutral', 'the empty entry card: only the neutral half, no other app');
  // without code-andere-apps nothing at all
  const off = await setup({ otherOn: false, inApp: true, linkInApp: true, owned: true });
  assert.equal(off.ui.otherButton(), null);
  assert.equal(off.about.hidden, true);
});
