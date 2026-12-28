import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CLIP_LANGS,
  CLIP_VOICES,
  NUMBERS_UP_TO,
  SYMBOL_WORDS,
  createClipPlayer,
  fromPhrases,
  fromTemplate,
  keyOf,
  planText,
  sentences,
  clipCode,
  nlNumber,
  spokenText,
  templateOf,
  voiceId,
} from '../web/js/voorlezen-clips.js';
import { createReader } from '../web/js/voorlezen.js';
import { codes, plan as makePlan, VOICES, voiceOf, withLexicon } from '../tools/voorlezen/plan.mjs';
import { assets, webFiles } from '../tools/sw-version.mjs';
import { ON_DEMAND, SITE_ONLY, appStrip, isOnDemand, listed as listedIn } from '../tools/site-only.mjs';
import { execFileSync } from 'node:child_process';
import { RELEASE } from '../web/js/release.js';
import { strip } from '../tools/strip-site-only.mjs';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/tafels/strings.js';

// Voorlezen's own voice (voorlezen-clips.js, tools/voorlezen/; Mark, 15 Dec 2026: "Ik hoor de stem niet voor de
// uitleg. mind you: is dit mogelijk in nederlands?"): every sentence spoken in advance, in the app's own files.

const WEB = new URL('../web/', import.meta.url);
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const index = (lang) => JSON.parse(readFileSync(new URL(`voorlezen/${lang}.json`, WEB), 'utf8'));

test('sentences and keys: split at the end of a sentence, looked up without case, marks or pictures', () => {
  assert.deepEqual(sentences('Goed zo! 3 × 4 = 12. Nog één?  Ja… klaar'), ['Goed zo!', '3 × 4 = 12.', 'Nog één?', 'Ja…', 'klaar']);
  assert.equal(keyOf('Goed zo! 3 × 4 = 12.'), 'goed zo 3 × 4 = 12');
  assert.equal(keyOf('“Kijk,” zegt de aard­appel 🥔'), 'kijk zegt de aardappel');
  assert.equal(keyOf('3×4'), '3 × 4');
  assert.equal(keyOf('3 · 4 ist 12.'), '3 × 4 ist 12', "German's times sign is the times sign");
  assert.equal(keyOf('7 jaar · Makkelijk'), '7 jaar makkelijk', 'a separator is no sign');
  assert.deepEqual(sentences('Eén. Twee! Drie'), ['Eén.', 'Twee!', 'Drie']);
  assert.doesNotMatch(read('web/js/voorlezen-clips.js'), /\(\?<[=!]/, 'no lookbehind: Safari before 16.4');
  assert.equal(keyOf('  '), '');
  assert.equal(spokenText('3 × 4 = 12.', 'nl'), 'drie keer vier is twaalf.');
  assert.equal(spokenText('3 × 4 = 12.', 'en'), '3 times 4 is 12.');
  assert.equal(spokenText('3 · 4 = 12.', 'de'), '3 mal 4 ist 12.');
  assert.equal(spokenText('Tik op + en −.', 'en'), 'Tik op plus en minus.');
  assert.equal(spokenText('{age} jaar · {what}', 'nl'), '{age} jaar, {what}');
});

test("Dutch text rules for the voice (docs/plans/voice-2027.md): ranges, numbers, lone letters, a full stop", () => {
  const nl = (s, end = true) => spokenText(s, 'nl', { end });
  assert.equal(nl('Hoe oud ben je? Kies 3-5 jaar of 6-7 jaar.'), 'Hoe oud ben je? Kies drie tot vijf jaar of zes tot zeven jaar.');
  assert.equal(nl('17'), 'zeventien.');
  assert.equal(nl('17', false), 'zeventien', 'a piece between placeholders gets no full stop');
  assert.equal(nl('a tot z'), 'aa tot zet.');
  assert.equal(nl('Dit is de letter g'), 'Dit is de letter gee.');
  assert.equal(nl('Je hebt 2 euro en 35 cent'), 'Je hebt twee euro en vijfendertig cent.');
  assert.equal(nl('Sleep van station 1 langs 2, 3, 4'), 'Sleep van station één langs twee, drie, vier.');
  // left as they are: a time, a decimal, an ordinal, a year, a placeholder, an abbreviation's apostrophe
  assert.equal(nl('Om 13:00, 2,50 euro, de 1e, in 2026.'), 'Om 13:00, 2,50 euro, de 1e, in 2026.');
  assert.equal(nl('{a} keer {b} is {n}.'), '{a} keer {b} is {n}.');
  assert.equal(nl('10 {x} {b}: zet een 0 achter de {b}.'), 'tien {x} {b}: zet een nul achter de {b}.');
  assert.equal(nl('’s Middags'), '’s Middags.');
  assert.equal(nl('Goed zo!'), 'Goed zo!');
  assert.deepEqual([0, 1, 13, 21, 22, 64, 100, 101, 112, 200, 999].map(nlNumber), ['nul', 'één', 'dertien', 'eenentwintig', 'tweeëntwintig', 'vierenzestig', 'honderd', 'honderdeen', 'honderdtwaalf', 'tweehonderd', 'negenhonderdnegenennegentig']);
});

test('the pronunciation list: per language and per voice, whole words, in the plan', async () => {
  const lex = { nl: { oranje: '[[oːrˈɑnʲə]]', tuut: '[[tˈyt]]' }, 'nl_BE-nathalie-medium': { kwart: 'kwarrt' } };
  assert.equal(withLexicon('Kijk naar het Oranje rondje.', 'nl', 'nl_NL-pim-medium', lex), 'Kijk naar het [[oːrˈɑnʲə]] rondje.');
  assert.equal(withLexicon('Tuut tuut!', 'nl', 'nl_NL-pim-medium', lex), '[[tˈyt]] [[tˈyt]]!');
  assert.equal(withLexicon('oranjes en sinaasappels', 'nl', 'x', lex), 'oranjes en sinaasappels', 'whole words only');
  assert.equal(withLexicon('kwart over drie', 'nl', 'nl_NL-pim-medium', lex), 'kwart over drie');
  assert.equal(withLexicon('kwart over drie', 'nl', 'nl_BE-nathalie-medium', lex), 'kwarrt over drie', "the voice's own word");
  assert.equal(withLexicon('orange', 'en', 'en_GB-cori-high', lex), 'orange');
  const p = await makePlan();
  const say = (code, key) => p.langs[code].packs.flatMap((x) => x.items).find((it) => it.key === key)?.say;
  assert.equal(say('nl', 'oranje'), '[[oːrˈɑnʲə]]', "Mark's oranje (23 Dec 2026)");
  assert.equal(say('nl-nathalie', 'oranje'), '[[oːrˈɑnʲə]]');
  assert.equal(say('nl', '17'), 'zeventien');
});

test('the voices to choose: Pim by default, Nathalie as a choice, each with its own index and packs', () => {
  assert.deepEqual(CLIP_VOICES.nl, ['pim', 'nathalie'], 'Mark, 23 Dec 2026: "Pim denk ik voor nu beter", Nathalie "als optie"');
  assert.equal(voiceId('nl', undefined), 'pim');
  assert.equal(voiceId('nl', 'onbekend'), 'pim');
  assert.equal(voiceId('nl', 'nathalie'), 'nathalie');
  assert.equal(voiceId('en', 'nathalie'), null, 'English has one voice');
  assert.equal(clipCode('nl', 'pim'), 'nl');
  assert.equal(clipCode('nl', 'nathalie'), 'nl-nathalie');
  assert.equal(clipCode('en', 'nathalie'), 'en');
  assert.deepEqual(codes(), ['nl', 'en', 'de', 'nl-nathalie']);
  assert.equal(VOICES.nl.name, 'nl_NL-pim-medium');
  assert.equal(voiceOf('nl-nathalie').name, 'nl_BE-nathalie-medium');
  assert.deepEqual(voiceOf('nl-nathalie').phonemes, { 'ɲ': 'nʲ' }, 'Nathalie\'s nj ("oramme")');
});

test('templates: the words between the placeholders, never a line of placeholders only', () => {
  assert.deepEqual(templateOf('Nee, dat is niet het goede antwoord.'), null);
  assert.deepEqual(templateOf('{a} {x} {b} is {n}.'), ['', null, '', null, '', null, 'is', null, '']);
  assert.equal(templateOf('{part}: {colour}.'), null);
  const has = (k) => ['is', '3', '4', '12', '×', 'waar ligt', 'noord holland', 'noord', 'holland'].includes(k);
  assert.deepEqual(fromTemplate(templateOf('{a} {x} {b} is {n}.'), '3 × 4 is 12', has), ['3', '×', '4', 'is', '12']);
  assert.equal(fromTemplate(templateOf('{a} {x} {b} is {n}.'), '3 × 4 is 13', has), null, 'a number without a clip');
  assert.deepEqual(fromTemplate(templateOf('Waar ligt {name}?'), 'waar ligt noord holland', has), ['waar ligt', 'noord holland']);
  assert.deepEqual(fromPhrases('waar ligt noord holland', has), ['waar ligt', 'noord holland'], 'the longest phrase first');
  assert.equal(fromPhrases('waar ligt utrecht', has), null);
});

test("a line put together from pieces: Blikjes spuiten's kind answer (Mark: \"uitkomst vertellen\")", () => {
  const idx = {
    s: Object.fromEntries(['nee dat is niet het goede antwoord', 'is', '×', ...Array.from({ length: 101 }, (_, n) => String(n))].map((k, i) => [k, [0, i * 10, 9]])),
    t: [templateOf('{a} {x} {b} is {n}.')],
  };
  const p = planText('Nee, dat is niet het goede antwoord. 3 × 4 is 12.', idx);
  assert.deepEqual(p, { sentences: [['nee dat is niet het goede antwoord'], ['3', '×', '4', 'is', '12']], missing: 0 });
  assert.equal(planText('Iets heel anders.', idx).missing, 1);
});

test('the index and the packs: every pack there, nothing else, every clip inside its pack', () => {
  for (const lang of codes()) {
    const idx = index(lang);
    assert.equal(idx.v, 1);
    assert.equal(idx.lang, lang.split('-')[0]);
    assert.equal(idx.voice, voiceOf(lang).name, `${lang}: the voice of tools/voorlezen/voices.json`);
    const dir = new URL(`voorlezen/${lang}/`, WEB);
    const files = readdirSync(dir).sort();
    assert.deepEqual(files, idx.packs.map((n) => `${n}.ogg`).sort(), `${lang}: the packs of the index, no more`);
    for (const f of files) {
      const b = readFileSync(new URL(f, dir));
      assert.equal(b.subarray(0, 4).toString(), 'OggS', f);
      assert.ok(b.includes(Buffer.from('OpusHead')), `${f}: Ogg Opus`);
    }
    for (const [k, v] of Object.entries(idx.s)) {
      assert.equal(keyOf(k), k, `${lang} ${k}: a key as the app makes it`);
      assert.ok(Array.isArray(v) && v.length === 3 && v.every(Number.isInteger), k);
      assert.ok(v[0] >= 0 && v[0] < idx.packs.length && v[1] >= 0 && v[2] > 0, k);
    }
    for (let n = 0; n <= NUMBERS_UP_TO; n++) assert.ok(String(n) in idx.s, `${lang}: the number ${n}`);
    for (const s of Object.keys(SYMBOL_WORDS[idx.lang])) assert.ok(s in idx.s, `${lang}: the sign ${s}`);
  }
});

test('small enough: per voice at most 15 MB, a pack at most 150 KB', () => {
  let all = 0;
  for (const lang of codes()) {
    let size = 0;
    const dir = new URL(`voorlezen/${lang}/`, WEB);
    for (const f of readdirSync(dir)) {
      const n = statSync(new URL(f, dir)).size;
      assert.ok(n <= 150 * 1024, `${lang}/${f}: ${n} bytes`);
      size += n;
    }
    assert.ok(size <= 15e6, `${lang}: ${(size / 1e6).toFixed(1)} MB`);
    assert.ok(statSync(new URL(`voorlezen/${lang}.json`, WEB)).size <= 400 * 1024, `${lang}.json`);
    all += size;
  }
  // three languages and Dutch's second voice (Nathalie): about 14 MB a voice (56 MB from 28 Dec 2026, when Verhaalreis's
  // fairy tales and the other games' changed lines were all spoken; each voice still at most 15 MB)
  assert.ok(all <= 56e6, `${(all / 1e6).toFixed(1)} MB in all`);
});

test("the index covers the games' sentences (after changing strings: tools/voorlezen/plan.mjs and render.py)", async () => {
  const p = await makePlan();
  for (const lang of codes()) {
    const idx = index(lang);
    const want = p.langs[lang].packs.flatMap((x) => x.items.map((it) => it.key));
    const missing = want.filter((k) => !(k in idx.s));
    const share = 1 - missing.length / want.length;
    // a few strings changed since the last render read with the device's voice (or are left out); more is a re-render
    assert.ok(share >= 0.95, `${lang}: ${(share * 100).toFixed(1)}% covered; missing for example ${missing.slice(0, 5).join(' | ')}`);
    assert.ok(idx.t.length >= p.langs[lang].t.length * 0.95, `${lang}: templates`);
  }
});

test("lines a child hears: the trial, Tafels' kind answer for every sum, a how-to card, Kaartpuzzel's question", () => {
  const T = allStrings();
  const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
  for (const lang of codes()) {
    const idx = index(lang);
    const L = T[lang.split('-')[0]];
    const full = (text) => {
      const p = planText(text, idx);
      assert.equal(p.missing, 0, `${lang}: ${text}`);
      return p;
    };
    full(L['voorlezen.sample']);
    full([L['tafels.howTitle'], L['tafels.how']].join('. '));
    for (let a = 1; a <= 10; a++) {
      for (let b = 1; b <= 10; b++) full(fill(L['tafels.blik.miss'], { a, b, x: L['tafels.times'], n: a * b }));
    }
    assert.equal(full(fill(L['tafels.good'], { a: 7, b: 8, x: L['tafels.times'], n: 56 })).sentences.length, 2);
  }
});

function fakeWin({ ogg = true, files = {}, state = 'running', resumes = true, packs = true } = {}) {
  const started = [];
  class Src {
    connect() {}
    start(at, off, dur) {
      started.push({ at, off, dur, src: this });
    }
    stop() {
      this.stopped = true;
    }
  }
  class AC {
    constructor() {
      this.state = state;
      this.currentTime = 1;
      this.destination = {};
    }
    createBufferSource() {
      return new Src();
    }
    decodeAudioData(buf) {
      return Promise.resolve({ decoded: buf.name });
    }
    resume() {
      if (!resumes) return new Promise(() => {}); // a browser that holds it back
      this.state = 'running';
      return Promise.resolve();
    }
  }
  const fetched = [];
  return {
    started,
    fetched,
    AudioContext: AC,
    document: { createElement: () => ({ canPlayType: () => (ogg ? 'probably' : '') }) },
    fetch(url) {
      fetched.push(url);
      if (url.endsWith('.ogg') && !packs) return Promise.reject(new TypeError('offline'));
      const body = url.endsWith('.ogg') ? {} : files[url];
      if (body === undefined) return Promise.resolve({ ok: false, status: 404 });
      return Promise.resolve({ ok: true, json: () => Promise.resolve(body), arrayBuffer: () => Promise.resolve({ name: url }) });
    },
  };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
const settle = async () => {
  for (let i = 0; i < 10; i++) await tick();
};
const IDX = {
  v: 1,
  lang: 'nl',
  packs: ['a', 'b'],
  s: { 'tik op het goede antwoord': [0, 100, 1500], 'goed zo': [1, 0, 600], is: [1, 700, 200], '×': [1, 1000, 300], 3: [0, 2000, 400], 4: [0, 2500, 400], 12: [0, 3000, 500] },
  t: [templateOf('{a} {x} {b} is {n}.')],
};

test('the player: the index and the packs from the own files only when asked, played in order, stopped at once', async () => {
  const win = fakeWin({ files: { 'voorlezen/nl.json': IDX } });
  const c = createClipPlayer({ win });
  assert.equal(c.usable('nl'), true);
  assert.equal(c.usable('fr'), false);
  assert.deepEqual(win.fetched, [], 'nothing fetched before it is needed');
  await c.load('nl');
  assert.deepEqual(win.fetched, ['voorlezen/nl.json']);
  const p = c.plan('nl', 'Goed zo! 3 × 4 is 12.');
  assert.equal(p.missing, 0);
  let ended = 0;
  const stop = c.play(p, () => (ended += 1));
  await settle();
  assert.deepEqual(win.fetched.slice(1).sort(), ['voorlezen/nl/a.ogg', 'voorlezen/nl/b.ogg']);
  assert.deepEqual(
    win.started.map((s) => [s.off, s.dur]),
    [[0, 0.6], [2, 0.4], [1, 0.3], [2.5, 0.4], [0.7, 0.2], [3, 0.5]],
  );
  const ats = win.started.map((s) => s.at);
  assert.ok(ats.every((t, i) => !i || t > ats[i - 1]), 'one after the other');
  assert.ok(ats[1] - (ats[0] + 0.6) > 0.25, 'a pause between two sentences');
  win.started.at(-1).src.onended();
  assert.equal(ended, 1);
  stop();
  assert.equal(ended, 1, 'once');
  // stopped while playing: every source stops, onEnd once
  const stop2 = c.play(c.plan('nl', 'Tik op het goede antwoord.'), () => (ended += 1));
  await settle();
  stop2();
  assert.equal(ended, 2);
  assert.ok(win.started.at(-1).src.stopped);
});

test("the player reads in the voice a grown-up chose: Nathalie's index and packs, Pim's again after switching back", async () => {
  const win = fakeWin({ files: { 'voorlezen/nl.json': IDX, 'voorlezen/nl-nathalie.json': IDX } });
  let chosen = 'nathalie';
  const c = createClipPlayer({ win, voice: (lang) => (lang === 'nl' ? chosen : undefined) });
  await c.load('nl');
  assert.deepEqual(win.fetched, ['voorlezen/nl-nathalie.json']);
  const p = c.plan('nl', 'Goed zo!');
  assert.equal(p.code, 'nl-nathalie');
  c.play(p, () => {});
  await settle();
  assert.deepEqual(win.fetched.slice(1), ['voorlezen/nl-nathalie/b.ogg']);
  chosen = 'pim';
  assert.equal(c.ready('nl'), false, "Pim's index is not there yet");
  await c.load('nl');
  assert.equal(c.plan('nl', 'Goed zo!').code, 'nl');
  chosen = 'iets anders';
  assert.equal(c.plan('nl', 'Goed zo!').code, 'nl', 'an unknown voice is the default');
  // a chosen voice whose packs are not there (an app without them): the default voice reads, never no voice at all
  const win2 = fakeWin({ files: { 'voorlezen/nl.json': IDX } });
  const c2 = createClipPlayer({ win: win2, voice: () => 'nathalie' });
  assert.equal((await c2.load('nl')).lang, 'nl', "the default voice's index at once");
  assert.equal(c2.usable('nl'), true);
  assert.equal(c2.ready('nl'), true);
  assert.equal(c2.plan('nl', 'Goed zo!').code, 'nl');
  assert.deepEqual(win2.fetched, ['voorlezen/nl-nathalie.json', 'voorlezen/nl.json']);
});

test('no Ogg Opus (an older Safari) or no index: not usable, the device reads', async () => {
  assert.equal(createClipPlayer({ win: fakeWin({ ogg: false }) }).usable('nl'), false);
  assert.equal(createClipPlayer({ win: {} }).usable('nl'), false);
  const c = createClipPlayer({ win: fakeWin() });
  assert.equal(await c.load('nl'), null);
  assert.equal(c.usable('nl'), false, 'a missing index is not asked for again');
});

class Utt {
  constructor(text) {
    this.text = text;
  }
}
const synthWith = (voices) => ({ said: [], getVoices: () => voices, speak(u) { this.said.push(u); }, cancel() {} });

test('the reader: the own voice where it covers the text, the device where it does not, never both at once', async () => {
  const win = fakeWin({ files: { 'voorlezen/nl.json': IDX } });
  const clips = createClipPlayer({ win });
  // no device voice: the own voice is enough for the button
  const none = synthWith([]);
  const r = createReader({ synth: none, Utterance: Utt, lang: () => 'nl', clips });
  assert.equal(r.available(), true);
  assert.equal(r.ownVoice(), true);
  // the first press, before the index is there: it reads when it is
  let ended = 0;
  assert.equal(r.speak('Goed zo!', { onEnd: () => (ended += 1) }), true);
  assert.equal(r.speaking(), true);
  await settle();
  assert.equal(win.started.length, 1);
  win.started[0].src.onended();
  assert.equal(ended, 1);
  assert.equal(r.speaking(), false);
  // not covered, no device voice: what it has
  assert.equal(r.speak('Goed zo! Iets anders.'), true);
  await settle();
  assert.equal(win.started.length, 2);
  r.stop();
  // not covered, with a device voice: the device reads all of it, the own voice nothing
  const dev = synthWith([{ name: 'Xander', lang: 'nl-NL', localService: true }]);
  const r2 = createReader({ synth: dev, Utterance: Utt, lang: () => 'nl', clips });
  assert.equal(r2.speak('Goed zo! Iets anders.'), true);
  assert.equal(dev.said.length, 1);
  await settle();
  assert.equal(win.started.length, 2);
  // covered: the own voice, the device's is silent
  assert.equal(r2.speak('Goed zo!'), true);
  assert.equal(dev.said.length, 1);
  await settle();
  assert.equal(win.started.length, 3);
  r2.stop();
  // English has no index here: the device voice or nothing
  const r3 = createReader({ synth: none, Utterance: Utt, lang: () => 'en', clips: createClipPlayer({ win: fakeWin({ ogg: false }) }) });
  assert.equal(r3.available(), false);
  assert.equal(r3.speak('Hello.'), false);
});

test('nothing leaves the device: the player fetches only its own files, by relative path', () => {
  const src = read('web/js/voorlezen-clips.js');
  assert.doesNotMatch(src, /https?:|\/\/[a-z]|localStorage|sessionStorage|indexedDB|XMLHttpRequest|sendBeacon|WebSocket|import\(/);
  const fetches = [...src.matchAll(/\.fetch\(([^)]*)\)/g)].map((m) => m[1].trim());
  assert.deepEqual(fetches, ['`${base}${code}.json`', 'url']);
  assert.match(src, /const url = `\$\{base\}\$\{code\}\/\$\{name\}\.ogg`;/);
  assert.match(src, /export const CLIP_BASE = 'voorlezen\/';/);
});

test('never precached; in the apps only once the flag is true', () => {
  const listed = assets();
  assert.ok(!listed.some((a) => a.startsWith('voorlezen/')), 'not in the worker ASSETS');
  assert.ok(!webFiles().some(isOnDemand));
  assert.ok(isOnDemand('voorlezen/nl.json') && isOnDemand('voorlezen/nl/x.ogg') && !isOnDemand('js/voorlezen.js'));
  // one list per release flag, each a real flag; a folder entry ends in /, a file entry matches that file only
  for (const [flag, paths] of Object.entries(ON_DEMAND)) {
    assert.ok(flag in RELEASE, `${flag} is a release flag`);
    assert.ok(paths.length && paths.every((p) => typeof p === 'string' && p && !p.startsWith('/')), flag);
  }
  assert.ok(listedIn('a/b.js', ['a/']) && listedIn('x.txt', ['x.txt']) && !listedIn('x.txt.bak', ['x.txt']));
  assert.deepEqual(appStrip({ voorlezen: true }), [...SITE_ONLY]);
  assert.deepEqual(appStrip({ voorlezen: 'test' }), [...SITE_ONLY, 'voorlezen/']);
  assert.deepEqual(appStrip({}), [...SITE_ONLY, 'voorlezen/'], 'a flag that is not there is not true');
  // the partner APK check asks this file itself (tools/check-partner-apk.py), with a copy's own release.js
  const cli = (web) => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL('../tools/site-only.mjs', import.meta.url)), '--app-strip', web], { encoding: 'utf8' }));
  assert.deepEqual(cli(fileURLToPath(new URL('../web/', import.meta.url))), { siteOnly: [...SITE_ONLY], appStrip: appStrip(RELEASE) });
  // a copy of web/ anywhere (no package.json above it), with its own flags
  const copy = mkdtempSync(join(tmpdir(), 'appstrip-'));
  try {
    mkdirSync(join(copy, 'js'));
    const rel = read('web/js/release.js');
    writeFileSync(join(copy, 'js', 'release.js'), rel.replace(/^(\s*)voorlezen: [^,]+,/m, '$1voorlezen: true,'));
    assert.deepEqual(cli(copy).appStrip, [...SITE_ONLY], 'voorlezen true: the voice goes into the app');
    writeFileSync(join(copy, 'js', 'release.js'), rel.replace(/^(\s*)voorlezen: [^,]+,/m, '$1voorlezen: false,'));
    assert.deepEqual(cli(copy).appStrip, [...SITE_ONLY, 'voorlezen/']);
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
  assert.match(read('tools/check-partner-apk.py'), /"--app-strip"/);
  assert.doesNotMatch(read('tools/check-partner-apk.py'), /SITE_ONLY = re\.|ON_DEMAND = re\./, 'no copy of the lists');
  const dir = mkdtempSync(join(tmpdir(), 'strip-'));
  try {
    const make = () => {
      mkdirSync(join(dir, 'voorlezen', 'nl'), { recursive: true });
      writeFileSync(join(dir, 'voorlezen', 'nl.json'), '{}');
      writeFileSync(join(dir, 'index.html'), '');
    };
    make();
    strip(dir, { voorlezen: 'test' });
    assert.ok(!existsSync(join(dir, 'voorlezen')), "'test': the apps never read with it");
    make();
    strip(dir, { voorlezen: true });
    assert.ok(existsSync(join(dir, 'voorlezen', 'nl.json')), 'true: in the apps');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the voices: CC0, public domain or CC BY (credited), pinned by revision and checksum, named in CREDITS', () => {
  const credits = read('CREDITS.md');
  assert.match(VOICES.revision, /^[0-9a-f]{40}$/);
  for (const lang of codes()) {
    const v = voiceOf(lang);
    assert.match(v.onnx, /^[0-9a-f]{64}$/);
    assert.match(v.json, /^[0-9a-f]{64}$/);
    assert.ok(credits.includes(v.name), `${v.name} in CREDITS.md`);
  }
});

test('when the own voice cannot play (a pack offline, a context that never runs), the device reads, and nothing sticks on Stop', async () => {
  const dev = synthWith([{ name: 'Xander', lang: 'nl-NL', localService: true }]);
  for (const opts of [{ packs: false }, { state: 'suspended', resumes: false }]) {
    const win = fakeWin({ files: { 'voorlezen/nl.json': IDX }, ...opts });
    const clips = createClipPlayer({ win });
    await clips.load('nl');
    const before = dev.said.length;
    const r = createReader({ synth: dev, Utterance: Utt, lang: () => 'nl', clips });
    let ended = 0;
    assert.equal(r.speak('Goed zo!', { onEnd: () => (ended += 1) }), true);
    await new Promise((res) => setTimeout(res, 700));
    assert.equal(win.started.length, 0, JSON.stringify(opts));
    assert.equal(dev.said.length, before + 1, `${JSON.stringify(opts)}: the device read it`);
    assert.equal(r.speaking(), true);
    dev.said.at(-1).onend();
    assert.equal(ended, 1);
    assert.equal(r.speaking(), false);
    // without a device voice: the run ends, the button goes back
    const r2 = createReader({ synth: synthWith([]), Utterance: Utt, lang: () => 'nl', clips });
    let ended2 = 0;
    assert.equal(r2.speak('Goed zo!', { onEnd: () => (ended2 += 1) }), true);
    await new Promise((res) => setTimeout(res, 700));
    assert.equal(ended2, 1);
    assert.equal(r2.speaking(), false);
  }
});

test('stopped while the index or a pack is on its way: nothing plays later, onEnd once', async () => {
  const win = fakeWin({ files: { 'voorlezen/nl.json': IDX } });
  const clips = createClipPlayer({ win });
  const r = createReader({ synth: synthWith([]), Utterance: Utt, lang: () => 'nl', clips });
  let ended = 0;
  r.speak('Goed zo!', { onEnd: () => (ended += 1) });
  r.stop();
  await settle();
  assert.equal(ended, 1);
  assert.equal(win.started.length, 0, 'the index came after the stop');
  r.speak('Goed zo!', { onEnd: () => (ended += 1) });
  r.stop();
  await settle();
  assert.equal(ended, 2);
  assert.equal(win.started.length, 0, 'the pack came after the stop');
});

test('a device voice and no index yet: the device reads this once, the index is fetched for the next press', async () => {
  const win = fakeWin({ files: { 'voorlezen/nl.json': IDX } });
  const clips = createClipPlayer({ win });
  const dev = synthWith([{ name: 'Xander', lang: 'nl-NL', localService: true }]);
  const r = createReader({ synth: dev, Utterance: Utt, lang: () => 'nl', clips });
  assert.equal(r.speak('Goed zo!'), true);
  assert.equal(dev.said.length, 1);
  assert.deepEqual(win.fetched, ['voorlezen/nl.json']);
  await settle();
  r.stop();
  assert.equal(r.speak('Goed zo!'), true);
  await settle();
  assert.equal(dev.said.length, 1);
  assert.equal(win.started.length, 1, 'the own voice now');
  r.stop();
});

test("the plan's games come from their own strings.js, whatever was imported first", async () => {
  const p = await makePlan();
  const owners = new Set(p.langs.nl.packs.map((x) => x.owner));
  for (const g of ['tafels', 'treintje', 'verhalen', 'getallen', 'app']) assert.ok(owners.has(g), g);
  const keys = new Set(p.langs.nl.packs.flatMap((x) => x.items.map((it) => it.key)));
  assert.ok(keys.has('dat glas is al vol'), 'a line about a full glass is read (only fullVersion is left out)');
  assert.ok(!keys.has('volledige versie'), 'the full version is never read');
});
