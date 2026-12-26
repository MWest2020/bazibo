// Boerderijgeluiden (flag 'geluiden'; Mark's mail of 26 Dec 2026: "Verder boerderij spelletjes."): the rounds, a
// choice, the stars, the calls (made on the device, no files, no speech, no microphone), the sound setting, the shell,
// the art, the strings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ANIMALS, TIERS, TIER_IDS, ROUNDS_PER_TIER, ROUND_LEN, MAX_TRIES, fixedRound, makeRound, startQuestion, tryChoice, starsFor } from '../web/games/geluiden/rules.js';
import { SOUND_ANIMALS, LENGTHS } from '../web/games/geluiden/sounds.js';
import { meta } from '../web/games/geluiden/meta.js';
import { allArt } from '../web/games/geluiden/art.js';
import { RELEASE } from '../web/js/release.js';
import { GAMES } from '../web/js/games.js';
import { LOADERS } from '../web/js/game-loaders.js';
import { backAction } from '../web/js/back.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/geluiden/strings.js';

const read = (f) => readFileSync(new URL(`../web/games/geluiden/${f}`, import.meta.url), 'utf8');

test('every animal has its own call; every round asks ROUND_LEN, never the same twice in a row, the answer among the options', () => {
  assert.deepEqual([...SOUND_ANIMALS].sort(), [...ANIMALS].sort());
  for (const a of ANIMALS) assert.ok(LENGTHS[a] > 0.3 && LENGTHS[a] <= 1.5, a);
  for (const tier of TIER_IDS) for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
    const round = fixedRound(`${tier}-${r}`);
    assert.equal(round.questions.length, ROUND_LEN);
    round.questions.forEach((q, k) => {
      assert.equal(q.options.length, TIERS[tier].options);
      assert.equal(new Set(q.options).size, q.options.length);
      assert.ok(q.options.includes(q.animal));
      if (k) assert.notEqual(q.animal, round.questions[k - 1].animal);
    });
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

test('the calls are made on the device: no sound files, no speech, no microphone, and they follow the sound setting', () => {
  const src = read('sounds.js') + read('geluiden.js');
  for (const bad of ['getUserMedia', 'speechSynthesis', 'SpeechSynthesis', 'new Audio(', '.ogg', '.mp3', '.wav', 'fetch(', 'decodeAudioData', 'localStorage']) assert.ok(!src.replace(/^\s*\/\/.*$/gm, '').includes(bad), bad);
  assert.match(read('sounds.js'), /export const ready = \(\) => !!ac && !!master && !sfx\.isMuted\(\) && !globalThis\.document\?\.hidden;/);
  assert.match(read('geluiden.js'), /if \(!game \|\| game\.done \|\| !q\(\) \|\| shadowNow\(\)\) return;/, 'no call while the sound is off (or the shadow was asked for)');
  assert.match(read('geluiden.js'), /const shadowNow = \(\) => muted\(\) \|\| !!game\?\.shadow;/);
  assert.match(read('geluiden.js'), /'geluiden\.askShadow'/, 'the shadow question with the sound off');
});

test('the shell knows it: in GAMES, a loader, back to its menu, the sound setting, free at 3, behind its release flag (test)', () => {
  assert.ok(GAMES.some((g) => g.id === 'geluiden'));
  assert.equal(typeof LOADERS.geluiden, 'function');
  assert.equal(backAction({ screen: 'geluiden' }), 'geluiden-menu');
  assert.equal(backAction({ screen: 'geluiden', overlay: 'card' }), 'geluiden-menu');
  assert.match(readFileSync(new URL('../web/js/main.js', import.meta.url), 'utf8'), /'beweeg', 'geluiden'\]\.includes\(gameId\)/);
  assert.equal(meta.isLocked({ tier: 't1' }, false), false);
  assert.equal(meta.isLocked({ tier: 't2' }, false), true);
  assert.ok(['test', true, false].includes(RELEASE.geluiden));
});

test('the art: no ids, url(#), styles, scripts or text', () => {
  for (const svg of allArt(ANIMALS)) assert.ok(!/\sid=|url\(|\sstyle=|<style|<text|<script|<image|<use/.test(svg), svg.slice(0, 80));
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

test('a round is the same for a seed', () => {
  assert.deepEqual(makeRound({ tier: 't3', seed: 4 }), makeRound({ tier: 't3', seed: 4 }));
});
