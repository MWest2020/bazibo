// Disco (web/games/disco/): the songs are whole 8-bar loops in C major / A minor whose melody starts
// every bar on a note of its chord, every note is something the music player can play in a kid-safe
// range, the moves come back in turn and land on the half beat, the lights change at most once a
// beat and are never a strobe, the dancers differ by shape and colour, and the drawings carry no
// ids, url(#), styles or text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SONGS, SONG_IDS, BARS, LOOP_BEATS, events, chordAt, DANCERS, MOVES, MOVE_IDS, nextMove, moveBeat, LIGHTS, LIGHT_IDS, floorColours, MAX_BPM } from '../web/games/disco/songs.js';
import { LOOK, dancerSvg, ballSvg, spotsSvg, moveSvg, lightsSvg, confettiSvg, songSvg, tileSvg } from '../web/games/disco/art.js';
import { meta } from '../web/games/disco/meta.js';
import { INSTRUMENT_IDS, PITCHED } from '../web/js/music.js';
import { sanitizePayload } from '../web/js/transfer.js';

const C_MAJOR = new Set([0, 2, 4, 5, 7, 9, 11]);

test('every song: 8 bars that go round, a tempo for children, every note in the key and playable', () => {
  assert.ok(SONGS.length >= 4);
  assert.equal(new Set(SONG_IDS).size, SONG_IDS.length);
  for (const s of SONGS) {
    assert.ok(s.bpm >= 90 && s.bpm <= 130, `${s.id}: ${s.bpm} per minute`);
    assert.equal(s.chords.reduce((n, c) => n + c.len, 0), LOOP_BEATS, `${s.id}: chords fill ${BARS} bars`);
    for (const e of s.events) {
      assert.ok(e.at >= 0 && e.at < LOOP_BEATS, `${s.id}: an event at ${e.at}`);
      assert.ok(INSTRUMENT_IDS.includes(e.inst), `${s.id}: unknown instrument ${e.inst}`);
      if (PITCHED.includes(e.inst)) {
        for (const m of e.chord || [e.midi]) {
          assert.ok(Number.isInteger(m) && m >= 33 && m <= 96, `${s.id}: note ${m}`);
          assert.ok(C_MAJOR.has(m % 12), `${s.id}: ${m} is not in C major / A minor`);
        }
      }
      assert.ok(e.vol > 0 && e.vol <= 1);
    }
    // the melody: every bar starts on a note of its chord
    for (let b = 0; b < LOOP_BEATS; b += 4) {
      const n = s.melody.find((x) => x.at === b);
      assert.ok(n, `${s.id}: bar ${b / 4 + 1} starts with a note`);
      const c = chordAt(s, b);
      assert.ok(c.notes.some((m) => (m - n.midi) % 12 === 0), `${s.id}: bar ${b / 4 + 1} starts off its chord ${c.name}`);
    }
  }
});

test('a song in windows: the same notes however the window falls, and it goes round', () => {
  const s = SONGS[0];
  const whole = events(s, 0, 2 * LOOP_BEATS).map((e) => `${e.beat}:${e.inst}`);
  for (const step of [0.05, 0.3, 1, 3.7]) {
    const parts = [];
    for (let a = 0; a < 2 * LOOP_BEATS; a += step) parts.push(...events(s, a, Math.min(2 * LOOP_BEATS, a + step)).map((e) => `${e.beat}:${e.inst}`));
    assert.deepEqual(parts, whole);
  }
  const first = events(s, 0, LOOP_BEATS).map((e) => e.inst);
  const second = events(s, LOOP_BEATS, 2 * LOOP_BEATS).map((e) => e.inst);
  assert.deepEqual(second, first, 'the second time round is the same');
});

test('the moves: a tap on a dancer gives the next one in turn; a move’s sound waits for the half beat', () => {
  assert.deepEqual(MOVE_IDS, ['jump', 'spin', 'arms', 'wiggle']);
  let m = null;
  const seen = [];
  for (let k = 0; k < 8; k++) seen.push((m = nextMove(m)));
  assert.deepEqual(seen, [...MOVE_IDS, ...MOVE_IDS]);
  for (const id of MOVE_IDS) {
    assert.ok(MOVES[id].beats >= 1 && MOVES[id].beats <= 2);
    assert.ok(INSTRUMENT_IDS.includes(MOVES[id].sound));
  }
  assert.equal(moveBeat(3), 3);
  assert.equal(moveBeat(3.1), 3.5);
  assert.equal(moveBeat(3.5), 3.5);
  assert.equal(moveBeat(3.51), 4);
});

test('the lights: soft colours, a change at most once a beat (never a strobe), every scheme different', () => {
  assert.ok(MAX_BPM / 60 < 2.2, 'under 2.2 changes a second even at the fastest song');
  for (const id of LIGHT_IDS) {
    assert.ok(LIGHTS[id].length >= 4);
    for (const c of LIGHTS[id]) {
      const [r, g, b] = [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16));
      assert.ok(Math.max(r, g, b) - Math.min(r, g, b) < 200, `${id}: ${c} is soft`);
      assert.ok((r + g + b) / 3 > 120, `${id}: ${c} is light, never a flash of dark and bright`);
    }
    const a = floorColours(id, 0, 6);
    const b = floorColours(id, 1, 6);
    assert.equal(a.length, 6);
    assert.notDeepEqual(a, b, 'the floor moves on with the beat');
    assert.deepEqual(floorColours(id, 7, 6), floorColours(id, 7, 6));
  }
});

test('the dancers and the drawings: three shapes in three colours, no ids, url(#), styles or text', () => {
  assert.deepEqual(DANCERS, ['bol', 'blokje', 'punt']);
  const bodies = new Set(DANCERS.map((d) => LOOK[d].body));
  assert.equal(bodies.size, 3);
  for (const d of DANCERS) {
    const svg = dancerSvg(d);
    for (const part of ['dn-body', 'dn-arm-l', 'dn-arm-r', 'dn-leg-l', 'dn-leg-r']) assert.ok(svg.includes(part), `${d} has ${part}`);
  }
  const all = [...DANCERS.map(dancerSvg), ballSvg(), spotsSvg(), ...MOVE_IDS.map(moveSvg), lightsSvg(), confettiSvg(), ...SONG_IDS.map(songSvg), tileSvg()];
  for (const s of all) {
    assert.ok(!/\sid=|url\(#|style=|<text/.test(s), `a drawing with an id, url(#), style or text: ${s.slice(0, 80)}`);
  }
});

test('free: the first two songs and all the dancing; the rest in the full version; the last song travels', () => {
  assert.equal(meta.group, 'creative');
  assert.deepEqual([...meta.freeSongs], ['blokjes', 'discobal']);
  for (const id of SONG_IDS) {
    assert.equal(meta.isLocked(id, false), !meta.freeSongs.includes(id));
    assert.equal(meta.isLocked(id, true), false);
  }
  const out = sanitizePayload({ games: { disco: { lastSong: 'robotje', junk: { a: { b: 1 } } } } });
  assert.equal(out.games.disco.lastSong, 'robotje');
});
