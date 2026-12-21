// The App Store purchase in the iPhone and iPad app across launches (bazibo #501, 21 Dec 2026: two buyers of 1.20.0
// whose full version did not stay open). StoreKit 1 (cordova-plugin-purchase's Cordova build, what the iOS app ships)
// never reports a finished purchase again at a later launch, and the app took that "not owned" as the store's answer:
// every buyer was locked again at the next start. These tests run the plugin's real store.js against a fake of its
// native side (tests/fixtures/storekit1.js) and the app's own adapters (billing-native.js, unlock.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appleAccount, launch } from './fixtures/storekit1.js';
import { receipt, inApp } from './fixtures/apple-receipt-der.js';
import { appleReceiptState } from '../web/js/apple-receipt.js';
import { createNativeBilling } from '../web/js/billing-native.js';
import { createUnlock } from '../web/js/unlock.js';

const memory = (v = false) => ({ get: () => v, set: (x) => (v = !!x) });

/** One start of the app: the plugin, the app's adapter and its unlock, as main.js builds them on iOS. */
async function start(account, { cache, kept, receipt: r = () => null } = {}) {
  const device = await launch(account, { receipt: r });
  const saved = { window: globalThis.window, document: globalThis.document };
  globalThis.window = device.window;
  globalThis.document = device.window.document;
  const billing = createNativeBilling(kept === undefined ? {} : { kept });
  const unlock = createUnlock({ billing, cache });
  const answer = await unlock.start();
  return {
    unlock,
    billing,
    answer,
    close() {
      device.close();
      globalThis.window = saved.window;
      globalThis.document = saved.document;
    },
  };
}

test('ios: before the fix, a buyer is locked again at the next start (the bug of 1.19.x and 1.20.0)', async () => {
  const account = appleAccount();
  const cache = memory();
  const one = await start(account, { cache });
  assert.equal(one.unlock.owned, false);
  const bought = await one.unlock.buy();
  assert.equal(bought.ok, true);
  assert.equal(one.unlock.owned, true, 'the purchase opens everything during this launch');
  await new Promise((r) => setTimeout(r, 1500)); // the finish() of the transaction
  one.close();
  assert.equal(account.unfinished.length, 0, 'the app finished the transaction, as it must');

  // the app as 1.20.0 built it (no `kept`): StoreKit 1 reports nothing at the next launch
  const two = await start(account, { cache });
  assert.deepEqual(two.answer, { ok: true, owned: false });
  assert.equal(two.unlock.owned, false, 'the cached purchase was cleared: the buyer is locked again');
  two.close();
});

test('ios: the full version stays open at every later start once the App Store confirmed it on this device', async () => {
  const account = appleAccount();
  const cache = memory();
  const kept = memory();
  const one = await start(account, { cache, kept });
  await one.unlock.buy();
  assert.equal(one.unlock.owned, true);
  assert.equal(kept.get(), true, 'the device keeps that Apple confirmed it');
  await new Promise((r) => setTimeout(r, 1500));
  one.close();
  for (let i = 0; i < 3; i++) {
    const again = await start(account, { cache, kept });
    assert.equal(again.answer.ok, true);
    assert.equal(again.answer.owned, true, `launch ${i + 2}: still open`);
    assert.equal(again.unlock.owned, true);
    again.close();
  }
});

test('ios: a buyer whose 1.20.0 already locked them again opens with the app receipt, without pressing anything', async () => {
  const account = appleAccount();
  account.purchases.push({ id: '570002915255446', product: 'unlock_all', date: Date.now() - 864e5 });
  const cache = memory(false); // 1.20.0 cleared it
  const kept = memory(false); // 1.20.0 had no such mark
  const r = () => receipt({ purchases: [inApp({ transaction: '570002915255446' })] });
  const s = await start(account, { cache, kept, receipt: r });
  assert.deepEqual(s.answer, { ok: true, owned: true });
  assert.equal(s.unlock.owned, true);
  assert.equal(kept.get(), true);
  s.close();
});

test('ios: without a receipt that lists it, "Aankoop herstellen" opens it, and it stays open after that', async () => {
  const account = appleAccount();
  account.purchases.push({ id: '570002915255446', product: 'unlock_all', date: Date.now() - 864e5 });
  const cache = memory(false);
  const kept = memory(false);
  // a new iPad of the same Apple ID: its receipt lists nothing yet
  const one = await start(account, { cache, kept, receipt: () => receipt({ purchases: [] }) });
  assert.equal(one.unlock.owned, false, 'nothing on this device says so yet');
  const restored = await one.unlock.restore();
  assert.equal(restored.ok, true);
  assert.equal(restored.owned, true);
  assert.equal(kept.get(), true);
  await new Promise((r) => setTimeout(r, 1500));
  one.close();
  const two = await start(account, { cache, kept });
  assert.equal(two.unlock.owned, true, 'the next start keeps it');
  two.close();
});

test('ios: a restore whose receipt refresh fails afterwards still opens what StoreKit restored', async () => {
  const account = appleAccount();
  account.purchases.push({ id: '570002915255446', product: 'unlock_all', date: Date.now() - 864e5 });
  account.refreshFails = true;
  const kept = memory(false);
  const one = await start(account, { cache: memory(false), kept, receipt: () => receipt({ purchases: [] }) });
  const restored = await one.unlock.restore();
  assert.deepEqual(restored, { ok: true, owned: true });
  assert.equal(kept.get(), true);
  await new Promise((r) => setTimeout(r, 1500));
  one.close();
});

test('ios: a refund in the app receipt closes it again; a restore that finds nothing never does', async () => {
  const account = appleAccount();
  const kept = memory(true);
  const refunded = () => receipt({ purchases: [inApp({ cancelled: '2026-12-22T09:00:00Z' })] });
  const s = await start(account, { cache: memory(true), kept, receipt: refunded });
  assert.equal(s.unlock.owned, false);
  assert.equal(kept.get(), false);
  s.close();

  const kept2 = memory(true);
  const t = await start(appleAccount(), { cache: memory(true), kept: kept2 });
  assert.equal(t.unlock.owned, true);
  const r = await t.unlock.restore(); // another Apple ID on this device: nothing to restore
  assert.equal(r.owned, true);
  assert.equal(t.unlock.owned, true, 'what this device bought stays open');
  t.close();
});

test('ios: a payment sheet that stays open and is then cancelled, or Ask to Buy, never opens anything for good', async () => {
  for (const answer of ['cancel', 'deferred']) {
    const account = appleAccount();
    account.answer = answer;
    account.sheetMs = 1200; // the plugin's placeholder transaction is in its receipt meanwhile
    const cache = memory(false);
    const kept = memory(false);
    const one = await start(account, { cache, kept, receipt: () => receipt({ purchases: [] }) });
    try {
      const r = await one.unlock.buy();
      assert.equal(one.unlock.owned, false, `${answer}: not open`);
      assert.equal(kept.get(), false, `${answer}: nothing kept`);
      if (answer === 'deferred') assert.deepEqual(r, { ok: true, owned: false, pending: true });
      else assert.equal(r.reason, 'cancelled');
      await new Promise((done) => setTimeout(done, 800));
      assert.equal(one.unlock.owned, false, `${answer}: still not open after the plugin's receipt updates`);
    } finally {
      one.close();
    }
    const two = await start(account, { cache, kept });
    assert.equal(two.unlock.owned, false, `${answer}: not open at the next start`);
    two.close();
  }
});

test('ios: the receipt alone opens it even when the device cannot keep the mark', async () => {
  const account = appleAccount();
  const broken = { get: () => false, set() { throw new Error('storage full'); } };
  for (const kept of [broken, undefined]) {
    const s = await start(account, { cache: memory(false), kept, receipt: () => receipt({ purchases: [inApp()] }) });
    assert.equal(s.unlock.owned, true);
    s.close();
  }
});

test('ios: a restore that fails and brought nothing back says so', async () => {
  const account = appleAccount();
  account.refreshFails = true;
  const s = await start(account, { cache: memory(false), kept: memory(false), receipt: () => receipt({ purchases: [] }) });
  assert.deepEqual(await s.unlock.restore(), { ok: false, reason: 'failed' });
  assert.equal(s.unlock.owned, false);
  s.close();
});

test('android: unchanged, the store\'s "not owned" at a start still closes it (Google Play lists every purchase)', async () => {
  const kept = memory(true);
  const store = {
    verbosity: 0,
    register() {},
    when() {
      const o = { approved: () => o, finished: () => o, receiptUpdated: () => o };
      return o;
    },
    initialize: async () => [],
    owned: () => false,
    get: () => ({ pricing: { price: '€ 1,00' }, getOffer: () => ({}) }),
    localReceipts: [],
  };
  const saved = { window: globalThis.window, document: globalThis.document };
  globalThis.window = { CdvPurchase: { LogLevel: { WARNING: 1 }, Platform: { GOOGLE_PLAY: 'gp', APPLE_APPSTORE: 'ios-appstore' }, ProductType: { NON_CONSUMABLE: 'nc' }, ErrorCode: {}, store }, Capacitor: { getPlatform: () => 'android' } };
  globalThis.document = { addEventListener() {} };
  try {
    const unlock = createUnlock({ billing: createNativeBilling({ kept }), cache: memory(true) });
    assert.deepEqual(await unlock.start(), { ok: true, owned: false });
    assert.equal(unlock.owned, false);
    assert.equal(kept.get(), true, 'the Apple mark is never read or written on Android');
  } finally {
    globalThis.window = saved.window;
    globalThis.document = saved.document;
  }
});

test('apple receipt: reads Apple\'s BER container and plain DER; owned, cancelled, other products, other bundles, garbage', () => {
  for (const ber of [true, false]) {
    assert.equal(appleReceiptState(receipt({ ber, purchases: [inApp()] }), 'unlock_all', 'work.westerweel.bazibo'), 'owned');
    assert.equal(appleReceiptState(receipt({ ber, purchases: [] }), 'unlock_all', 'work.westerweel.bazibo'), 'none');
    assert.equal(appleReceiptState(receipt({ ber, purchases: [inApp({ product: 'other' })] }), 'unlock_all'), 'none');
    assert.equal(appleReceiptState(receipt({ ber, purchases: [inApp({ cancelled: '2026-12-22T09:00:00Z' })] }), 'unlock_all'), 'cancelled');
    assert.equal(
      appleReceiptState(receipt({ ber, purchases: [inApp({ cancelled: '2026-12-22T09:00:00Z' }), inApp({ transaction: '2' })] }), 'unlock_all'),
      'owned',
      'bought again after a refund',
    );
    assert.equal(appleReceiptState(receipt({ ber, bundle: 'work.westerweel.zirabo', purchases: [inApp()] }), 'unlock_all', 'work.westerweel.bazibo'), 'none');
  }
  for (const junk of [null, undefined, '', 'not base64 !!', 42, Buffer.from(new Uint8Array(500).fill(0x30)).toString('base64'), Buffer.from([0x30, 0x80, 0x31, 0x80]).toString('base64')]) {
    assert.equal(appleReceiptState(junk, 'unlock_all'), 'none');
  }
  // cut short anywhere: never throws, never "owned" from part of a receipt
  for (const ber of [true, false]) {
    const whole = Buffer.from(receipt({ ber, purchases: [inApp()] }), 'base64');
    for (let n = 12; n < whole.length; n += 3) assert.equal(appleReceiptState(whole.subarray(0, n).toString('base64'), 'unlock_all'), 'none', `${ber ? 'BER' : 'DER'} cut at ${n}`);
  }
  // a real receipt often has no cancellation date at all (attribute 1712 absent)
  assert.equal(appleReceiptState(receipt({ purchases: [inApp({ noCancelField: true })] }), 'unlock_all'), 'owned');
  // hostile shapes: deep indefinite nesting, endless children, a chunk that is not an OCTET STRING
  const deep = Buffer.concat([Buffer.alloc(4000, 0).fill(Buffer.from([0x30, 0x80])), Buffer.alloc(4000, 0)]);
  assert.equal(appleReceiptState(deep.toString('base64'), 'unlock_all'), 'none');
  const wide = Buffer.concat([Buffer.from([0x30, 0x80]), Buffer.alloc(200000).fill(Buffer.from([0x05, 0x00])), Buffer.from([0, 0])]);
  const t0 = Date.now();
  assert.equal(appleReceiptState(wide.toString('base64'), 'unlock_all'), 'none');
  assert.ok(Date.now() - t0 < 1000, 'a garbled receipt is given up on quickly');
  const badChunk = Buffer.from([0x24, 0x80, 0x84, 0x02, 0x31, 0x00, 0x00, 0x00, 0x30, 0x00, 0x30, 0x00, 0x30, 0x00]);
  assert.equal(appleReceiptState(badChunk.toString('base64'), 'unlock_all'), 'none');
});
