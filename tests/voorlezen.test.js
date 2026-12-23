import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import {
  CHOICES,
  CHUNK,
  NO_PLAY_LINE,
  PLAY_LINES,
  chunks,
  cleanText,
  createReader,
  joinText,
  pickVoice,
  readChoice,
  registerSpeaker,
  speakerFor,
  speechLang,
} from '../web/js/voorlezen.js';
import { RELEASE } from '../web/js/release.js';
import { GROUPS as TILE_GROUPS } from '../web/js/settings-tiles.js';
import { allStrings } from '../web/js/i18n.js';
import * as store from '../web/js/storage.js';
import { payloadOf, sanitizePayload, mergeTransfer, replaceTransfer } from '../web/js/transfer.js';
import { backAction } from '../web/js/back.js';

// Voorlezen / Read aloud (flag 'voorlezen'; Ipse de Bruggen's request Mark forwarded on 15 Dec 2026, and his "Kunnen we
// dit maken, en afschermen in het ouder / setting portaal?").

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const html = read('web/index.html');
const main = read('web/js/main.js');
const ui = read('web/js/voorlezen-ui.js');
const core = read('web/js/voorlezen.js');

test("the release flag: test only; set up in one place, only with the flag on; nothing in the HTML", () => {
  assert.ok(RELEASE.voorlezen === 'test' || RELEASE.voorlezen === false || RELEASE.voorlezen === true);
  assert.equal((main.match(/setupVoorlezen\(/g) || []).length, 1);
  const at = main.indexOf('voorlezen = setupVoorlezen(');
  assert.match(main.slice(main.lastIndexOf('if (', at), at), /^if \(isOn\('voorlezen'\)\) \{/);
  assert.doesNotMatch(html.replace(/<link rel="modulepreload"[^>]*>/g, ''), /voorlez|voorlees/i, 'only its modules in the preload list');
  assert.equal(backAction({ screen: 'voorlezen' }), 'settings');
});

test('nothing leaves the device: no network, no storage but the save, no analytics', () => {
  for (const src of [ui, core]) {
    assert.doesNotMatch(src, /localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest|sendBeacon|WebSocket|import\(/);
  }
  // only a voice that runs on the device
  assert.match(core, /v\.localService === true/);
});

test('the choices only after the gate; the gate itself is never read', () => {
  assert.match(ui, /open\.addEventListener\('click', \(\) => \{[\s\S]*?askParent\(\(\) => \{[\s\S]*?show\('voorlezen'\)/);
  // askParent's card has no `speak`, and showOverlay hands `speak` (default false) to the card
  const gate = main.slice(main.indexOf('function askParent('), main.indexOf('\nfunction ', main.indexOf('function askParent(') + 10));
  assert.doesNotMatch(gate, /speak/);
  assert.match(main, /function showOverlay\(\{[^)]*speak = false \}\)/);
  assert.match(main, /voorlezen\?\.card\(\{ speak, title, text, steps \}\);\n\s+\$\('#overlay'\)\.hidden = false;/);
  // no offer, price or code card asks for it: only the games' how-to cards
  const speakers = [];
  for (const dir of readdirSync(new URL('../web/games/', import.meta.url))) {
    for (const f of readdirSync(new URL(`../web/games/${dir}/`, import.meta.url))) {
      if (!f.endsWith('.js')) continue;
      const src = read(`web/games/${dir}/${f}`);
      if (/speak: true/.test(src)) speakers.push(dir);
    }
  }
  assert.doesNotMatch(main.replace(/speak = false/, ''), /speak: true/, 'no shell card is read');
  assert.ok(!speakers.includes('papegaai'), 'never in Papegaai');
});

test('every how-to card has the speaker button', () => {
  const games = readdirSync(new URL('../web/games/', import.meta.url));
  let cards = 0;
  for (const dir of games) {
    const file = `web/games/${dir}/${dir}.js`;
    if (!existsSync(new URL(`../${file}`, import.meta.url))) continue;
    const src = read(file);
    // every showOverlay call whose title is a how-to title
    for (const m of src.matchAll(/showOverlay\(\{/g)) {
      const call = src.slice(m.index, src.indexOf('buttons', m.index));
      if (/howTitle/.test(call) || (dir === 'kermis' && /title: t\(title\)/.test(call))) {
        cards += 1;
        assert.match(call, /speak: true/, `${dir}: its how-to card`);
      }
    }
  }
  assert.ok(cards >= 28, `${cards} how-to cards`);
});

test('the play lines: every element there once, Papegaai never; every game either reads a line or is listed', () => {
  for (const [name, sels] of Object.entries(PLAY_LINES)) {
    assert.match(html, new RegExp(`<section id="screen-${name}" `), name);
    const section = html.slice(html.indexOf(`<section id="screen-${name}" `), html.indexOf('</section>', html.indexOf(`<section id="screen-${name}" `)));
    assert.match(section, /<header class="bar/, `${name}: a header for the button`);
    for (const sel of sels) {
      const id = sel.slice(1);
      assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, sel);
      assert.ok(section.includes(`id="${id}"`), `${sel} on screen-${name}`);
    }
  }
  assert.ok(!('papegaai' in PLAY_LINES), 'a voice from the device would be recorded');
  const games = readdirSync(new URL('../web/games/', import.meta.url)).filter((d) => existsSync(new URL(`../web/games/${d}/meta.js`, import.meta.url)));
  for (const id of games) assert.ok(id in PLAY_LINES || NO_PLAY_LINE.includes(id), `${id}: a line to read, or in NO_PLAY_LINE`);
});

test('the choice: uit, aan, auto; anything else is off', () => {
  assert.deepEqual([...CHOICES], ['uit', 'aan', 'auto']);
  for (const v of [undefined, null, 'AAN', 1, true, {}]) assert.equal(readChoice(v), 'uit');
  assert.equal(readChoice('auto'), 'auto');
});

test('a voice on the device in the language of the app, never one that sends the text away', () => {
  assert.equal(speechLang('nl'), 'nl-NL');
  assert.equal(speechLang('de'), 'de-DE');
  assert.equal(speechLang('en'), 'en-GB');
  const v = (name, lang, local = true, def = false) => ({ name, lang, localService: local, default: def });
  const google = v('Google Nederlands', 'nl-NL', false);
  const belgian = v('Ellen', 'nl-BE');
  const dutch = v('Xander', 'nl_NL');
  assert.equal(pickVoice([google], 'nl'), null, 'a network voice is never used');
  assert.equal(pickVoice([google, belgian], 'nl'), belgian);
  assert.equal(pickVoice([google, belgian, dutch], 'nl'), dutch, 'the exact tag first');
  assert.equal(pickVoice([v('Anna', 'de-DE'), v('Petra', 'de-DE', true, true)], 'de').name, 'Petra', 'the default among equals');
  assert.equal(pickVoice([v('Samantha', 'en-US')], 'en').name, 'Samantha', 'any English');
  assert.equal(pickVoice([v('Samantha', 'en-US')], 'nl'), null, 'never another language');
  assert.equal(pickVoice([], 'nl'), null);
  assert.equal(pickVoice(undefined, 'nl'), null);
});

test('the words: one line, no pictures; long text in pieces at a sentence', () => {
  assert.equal(cleanText('  Sleep  met je\nvinger 🚂 naar het station!  '), 'Sleep met je vinger naar het station!');
  assert.equal(joinText(['Leg het spoor', 'Sleep met je vinger.', '', null]), 'Leg het spoor. Sleep met je vinger.');
  const long = Array.from({ length: 12 }, (_, i) => `Dit is zin nummer ${i + 1} van de uitleg.`).join(' ');
  const parts = chunks(long);
  assert.ok(parts.length > 1);
  for (const p of parts) assert.ok(p.length <= CHUNK, p);
  assert.equal(parts.join(' '), cleanText(long));
  assert.ok(parts.slice(0, -1).every((p) => p.endsWith('.')), 'cut at the end of a sentence');
  assert.deepEqual(chunks(''), []);
});

function fakeSynth(voices) {
  const said = [];
  let listener = null;
  return {
    said,
    cancelled: 0,
    getVoices: () => voices,
    speak(u) {
      said.push(u);
    },
    cancel() {
      this.cancelled += 1;
    },
    addEventListener(type, fn) {
      if (type === 'voiceschanged') listener = fn;
    },
    fire: () => listener?.(),
  };
}
class Utt {
  constructor(text) {
    this.text = text;
  }
}

test('the reader: the device voice, a little slower; stop and a second run end the first', () => {
  let lang = 'nl';
  const synth = fakeSynth([{ name: 'Xander', lang: 'nl-NL', localService: true }, { name: 'Anna', lang: 'de-DE', localService: true }]);
  const r = createReader({ synth, Utterance: Utt, lang: () => lang });
  assert.equal(r.available(), true);
  let ended = 0;
  assert.equal(r.speak('Zoek de woorden.', { onEnd: () => (ended += 1) }), true);
  assert.equal(synth.said.length, 1);
  assert.equal(synth.said[0].voice.name, 'Xander');
  assert.equal(synth.said[0].lang, 'nl-NL');
  assert.ok(synth.said[0].rate < 1);
  assert.equal(r.speaking(), true);
  synth.said[0].onend();
  assert.equal(ended, 1);
  assert.equal(r.speaking(), false);
  r.speak('Een.', { onEnd: () => (ended += 1) });
  r.speak('Twee.'); // the first run ends (its onEnd), the engine is cancelled first
  assert.equal(ended, 2);
  r.stop();
  assert.equal(r.speaking(), false);
  lang = 'de';
  r.speak('Hallo.');
  assert.equal(synth.said.at(-1).voice.name, 'Anna', 'the language of the app now');
  lang = 'en';
  assert.equal(r.available(), false, 'no English voice here');
  assert.equal(r.speak('Hello.'), false);
  assert.equal(r.speak(''), false);
});

test('no speech in this WebView: nothing available, nothing thrown', () => {
  for (const [synth, Utterance] of [[undefined, undefined], [null, Utt], [fakeSynth([]), undefined], [fakeSynth([]), Utt]]) {
    const r = createReader({ synth, Utterance, lang: () => 'nl' });
    assert.equal(r.available(), false);
    assert.equal(r.speak('Hallo'), false);
    r.stop();
    r.onVoices(() => {});
  }
  const throwing = { getVoices: () => { throw new Error('no'); }, speak() {}, cancel() {} };
  assert.equal(createReader({ synth: throwing, Utterance: Utt, lang: () => 'nl' }).available(), false);
});

test("a menu's speaker only while one is registered (voorlezen-ui.js, the flag on)", () => {
  registerSpeaker(null);
  assert.equal(speakerFor(() => 'x'), null);
  registerSpeaker((text) => ({ text }));
  assert.equal(speakerFor('hoi').text, 'hoi');
  registerSpeaker(null);
  for (const g of ['baghchal', 'pachisi', 'schaak']) assert.match(read(`web/games/${g}/${g}.js`), /const readHow = speakerFor\(/, g);
});

test('stored on this device only, never in a transfer; a merge keeps a choice made meanwhile', () => {
  store.saveReadAloud('auto');
  assert.equal(store.loadReadAloud(), 'auto');
  store.saveReadAloud('loud');
  assert.equal(store.loadReadAloud(), 'auto', 'only a known choice');
  const sent = payloadOf(store.snapshot()).settings;
  assert.equal('readAloud' in sent, false, 'not in Voortgang overzetten');
  const stored = { version: 1, games: {}, settings: { muted: true, lang: 'en' }, purchase: {} };
  assert.equal(store.mergeSaves(stored, { games: {}, settings: { readAloud: 'aan' } }, false).settings.readAloud, 'aan');
  const evil = { ...payloadOf(store.snapshot()), settings: { muted: false, lang: 'nl', readAloud: 'auto' } };
  const clean = sanitizePayload(evil);
  assert.equal('readAloud' in (clean.settings || {}), false);
  const mine = { version: 1, games: {}, settings: { readAloud: 'aan' }, purchase: {} };
  for (const merged of [mergeTransfer(mine, clean), replaceTransfer(mine, clean)]) assert.equal(merged.settings.readAloud, 'aan');
  store.saveReadAloud('uit');
});

test("the voice (Stem: Pim or Nathalie) on this device only, per language, never in a transfer; a merge keeps it", () => {
  assert.equal(store.loadReadAloudVoice('nl'), undefined, 'none: the default, Pim');
  store.saveReadAloudVoice('nl', 'nathalie');
  assert.equal(store.loadReadAloudVoice('nl'), 'nathalie');
  store.saveReadAloudVoice('nl', 'Robert; drop table');
  assert.equal(store.loadReadAloudVoice('nl'), 'nathalie', 'only a plain id');
  assert.equal(store.loadReadAloudVoice('en'), undefined);
  assert.equal('readAloudVoice' in payloadOf(store.snapshot()).settings, false, 'not in Voortgang overzetten');
  const evil = { ...payloadOf(store.snapshot()), settings: { muted: false, lang: 'nl', readAloudVoice: { nl: 'nathalie' } } };
  assert.equal('readAloudVoice' in (sanitizePayload(evil).settings || {}), false);
  const stored = { version: 1, games: {}, settings: { muted: true, lang: 'nl' }, purchase: {} };
  assert.deepEqual(store.mergeSaves(stored, { games: {}, settings: { readAloudVoice: { nl: 'nathalie', x: 1 } } }, false).settings.readAloudVoice, { nl: 'nathalie' });
  store.saveReadAloudVoice('nl', 'pim');
  // the screen: the choice only where a language has two voices, its words in every language
  const ui = read('web/js/voorlezen-ui.js');
  assert.match(ui, /voiceRow\.hidden = !own \|\| voices\.length < 2;/);
  for (const lang of Object.keys(allStrings())) {
    for (const k of ['voorlezen.voiceLabel', 'voorlezen.voice.pim', 'voorlezen.voice.nathalie']) assert.ok(allStrings()[lang][k], `${lang} ${k}`);
  }
});

test('a tile in Voor ouders that asks a grown-up first; its words in every language, du', () => {
  const tile = TILE_GROUPS.find((g) => g.id === 'parents').tiles.find((x) => x.id === 'voorlezen');
  assert.equal(tile.press, '#btn-voorlezen');
  assert.equal(tile.gate, true);
  const keys = ['title', 'text', 'textOn', 'textAuto', 'noVoiceShort', 'open', 'lead', 'on', 'auto', 'voice', 'noVoice', 'sample', 'read', 'stop'].map((k) => `voorlezen.${k}`);
  for (const lang of ['nl', 'en', 'de']) for (const k of [...keys, 'settings.tile.voorlezen', 'settings.tile.voorlezenSub']) assert.ok(allStrings()[lang][k], `${lang} ${k}`);
  for (const k of keys) assert.doesNotMatch(allStrings().de[k], /\bSie\b|\bIhnen\b|\bIhr\b/, k);
});

test('quiet when the card closes, on a new screen and in the background', () => {
  assert.match(ui, /new MutationObserver\(\(\) => \{\n\s+if \(\$\('#overlay'\)\.hidden\) reader\.stop\(\);/);
  assert.match(ui, /onShow\(\(name\) => \{\n\s+reader\.stop\(\);/);
  assert.match(ui, /visibilityState === 'hidden'\) \{\n\s+reader\.stop\(\);/);
  assert.match(ui, /'pagehide', \(\) => reader\.stop\(\)/);
});

test('an engine that throws, fails a piece or ends at once never leaves the reader stuck (review of #436)', () => {
  const voices = [{ name: 'Xander', lang: 'nl-NL', localService: true }];
  const long = Array.from({ length: 12 }, (_, i) => `Dit is zin nummer ${i + 1} van de uitleg.`).join(' ');
  // speak() throws: false, nothing speaking, the caller goes on
  const throwing = { ...fakeSynth(voices), speak() { throw new Error('blocked'); } };
  const r1 = createReader({ synth: throwing, Utterance: Utt, lang: () => 'nl' });
  let ended = 0;
  assert.equal(r1.speak('Hallo.', { onEnd: () => (ended += 1) }), false);
  assert.equal(r1.speaking(), false);
  assert.equal(ended, 1);
  // a piece fails before the last: the run ends, its onEnd once
  const synth = fakeSynth(voices);
  const r2 = createReader({ synth, Utterance: Utt, lang: () => 'nl' });
  ended = 0;
  assert.equal(r2.speak(long, { onEnd: () => (ended += 1) }), true);
  assert.ok(synth.said.length > 1);
  synth.said[0].onerror();
  assert.equal(r2.speaking(), false);
  assert.equal(ended, 1);
  synth.said.at(-1).onerror?.(); // the engine's late events for the cancelled run change nothing
  assert.equal(ended, 1);
  // an engine that ends inside speak(): speak() says false, so no button shows Stop
  const sync = { ...fakeSynth(voices), speak(u) { u.onend?.(); } };
  const r3 = createReader({ synth: sync, Utterance: Utt, lang: () => 'nl' });
  assert.equal(r3.speak('Hallo.'), false);
  assert.equal(r3.speaking(), false);
});

test('the speaker is an action button: its name says what a tap does, no aria-pressed', () => {
  const mark = ui.slice(ui.indexOf('function mark('), ui.indexOf('/** Reads `text`'));
  assert.doesNotMatch(mark, /aria-pressed/);
  assert.match(mark, /t\('voorlezen\.stop'\) : t\('voorlezen\.read'\)/);
});
