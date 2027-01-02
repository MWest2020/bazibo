// Boerderijgeluiden (flag 'geluiden'; Mark's mail of 26 Dec 2026: "Verder boerderij spelletjes."): the rounds, a
// choice, the stars, the calls (real CC0 recordings shipped with the app and precached; no speech, no microphone, nothing
// from another address), the sound setting, the shell, the art, the strings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { ANIMALS, TIER_IDS, SET, ROUND_IDS, ROUND_LEN, MAX_TRIES, fixedRound, makeSet, nextRoundId, roundNumber, startQuestion, tryChoice, starsFor } from '../web/games/geluiden/rules.js';
import { SOUND_ANIMALS, LENGTHS, FILES, SOUND_BASE } from '../web/games/geluiden/sounds.js';
import { assets } from '../tools/sw-version.mjs';
import { meta } from '../web/games/geluiden/meta.js';
import { allArt } from '../web/games/geluiden/art.js';
import { shadowSvg, SHADOW_EXTRA } from '../web/games/geluiden/shadow-art.js';
import { RELEASE } from '../web/js/release.js';
import { GAMES } from '../web/js/games.js';
import { LOADERS } from '../web/js/game-loaders.js';
import { backAction } from '../web/js/back.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/geluiden/strings.js';

const read = (f) => readFileSync(new URL(`../web/games/geluiden/${f}`, import.meta.url), 'utf8');

const SEEDS = 400;
/** The menu's set and SEEDS generated sets: [label, rounds]. */
const sets = () => [['menu', ROUND_IDS.map((id) => fixedRound(id))], ...Array.from({ length: SEEDS }, (_, k) => [`seed ${k + 1}`, makeSet({ seed: k + 1 })])];

test('every animal has its own call; every round asks ROUND_LEN, its own animals the options, the answer among them', () => {
  assert.deepEqual([...SOUND_ANIMALS].sort(), [...ANIMALS].sort());
  for (const a of ANIMALS) assert.ok(LENGTHS[a] > 0.3 && LENGTHS[a] <= 2.3, a);
  assert.deepEqual([...new Set(SET.flatMap((r) => r.animals))].sort(), [...ANIMALS].sort(), 'the set uses every animal');
  for (const [label, rounds] of sets()) rounds.forEach((round, k) => {
    assert.equal(round.id, SET[k].id, label);
    assert.equal(round.questions.length, ROUND_LEN, label);
    for (const q of round.questions) {
      assert.deepEqual([...q.options].sort(), [...SET[k].animals].sort(), `${label} ${round.id}`);
      assert.ok(q.options.includes(q.animal));
    }
  });
});

test('one set that grows: 3, then 4, 5 and 6 animals, each round with its own animals, in the age lines in order', () => {
  assert.deepEqual(SET.map((r) => r.animals.length), [3, 4, 5, 6]);
  assert.deepEqual(ROUND_IDS, ['s1-1', 's1-2', 's1-3', 's1-4']);
  assert.deepEqual(SET.map((r) => r.tier), ['t1', 't2', 't3', 't3']);
  assert.deepEqual(SET.map((r) => TIER_IDS.indexOf(r.tier)), [...SET.map((r) => TIER_IDS.indexOf(r.tier))].sort(), 'the age lines in order');
  for (const r of SET) assert.equal(new Set(r.animals).size, r.animals.length, r.id);
  // the second round shares no animal with the first; every later round brings animals the round before did not have
  assert.equal(SET[1].animals.filter((a) => SET[0].animals.includes(a)).length, 0);
  for (let k = 1; k < SET.length; k++) assert.ok(SET[k].animals.filter((a) => !SET[k - 1].animals.includes(a)).length >= 2, SET[k].id);
  assert.deepEqual(ROUND_IDS.map(nextRoundId), ['s1-2', 's1-3', 's1-4', null]);
  assert.deepEqual(ROUND_IDS.map(roundNumber), [1, 2, 3, 4]);
  // the retired ids of Dec 26-28 (six random rounds per age) open nothing; their stars stay in the save untouched
  for (const id of ['t1-1', 't2-3', 't3-6']) assert.equal(fixedRound(id), null, id);
});

test('never the same animal twice in a row, also from one round to the next', () => {
  for (const [label, rounds] of sets()) {
    const seq = rounds.flatMap((r) => r.questions.map((q) => q.animal));
    seq.forEach((a, k) => k && assert.notEqual(a, seq[k - 1], `${label}: question ${k + 1}`));
  }
});

test('a balanced spread: in the set every animal asked equally often, in a round every animal asked, none more than its share', () => {
  const even = (SET.length * ROUND_LEN) / ANIMALS.length;
  assert.equal(even, 3);
  for (const [label, rounds] of sets()) {
    const all = {};
    rounds.forEach((round, k) => {
      const n = {};
      for (const q of round.questions) n[q.animal] = (n[q.animal] || 0) + 1;
      for (const a of SET[k].animals) {
        assert.ok(n[a] >= 1, `${label} ${round.id}: ${a} never asked`);
        assert.ok(n[a] <= Math.ceil(ROUND_LEN / SET[k].animals.length), `${label} ${round.id}: ${a} ${n[a]} times`);
        all[a] = (all[a] || 0) + n[a];
      }
    });
    for (const a of ANIMALS) assert.equal(all[a], even, `${label}: ${a} ${all[a]} times`);
  }
});

test('a choice: a first mistake counted once, the same again nothing, the right one glows after MAX_TRIES', () => {
  const q = { animal: 'koe', options: ['koe', 'kip', 'eend'] };
  let r = tryChoice(startQuestion(), q, 'kip');
  assert.equal(r.counted, true);
  assert.equal(tryChoice(r.st, q, 'kip').again, true);
  r = tryChoice(r.st, q, 'eend');
  assert.equal(r.counted, false);
  assert.equal(r.st.help, r.st.tried.length >= MAX_TRIES);
  assert.equal(tryChoice(r.st, q, 'koe').right, true);
  assert.deepEqual([0, 1, 2, 3].map(starsFor), [3, 2, 2, 1]);
});

test('the calls: our own files only (no microphone, no speech, no other address), and they follow the sound setting', () => {
  const code = (f) => read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, ''); // no comments
  const src = code('sounds.js') + code('geluiden.js');
  for (const bad of ['getUserMedia', 'mediaDevices', 'speechSynthesis', 'SpeechSynthesis', 'SpeechRecognition', 'new Audio(', 'XMLHttpRequest', 'import(', 'localStorage', 'http:', 'https:', "'//", '"//', '`//', 'new URL(']) assert.ok(!src.includes(bad), bad);
  // the one fetch: SOUND_BASE + FILES[animal], a relative path inside the app (same origin, precached)
  assert.deepEqual(code('sounds.js').match(/fetch\(/g), ['fetch(']);
  assert.match(code('sounds.js'), /\.fetch\(SOUND_BASE \+ FILES\[animal\]\)/);
  assert.ok(!code('geluiden.js').includes('fetch('));
  assert.equal(SOUND_BASE, 'games/geluiden/sounds/');
  assert.match(read('sounds.js'), /export const ready = \(\) => !!ac && !!master && !sfx\.isMuted\(\) && !globalThis\.document\?\.hidden;/);
  assert.match(read('sounds.js'), /if \(!ready\(\) \|\| !FILES\[animal\]\) return false;/, 'nothing plays while the sound is off');
  assert.match(read('geluiden.js'), /if \(!game \|\| game\.done \|\| !q\(\) \|\| shadowNow\(\)\) return;/, 'no call while the sound is off (or the shadow was asked for)');
  assert.match(read('geluiden.js'), /const shadowNow = \(\) => muted\(\) \|\| !!game\?\.shadow;/);
  assert.match(read('geluiden.js'), /'geluiden\.askShadow'/, 'the shadow question with the sound off');
});

test('every sound file: one per animal, a small mono MP3 as long as LENGTHS, in the worker ASSETS and in sound-credits.md as CC0 or public domain', () => {
  const dir = new URL('../web/games/geluiden/sounds/', import.meta.url);
  const onDisk = readdirSync(dir).sort();
  assert.deepEqual(onDisk, Object.values(FILES).sort(), 'exactly the files FILES names');
  assert.deepEqual(Object.keys(FILES).sort(), [...ANIMALS].sort());
  const listed = assets();
  const credits = readFileSync(new URL('../docs/reference/sound-credits.md', import.meta.url), 'utf8');
  for (const [animal, f] of Object.entries(FILES)) {
    const path = `games/geluiden/sounds/${f}`;
    assert.ok(listed.includes(path), `${path} in sw.js ASSETS`);
    const bytes = readFileSync(new URL(f, dir));
    const size = statSync(new URL(f, dir)).size;
    assert.ok(size >= 4000 && size <= 30000, `${f}: ${size} bytes`);
    // the first frame header: MPEG-1 Layer III, 64 kbps, 44.1 kHz, mono (plays in every WebView; no ID3 tag)
    const [b0, b1, b2, b3] = bytes;
    assert.equal(b0, 0xff, f);
    assert.equal(b1 & 0xfe, 0xfa, `${f}: MPEG-1 Layer III`);
    assert.equal(b2 >> 4, 5, `${f}: 64 kbps`);
    assert.equal((b2 >> 2) & 3, 0, `${f}: 44.1 kHz`);
    assert.equal(b3 >> 6, 3, `${f}: mono`);
    const seconds = ((size - 209) * 8) / 64000; // constant bit rate, less the first (Xing) frame
    assert.ok(Math.abs(seconds - LENGTHS[animal]) < 0.1, `${f}: ${seconds.toFixed(2)} s, LENGTHS ${LENGTHS[animal]}`);
    // its row in the credits: the file, a source page, an author and a free licence (never BY, NC or sampling+)
    const row = credits.split('\n').find((l) => l.startsWith('|') && l.includes(`web/${path}`));
    assert.ok(row, `${f} in docs/reference/sound-credits.md`);
    assert.match(row, /https:\/\/(freesound\.org|commons\.wikimedia\.org)\//, `${f}: its source page`);
    assert.match(row, /CC0 1\.0|Public domain/, `${f}: CC0 or public domain`);
    assert.ok(!/CC BY|BY-|NC|[Ss]ampling/.test(row), `${f}: no attribution, non-commercial or sampling licence`);
  }
});

test('the shell knows it: in GAMES, a loader, back to its menu, the sound setting, the first two rounds free, behind its release flag (test)', () => {
  assert.ok(GAMES.some((g) => g.id === 'geluiden'));
  assert.equal(typeof LOADERS.geluiden, 'function');
  assert.equal(backAction({ screen: 'geluiden' }), 'geluiden-menu');
  assert.equal(backAction({ screen: 'geluiden', overlay: 'card' }), 'geluiden-menu');
  assert.match(readFileSync(new URL('../web/js/main.js', import.meta.url), 'utf8'), /'beweeg', 'geluiden'[^\]]*\]\.includes\(gameId\)/);
  assert.equal(meta.isLocked({ tier: 't1' }, false), false);
  assert.equal(meta.isLocked({ tier: 't2' }, false), false, 'the first two rounds (3 and 4 animals) are free');
  assert.equal(meta.isLocked({ tier: 't3' }, false), true);
  assert.equal(meta.isLocked({ tier: 't3' }, true), false);
  assert.ok(['test', true, false].includes(RELEASE.geluiden));
});

test('the art: no ids, url(#), styles, scripts or text', () => {
  for (const a of Object.keys(SHADOW_EXTRA)) assert.ok(ANIMALS.includes(a) && shadowSvg(a).includes('class="gl-sh"'), a);
  for (const svg of [...allArt(ANIMALS), ...ANIMALS.map(shadowSvg)]) assert.ok(!/\sid=|url\(|\sstyle=|<style|<text|<script|<image|<use/.test(svg), svg.slice(0, 80));
});

test('every string in the eight languages, the same placeholders', () => {
  const T = allStrings();
  const keys = Object.keys(T.nl).filter((k) => k.startsWith('geluiden.') || k === 'games.geluiden');
  assert.ok(keys.length > 40);
  for (const l of ['nl', 'en', 'de', 'fr', 'es', 'cs', 'sv', 'tr']) for (const k of keys) {
    assert.ok(typeof T[l][k] === 'string' && T[l][k].trim(), `${l}: ${k}`);
    assert.deepEqual((T[l][k].match(/\{\w+\}/g) || []).sort(), (T.nl[k].match(/\{\w+\}/g) || []).sort(), `${l}: ${k}`);
  }
});

test('a set is the same for a seed', () => {
  assert.deepEqual(makeSet({ seed: 4 }), makeSet({ seed: 4 }));
  assert.notDeepEqual(makeSet({ seed: 4 }), makeSet({ seed: 5 }));
});

test('golden: the menu set asks exactly these animals (a round id keeps its content, AGENTS.md save ids)', () => {
  const asked = Object.fromEntries(ROUND_IDS.map((id) => [id, fixedRound(id).questions.map((q) => q.animal).join(' ')]));
  assert.deepEqual(asked, {
    's1-1': 'eend koe hond koe eend hond',
    's1-2': 'varken kip kat schaap kip schaap',
    's1-3': 'paard varken kat paard schaap koe',
    's1-4': 'paard kip hond varken eend kat',
  });
});
