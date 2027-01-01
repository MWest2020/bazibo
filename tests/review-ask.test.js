// The review card after the full version opened (js/review-ask.js, flag 'review-vraag'; Mark, 1 Jan 2027).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createReviewAsk, reviewPlatform, reviewLinks, iosSystemReview, REVIEW_FLAG, IOS_WAIT_MS, IOS_PLUGIN } from '../web/js/review-ask.js';
import { PLAY_URL, APP_STORE_URL } from '../web/js/store-links.js';
import { RELEASE } from '../web/js/release.js';
import { allStrings, LANGS } from '../web/js/i18n.js';
import * as store from '../web/js/storage.js';
import { payloadOf } from '../web/js/transfer.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const win = (platform) => ({ Capacitor: { isNativePlatform: () => platform !== 'web', getPlatform: () => platform } });

/** A review card with every dependency recorded. */
function harness({ platform = 'android', on = true, asked = false, systemReview = null } = {}) {
  const log = { cards: [], opened: [], gates: 0, hides: 0, next: 0, waits: [], marked: 0 };
  let yes = asked;
  const ask = createReviewAsk({
    on: () => on,
    asked: () => yes,
    markAsked: () => ((yes = true), (log.marked += 1)),
    platform,
    show: (card) => log.cards.push(card),
    hide: () => (log.hides += 1),
    t: (k) => `<${k}>`,
    open: (url) => log.opened.push(url),
    askParent: (fn) => ((log.gates += 1), fn()),
    systemReview,
    wait: (fn, ms) => log.waits.push([fn, ms]),
  });
  const press = (label) => {
    const card = log.cards.at(-1);
    const b = card.buttons.find(([l]) => l === label);
    assert.ok(b, `no button ${label} in ${card.buttons.map(([l]) => l)}`);
    b[2]();
  };
  return { ask, log, press, setOn: (v) => (on = v) };
}

test("the flag is 'test': on the acceptance site and the previews only, never in an app or for players yet", () => {
  assert.equal(REVIEW_FLAG, 'review-vraag');
  assert.equal(RELEASE[REVIEW_FLAG], 'test');
});

test('the platform: the website, the Android app or the iOS app, from the Capacitor bridge', () => {
  assert.equal(reviewPlatform({}), 'web');
  assert.equal(reviewPlatform(win('web')), 'web');
  assert.equal(reviewPlatform(win('android')), 'android');
  assert.equal(reviewPlatform(win('ios')), 'ios');
});

test('where the card may send a parent: the website both stores, the Android app only Play, the iOS app no card (guideline 5.6.1)', () => {
  assert.deepEqual(reviewLinks('web'), [['review.play', PLAY_URL], ['review.apple', APP_STORE_URL]]);
  assert.deepEqual(reviewLinks('android'), [['review.yes', PLAY_URL]]);
  assert.deepEqual(reviewLinks('ios'), []);
});

test('the Android app: after Verder the card once, in Mark\'s words, Review schrijven opens the Play Store page, nothing asked first', () => {
  const { ask, log, press } = harness({ platform: 'android' });
  let done = 0;
  ask.afterUnlock(() => (done += 1), { passed: true });
  assert.equal(log.cards.length, 1);
  const card = log.cards[0];
  assert.equal(card.title, '<review.title>');
  assert.equal(card.text, '<review.text>');
  assert.deepEqual(card.marks, { text: REVIEW_FLAG }); // the red mark on acceptance
  assert.deepEqual(card.buttons.map(([l, cls]) => [l, cls]), [['<review.yes>', 'big primary'], ['<common.later>', 'big secondary']]);
  assert.equal(log.marked, 1, 'shown = remembered, whatever is pressed');
  assert.equal(done, 0, 'what Verder did waits for the card');
  press('<review.yes>');
  assert.deepEqual(log.opened, [PLAY_URL]);
  assert.equal(log.gates, 0, 'the parent passed the gate in this flow: not asked again');
  assert.equal(done, 1);
  // never again on this device
  ask.afterUnlock(() => (done += 1), { passed: true });
  assert.equal(log.cards.length, 1);
  assert.equal(done, 2);
});

test('Later: nothing opens, never asked again', () => {
  const { ask, log, press } = harness({ platform: 'android' });
  let done = 0;
  ask.afterUnlock(() => (done += 1), { passed: true });
  press('<common.later>');
  assert.deepEqual(log.opened, []);
  assert.equal(done, 1);
  ask.afterUnlock(() => (done += 1), { passed: true });
  assert.equal(log.cards.length, 1, 'no second card after Later');
  assert.equal(done, 2);
});

test('the website: the two store pages; the mail\'s link came without a gate, so a store button asks a parent first', () => {
  const { ask, log, press } = harness({ platform: 'web' });
  ask.afterUnlock(() => {}, { passed: false });
  assert.deepEqual(log.cards[0].buttons.map(([l]) => l), ['<review.play>', '<review.apple>', '<common.later>']);
  press('<review.apple>');
  assert.equal(log.gates, 1, 'the gate before leaving');
  assert.deepEqual(log.opened, [APP_STORE_URL]);
  const typed = harness({ platform: 'web' });
  typed.ask.afterUnlock(() => {}, { passed: true });
  typed.press('<review.play>');
  assert.equal(typed.log.gates, 0);
  assert.deepEqual(typed.log.opened, [PLAY_URL]);
});

test('the flag off, or shown before: Verder does exactly what it did, no card, nothing kept', () => {
  for (const opts of [{ on: false }, { asked: true }]) {
    const { ask, log } = harness({ platform: 'web', ...opts });
    let done = 0;
    ask.afterUnlock(() => (done += 1), { passed: true });
    assert.equal(done, 1);
    assert.equal(log.cards.length, 0);
    assert.equal(log.marked, 0);
    ask.whileUnlocked();
    assert.equal(log.waits.length, 0);
  }
});

test('the iOS app: never a card of ours; Apple\'s own request a moment after the happy card, once, only with the plugin', () => {
  const calls = [];
  const { ask, log } = harness({ platform: 'ios', systemReview: () => calls.push('review') });
  let done = 0;
  ask.afterUnlock(() => (done += 1), { passed: true });
  assert.equal(log.cards.length, 0);
  assert.equal(done, 1);
  ask.whileUnlocked();
  assert.equal(log.waits.length, 1);
  assert.equal(log.waits[0][1], IOS_WAIT_MS);
  assert.ok(IOS_WAIT_MS >= 1500, 'not as the result of the tap');
  log.waits[0][0]();
  assert.deepEqual(calls, ['review']);
  assert.equal(log.marked, 1);
  ask.whileUnlocked();
  assert.equal(log.waits.length, 1, 'once per device');
  // without the plugin: nothing at all
  const bare = harness({ platform: 'ios', systemReview: null });
  bare.ask.whileUnlocked();
  bare.ask.afterUnlock(() => {}, { passed: true });
  assert.equal(bare.log.waits.length + bare.log.cards.length + bare.log.marked, 0);
  // the Android app and the website never call Apple's request
  for (const platform of ['android', 'web']) {
    const h = harness({ platform, systemReview: () => calls.push(platform) });
    h.ask.whileUnlocked();
    assert.equal(h.log.waits.length, 0);
  }
  // a plugin that fails leaves nothing behind
  const broken = harness({ platform: 'ios', systemReview: () => { throw new Error('no scene'); } });
  broken.ask.whileUnlocked();
  assert.doesNotThrow(() => broken.log.waits[0][0]());
});

test("Apple's request comes only from the plugin the app carries; it is not in the apps yet", () => {
  assert.equal(iosSystemReview({}), null);
  assert.equal(iosSystemReview({ Capacitor: { isPluginAvailable: () => false, Plugins: {} } }), null);
  let asked = 0;
  const fn = iosSystemReview({ Capacitor: { isPluginAvailable: (n) => n === IOS_PLUGIN, Plugins: { [IOS_PLUGIN]: { requestReview: async () => (asked += 1) } } } });
  assert.equal(typeof fn, 'function');
  fn();
  assert.equal(asked, 1);
  // the hard rule: native additions only with Mark's word (AGENTS.md); this PR adds none
  const pkg = JSON.parse(read('package.json'));
  assert.deepEqual(Object.keys(pkg.dependencies).sort(), ['@capacitor/android', '@capacitor/app', '@capacitor/core', '@capacitor/ios', '@capacitor/preferences', 'cordova-plugin-purchase']);
});

test('only right after a purchase or a new code: main.js asks from the happy card of those two, never a restore, a kept code or a game', () => {
  const main = read('web/js/main.js');
  const calls = [...main.matchAll(/showUnlocked\(([^\n]*)\)/g)].map((m) => m[1]);
  const withReview = calls.filter((c) => c.includes('review:'));
  assert.equal(withReview.length, 2, calls.join('\n'));
  assert.ok(withReview.some((c) => c.startsWith("t('unlocked.bought')") && c.includes('passed: true')));
  assert.ok(withReview.some((c) => c.startsWith("t('unlocked.code')") && c.includes('passed: !!again')));
  assert.ok(calls.some((c) => c.startsWith("t('unlocked.restored')") && !c.includes('review')), 'a restore asks nothing');
  // the card is reached only through showUnlocked's Verder (and the iOS request while it shows)
  assert.equal([...main.matchAll(/reviewAsk\.(afterUnlock|whileUnlocked)\(/g)].length, 2);
  assert.doesNotMatch(read('web/js/review-ask.js'), /fetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage/);
});

test('the words: Mark\'s Dutch, every language, a plea, no question, no reward', () => {
  const all = allStrings();
  assert.equal(all.nl['review.title'], 'Fijn dat je {brand} steunt!');
  assert.equal(all.nl['review.text'], 'Je helpt ons enorm met een review in de winkel.');
  assert.equal(all.nl['review.yes'], 'Review schrijven');
  assert.equal(all.nl['common.later'], 'Later');
  for (const lang of LANGS) {
    for (const k of ['review.title', 'review.text', 'review.yes', 'review.play', 'review.apple']) assert.ok(all[lang][k], `${lang} ${k}`);
    const words = ['review.title', 'review.text', 'review.yes'].map((k) => all[lang][k]).join(' ');
    assert.doesNotMatch(words, /\?/, `${lang}: a plea, not a question: ${words}`);
    assert.doesNotMatch(words, /\b(sterren|stars?|sterne|étoiles?|estrellas?|stjärn\w*|gratis|free|kostenlos|gratuit|zdarma|beloning|reward|belohnung|récompense|recompensa|belöning)\b|hvězd|odměn|yıldız|ücretsiz|ödül|\d/i, `${lang}: ${words}`);
  }
  for (const k of ['review.title', 'review.text', 'review.yes']) assert.doesNotMatch(all.tr[k], /\{brand\}\S/, 'no Turkish suffix on a placeholder');
});

test('on the device only: the yes is kept, survives a merge and never travels', async () => {
  const m = new Map();
  const prefs = { get: async ({ key }) => ({ value: m.has(key) ? m.get(key) : null }), set: async ({ key, value }) => void m.set(key, value) };
  await store.init({ backend: store.preferencesBackend(prefs), legacyStorage: { getItem: () => null, setItem() {}, removeItem() {} } });
  assert.equal(store.reviewAsked(), false);
  store.saveReviewAsked();
  assert.equal(store.reviewAsked(), true);
  await store.flushed();
  const saved = JSON.parse(m.get(store.SAVE_KEY));
  assert.equal(saved.settings.reviewAsked, true);
  assert.equal('reviewAsked' in payloadOf(saved).settings, false, 'a transfer does not carry it');
  const merged = store.mergeSaves({ version: 1, games: {}, settings: { muted: false, lang: null }, purchase: {} }, { games: {}, settings: { reviewAsked: true }, purchase: {} }, false);
  assert.equal(merged.settings.reviewAsked, true);
});
