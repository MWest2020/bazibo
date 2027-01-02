// Xylofoon: the pentatonic bars (nothing can sound wrong), the layout for small fingers, Echo's tunes and rules, the free
// part, the sound (capped, one voice per bar), calm words in every language, privacy and the save. Completability (every
// Echo round ends, also for a child who taps at random) is in tests/xylofoon.solvable.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as X from '../web/games/xylofoon/bars.js';
import { meta } from '../web/games/xylofoon/meta.js';
import { tileSvg, cardSvg, howSvg } from '../web/games/xylofoon/art.js';
import * as sound from '../web/games/xylofoon/sound.js';
import * as sfx from '../web/js/audio.js';
import * as store from '../web/js/storage.js';
import { sanitizePayload } from '../web/js/transfer.js';
import { allStrings, LANGS } from '../web/js/i18n.js';
import { GAMES } from '../web/js/games.js';
import { GAME_AGES } from '../web/js/ages.js';
import { RELEASE } from '../web/js/release.js';
import { PLAY_LINES } from '../web/js/voorlezen.js';
import { existsSync } from 'node:fs';

// every game's strings, so the name check sees every other game's title
for (const d of readdirSync(new URL('../web/games/', import.meta.url))) {
  const f = new URL(`../web/games/${d}/strings.js`, import.meta.url);
  if (existsSync(f)) await import(f.href);
}

const DIR = new URL('../web/games/xylofoon/', import.meta.url);
const src = (f) => readFileSync(new URL(f, DIR), 'utf8');

test('the bars: eight, low to high, one pentatonic scale for both instruments, longest the lowest, each its own colour', () => {
  for (const id of X.INSTRUMENT_IDS) {
    const bars = X.barsOf(id);
    assert.equal(bars.length, 8);
    for (let i = 1; i < bars.length; i++) {
      assert.ok(bars[i].hz > bars[i - 1].hz, `${id}: bar ${i} is higher`);
      assert.ok(bars[i].len < bars[i - 1].len, `${id}: bar ${i} is shorter`);
    }
    assert.equal(bars[0].len, 1);
    assert.ok(Math.abs(bars[7].len - X.SHORTEST) < 1e-9);
    // C D E G A only: no F, no B, so no half step and no tritone between any two bars
    for (const b of bars) assert.ok([0, 2, 4, 7, 9].includes(b.midi % 12), `${id}: ${b.note} is not in the scale`);
    for (const a of bars) for (const b of bars) assert.ok(![1, 6, 11].includes(Math.abs(a.midi - b.midi) % 12), `${id}: ${a.note} and ${b.note} clash`);
    assert.equal(new Set(bars.map((b) => b.colour)).size, 8, 'two bars share a colour');
    assert.deepEqual(bars.map((b) => b.note), [...X.NOTE_NAMES]);
  }
  const wood = X.barsOf('hout');
  const metal = X.barsOf('metaal');
  assert.ok(Math.abs(wood[0].hz - 261.63) < 0.01 && Math.abs(wood[7].hz - 659.26) < 0.01, 'wood: C4 to E5');
  metal.forEach((b, i) => assert.equal(b.midi, wood[i].midi + 12, 'metal: an octave higher'));
  assert.deepEqual(X.barsOf('nonsense').map((b) => b.midi), wood.map((b) => b.midi), 'an unknown instrument is the wooden one');
});

test('the layout: side by side when wide, one above the other when upright, every lane 48 px or more at every tested size', () => {
  // the stage's inner box (the screen minus the header, Echo's bar and the padding) at the smoke test's sizes, free play
  // and Echo; xylofoon_layouts measures the real ones in the browser
  const boxes = [
    [370, 718, 'tall'], [370, 620, 'tall'], // 390x844
    [300, 450, 'tall'], [300, 392, 'tall'], // 320x568
    [548, 212, 'wide'], [548, 150, 'wide'], // 568x320
    [824, 284, 'wide'], [824, 220, 'wide'], // 844x390
    [1004, 650, 'wide'], [1260, 680, 'wide'], // 1024x768, 1280x800
  ];
  for (const [w, h, orient] of boxes) {
    const l = X.barLayout(w, h);
    assert.equal(l.orient, orient, `${w}x${h}`);
    assert.ok(l.fits && l.lane >= X.MIN_LANE, `${w}x${h}: lanes of ${l.lane} px`);
    assert.ok(l.lane * 8 <= (orient === 'wide' ? w : h) + 0.5, `${w}x${h}: the bars do not fit across`);
    assert.ok(l.long <= (orient === 'wide' ? h : w) + 0.5 && l.long <= X.MAX_BAR, `${w}x${h}: the bars are too long`);
    assert.ok(l.lane <= X.MAX_LANE);
  }
  // a classroom display (js/groot.js uiScale 2): the caps grow with everything else
  const big = X.barLayout(3800, 1800, 8, 2);
  assert.equal(big.lane, X.MAX_LANE * 2);
  assert.equal(big.long, X.MAX_BAR * 2);
  assert.equal(X.barLayout(3800, 1800).lane, X.MAX_LANE, 'scale 1 by default');
  assert.equal(X.barLayout(3800, 1800, 8, 0).lane, X.MAX_LANE, 'a scale of nothing is 1');
  assert.ok(X.MIN_LANE_TIGHT >= 44 && X.MIN_LANE_TIGHT < X.MIN_LANE);
  assert.equal(X.barLayout(0, 0).fits, false, 'no box: nothing fits, nothing throws');
  assert.equal(X.barLayout(-5, NaN).orient, 'wide');
});

test('a tune: 2 to 6 bars, steps of one or two, never the same bar twice in a row, always on the frame', () => {
  for (let seed = 1; seed <= 400; seed++) {
    const r = X.rng(seed);
    for (let len = X.MIN_LEN; len <= X.MAX_LEN; len++) {
      const tune = X.makeTune(len, r);
      assert.equal(tune.length, len);
      assert.ok(tune[0] >= 1 && tune[0] <= 4, 'it starts in the lower middle');
      for (let i = 0; i < tune.length; i++) {
        assert.ok(Number.isInteger(tune[i]) && tune[i] >= 0 && tune[i] < 8);
        if (i) {
          assert.notEqual(tune[i], tune[i - 1]);
          assert.ok(Math.abs(tune[i] - tune[i - 1]) <= 2, `a leap in ${tune}`);
        }
      }
    }
  }
  assert.deepEqual(X.makeTune(4, X.rng(9)), X.makeTune(4, X.rng(9)), 'a seed gives the same tune');
});

test('Echo: nothing counts before the tune is heard; another bar only sounds and never sets back; the glow after two', () => {
  const e = X.createEcho(X.rng(3));
  const tune = e.tune;
  assert.equal(e.length, X.START_LEN);
  assert.equal(e.press(tune[0]), 'idle', 'before the tune has played');
  assert.deepEqual(e.listen(), tune);
  assert.equal(e.press(tune[0]), 'idle', 'while it plays');
  e.heardAll();
  assert.equal(e.press(tune[0]), 'ok');
  assert.equal(e.pos, 1);
  assert.equal(e.press(tune[0]), 'again', 'the bar just played, tapped again');
  const other = [0, 1, 2, 3, 4, 5, 6, 7].find((b) => b !== tune[1] && b !== tune[0]);
  assert.equal(e.press(other), 'other');
  assert.equal(e.pos, 1, 'another bar never sets the tune back');
  assert.deepEqual(e.glow(), [], 'one other bar: no glow yet');
  assert.equal(e.press(other), 'other');
  assert.equal(e.help, true);
  assert.deepEqual(e.glow(), [tune[1]], 'two other bars: the right one glows');
  assert.equal(e.press(tune[1]), 'tune');
  assert.equal(e.length, X.START_LEN, 'a tune that needed the glow: the next is not longer (and never under 2)');
  assert.equal(e.heard, false, 'the next tune waits to be played');
  assert.deepEqual(e.glow(), []);
  // Luister again in the middle of a try: the try starts at the first note, nothing is counted against the child
  e.listen();
  e.heardAll();
  const t2 = e.tune;
  e.press(t2[0]);
  assert.equal(e.pos, 1);
  e.listen();
  assert.equal(e.pos, 0);
  assert.equal(e.help, false);
});

test('Echo: a tune played back alone makes the next one a bar longer, help a bar shorter, within 2 and 6; five tunes a round', () => {
  assert.equal(X.nextLength(2, false), 3);
  assert.equal(X.nextLength(6, false), 6);
  assert.equal(X.nextLength(4, true), 3);
  assert.equal(X.nextLength(2, true), 2);
  const e = X.createEcho(X.rng(11));
  const results = [];
  while (!e.done) {
    e.listen();
    e.heardAll();
    for (const b of e.tune) results.push(e.press(b));
  }
  assert.deepEqual(e.lengths, [2, 3, 4, 5, 6]);
  assert.equal(results.at(-1), 'done');
  assert.equal(results.filter((r) => r === 'tune').length, X.ROUND_TUNES - 1);
  assert.equal(e.press(0), 'idle', 'after the round nothing counts');
  assert.deepEqual(e.listen(), []);
  assert.ok(X.ROUND_TUNES === 5 && X.HELP_AFTER === 2 && X.TUNE_GAP >= 600);
});

test('Echo takes no clock and keeps no score: no time, no stars, nothing saved', () => {
  const rules = src('bars.js');
  assert.doesNotMatch(rules, /Date|performance|setTimeout|setInterval|requestAnimationFrame|document|window\./, 'bars.js is pure and takes no clock');
  const game = src('xylofoon.js');
  assert.doesNotMatch(game, /recordStars|recordRandomSolved|starsFor|saveArt|saveDrawing/, 'Echo keeps no score');
  assert.match(game, /saveGameOption\(meta\.id, 'instrument', id\)/, 'only the instrument is saved');
  assert.equal([...game.matchAll(/saveGameOption\(/g)].length, 1);
});

test('the free part: the wooden xylophone (free play and Echo); the Klokkenspel with the full version', () => {
  assert.equal(meta.id, 'xylofoon');
  assert.equal(meta.group, 'creative');
  assert.equal(meta.isLocked({ instrument: 'hout' }, false), false);
  assert.equal(meta.isLocked({ instrument: 'metaal' }, false), true);
  assert.equal(meta.isLocked({ instrument: 'metaal' }, true), false);
  assert.equal(meta.isLocked({ instrument: 'zilver' }, false), true, 'an unknown instrument is never free by accident');
  assert.equal(meta.isLocked(undefined, false), true);
  assert.ok(Object.isFrozen(meta));
  const g = GAMES.find((x) => x.id === 'xylofoon');
  assert.ok(g, 'in GAMES');
  assert.equal(GAMES.indexOf(g), GAMES.findIndex((x) => x.id === 'piano') + 1, 'right after Piano');
  assert.deepEqual(GAME_AGES.xylofoon, [3, 10]);
  assert.equal(RELEASE.xylofoon, true, "live since Mark's mail of 30 Dec 2026, 15:23 UTC: \"Xylofoon live\"");
  assert.deepEqual(PLAY_LINES.xylofoon, ['#xy-status'], 'Voorlezen reads Echo\'s line');
});

// A stand-in for the Web Audio API that counts what a strike makes and keeps every gain's peak. `currentTime` is moved
// by the test.
function fakeAudio() {
  const made = { osc: 0, noise: 0, started: 0, sources: [], compressors: [], gains: [], suspended: 0 };
  const param = () => {
    const p = { value: 0, peak: 0, setValueAtTime() {}, exponentialRampToValueAtTime(v) { p.peak = Math.max(p.peak, v); }, setTargetAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} };
    return p;
  };
  const node = (extra = {}) => ({ connect: (n) => n, ...extra });
  const source = (extra) => {
    const s = node({ ...extra, stopAt: Infinity, stop(t) { s.stopAt = t; } });
    made.sources.push(s);
    return s;
  };
  class Ctx {
    constructor() {
      made.ctx = this;
      this.currentTime = 0;
      this.sampleRate = 8000;
      this.state = 'running';
      this.destination = node();
    }
    resume() { this.state = 'running'; return Promise.resolve(); }
    suspend() { made.suspended++; this.state = 'suspended'; return Promise.resolve(); }
    createGain() { const g = node({ gain: param() }); made.gains.push(g); return g; }
    createWaveShaper() { return node({}); }
    createDynamicsCompressor() {
      const c = node({ threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() });
      made.compressors.push(c);
      return c;
    }
    createBiquadFilter() { return node({ frequency: param(), Q: param(), type: '' }); }
    createOscillator() { made.osc++; return source({ frequency: param(), type: '', start: () => made.started++ }); }
    createBuffer(ch, len, rate) { const d = new Float32Array(len); return { duration: len / rate, getChannelData: () => d }; }
    createBufferSource() { made.noise++; return source({ buffer: null, start: () => made.started++ }); }
  }
  return { Ctx, made };
}

async function withFakeAudio(fn) {
  const fake = fakeAudio();
  globalThis.AudioContext = fake.Ctx;
  try {
    sound.resetForTest();
    sfx.setMuted(false);
    return await fn(fake.made);
  } finally {
    sfx.setMuted(false);
    sound.resetForTest();
    delete globalThis.AudioContext;
  }
}

test('the sound: both instruments sound on every bar and end within LONGEST; nothing before a touch or with the sound off', async () => {
  await withFakeAudio((made) => {
    const wood = X.barsOf('hout');
    assert.equal(sound.strike('hout', 0, wood[0].hz), false, 'nothing before the first touch');
    sound.unlock();
    for (const id of X.INSTRUMENT_IDS) {
      for (const b of X.barsOf(id)) {
        const before = made.osc + made.noise;
        assert.equal(sound.strike(id, b.i, b.hz), true, `${id} ${b.note}`);
        assert.ok(made.osc + made.noise > before, `${id} ${b.note} made no sound`);
      }
    }
    for (const s of made.sources) assert.ok(s.stopAt > 0 && s.stopAt <= sound.LONGEST, `a sound runs until ${s.stopAt}s`);
    assert.equal(made.sources.length, made.started, 'every source starts');
    assert.equal(sound.strike('piano', 0, 440), false, 'an unknown instrument');
    assert.equal(sound.strike('hout', 8, 440), false, 'a bar that is not there');
    assert.equal(sound.strike('hout', -1, 440), false);
    assert.equal(sound.strike('hout', 1.5, 440), false);
    assert.equal(sound.strike('hout', 0, 0), false, 'no frequency');
    sfx.setMuted(true);
    const before = made.osc + made.noise;
    for (const b of wood) assert.equal(sound.strike('hout', b.i, b.hz), false);
    assert.equal(made.osc + made.noise, before, 'a sound with the sound off');
  });
});

test('the sound is capped: a low master volume, a limiter with headroom, one voice per bar, softer slides, no loud partials', async () => {
  await withFakeAudio(async (made) => {
    sound.unlock();
    assert.equal(made.compressors.length, 1);
    assert.ok(sound.LIMIT.threshold <= -12 && sound.LIMIT.ratio >= 10 && sound.LIMIT.attack <= 0.005);
    assert.equal(made.compressors[0].threshold.value, sound.LIMIT.threshold);
    const master = made.gains[0];
    assert.ok(master.gain.value > 0 && master.gain.value <= 0.6, `the master volume is ${master.gain.value}`);
    assert.ok(sound.SLIDE_VOL < 1 && sound.SLIDE_VOL > 0.3);
    // one strike: the peaks of its partials together stay under full scale (before the master and the limiter)
    for (const id of X.INSTRUMENT_IDS) {
      const from = made.gains.length;
      sound.strike(id, 3, X.barsOf(id)[3].hz);
      const sum = made.gains.slice(from).reduce((s, g) => s + g.gain.peak, 0);
      assert.ok(sum > 0.2 && sum <= 1, `${id}: a strike's partials add up to ${sum}`);
    }
    // a child drumming every bar with every finger, 30 ms apart, for a second: never more than one voice per bar
    for (let k = 0; k < 40; k++) {
      made.ctx.currentTime = 1 + k * 0.03;
      for (const id of X.INSTRUMENT_IDS) for (const b of X.barsOf(id)) sound.strike(id, b.i, b.hz);
    }
    assert.ok(sound.ringing() <= sound.MAX_VOICES, `${sound.ringing()} voices ring`);
    const now = made.ctx.currentTime + 0.05;
    const live = made.sources.filter((s) => s.stopAt > now).length;
    assert.ok(live <= sound.MAX_VOICES * 5, `${live} sources still ring after the drumming`);
    // leaving the game: hush() fades the master out and the context sleeps; a strike after it sounds again
    sound.hush();
    await new Promise((r) => setTimeout(r, 120));
    assert.equal(made.suspended, 1, 'hushed: the context sleeps');
    sound.unlock();
    assert.equal(sound.strike('hout', 0, 261.63), true, 'back in the game, a bar sounds');
    // the sound setting: a ringing bar fades out; the background lets the context sleep
    sfx.setMuted(true);
    sound.followMute();
    sound.suspend();
    assert.equal(made.suspended, 2);
  });
});

test('calm words in every language: no "wrong", the same placeholders, nothing glued to one; the name in each language', () => {
  const T = allStrings();
  const keys = Object.keys(T.nl).filter((k) => k.startsWith('xylofoon.') || k === 'games.xylofoon');
  assert.ok(keys.length >= 38, `${keys.length} keys`);
  for (const lang of LANGS) {
    for (const k of keys) {
      const v = T[lang][k];
      assert.ok(v, `${lang} ${k}`);
      assert.doesNotMatch(v, /\b(fout|wrong|falsch|faux|erreur|incorrect[oa]?|špatně|fel|yanlış|mis|niet goed|oeps)\b/i, `${lang} ${k}`);
      assert.deepEqual([...v.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort(), [...T.nl[k].matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort(), `${lang} ${k}: the same placeholders`);
      assert.doesNotMatch(v, /\{\w+\}[\p{L}'’]/u, `${lang} ${k}: an ending on a placeholder`);
    }
  }
  const NAME = { nl: 'Xylofoon', en: 'Xylophone', de: 'Xylofon', fr: 'Xylophone', es: 'Xilófono', cs: 'Xylofon', sv: 'Xylofon', tr: 'Ksilofon', uk: 'Ксилофон' };
  for (const lang of LANGS) {
    assert.equal(T[lang]['games.xylofoon'], NAME[lang], lang);
    assert.equal(T[lang]['xylofoon.menu'], NAME[lang], lang);
    // never the name of another game in the same language
    const others = GAMES.filter((g) => g.id !== 'xylofoon').map((g) => T[lang][g.titleKey]).filter(Boolean);
    assert.ok(!others.includes(NAME[lang]), `${lang}: ${NAME[lang]} is another game's name`);
    assert.ok(!others.includes(T[lang]['xylofoon.ins.metaal']), `${lang}: the metal one's name is another game's`);
  }
  // German "du", French "tu", Spanish "tú": never the polite form
  for (const k of keys) {
    assert.doesNotMatch(T.de[k], /\b(Sie|Ihr|Ihnen)\b/, `de ${k}`);
    assert.doesNotMatch(T.fr[k], /\b(vous|votre)\b/i, `fr ${k}`);
    assert.doesNotMatch(T.es[k], /\b(usted|ustedes)\b/i, `es ${k}`);
  }
});

test('nothing leaves the device and nothing speaks: no network, no storage but the save, no recordings, no third party', () => {
  for (const f of readdirSync(DIR)) {
    const s = src(f);
    assert.doesNotMatch(s, /fetch\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource|localStorage|sessionStorage|indexedDB|speechSynthesis|getUserMedia|MediaRecorder|https?:\/\/|new Audio\(|\.mp3|\.ogg|\.wav|import\(/, f);
    assert.doesNotMatch(s, /\bstyle="/, `${f}: an inline style attribute (the CSP blocks it)`);
  }
  assert.doesNotMatch(src('xylofoon.js'), /setInterval/, 'nothing ticks');
});

test('the pictures: valid little SVGs without ids, links or broken numbers', () => {
  for (const svg of [tileSvg(), howSvg(), ...['free', 'echo', 'hout', 'metaal'].map(cardSvg)]) {
    assert.match(svg, /^<svg [^>]*aria-hidden="true"/);
    assert.doesNotMatch(svg, /\bid=|url\(|href|NaN|undefined|Infinity/);
  }
  assert.notEqual(cardSvg('hout'), cardSvg('metaal'), 'the two instruments look different');
});

test('the save: only the instrument, kept through a transfer', async () => {
  const m = new Map();
  const prefs = { get: async ({ key }) => ({ value: m.has(key) ? m.get(key) : null }), set: async ({ key, value }) => void m.set(key, value) };
  await store.init({ backend: store.preferencesBackend(prefs), legacyStorage: { getItem: () => null, setItem() {}, removeItem() {} } });
  assert.equal(store.loadGameOption(meta.id, 'instrument', 'hout'), 'hout', 'a new player gets the wooden one');
  store.saveGameOption(meta.id, 'instrument', 'metaal');
  await store.flushed();
  assert.equal(store.loadGameOption(meta.id, 'instrument', 'hout'), 'metaal');
  const doc = JSON.parse(m.get(store.SAVE_KEY));
  assert.deepEqual(doc.games.xylofoon, { instrument: 'metaal' });
  assert.deepEqual(sanitizePayload({ v: 1, games: { xylofoon: { instrument: 'metaal' } }, settings: {} }).games.xylofoon, { instrument: 'metaal' });
});
