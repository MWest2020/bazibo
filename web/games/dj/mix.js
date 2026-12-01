// DJ-set's loops, the mix and a recorded set, pure (tested in tests/dj.test.js).
//
// Four tracks (beat, bass, melody, fun), three loops each, all written for this app (MWest2020 with
// Claude Code, MIT; see CREDITS.md). Everything is on one beat clock (js/beat.js): a loop runs on
// the global clock, so it comes in at its own place in the bar and every loop stays in step with
// every other, whatever the child switches on when. The pitched loops are two bars over C, then A
// minor, and keep to the notes of C major pentatonic (C D E G A) on their strong beats, so any mix
// sounds good together.
//
// A track plays one loop at a time (or none). A tap switches on the next half beat: the old loop
// plays until then, the new one from then (`since`/`until`), so nothing is ever out of step.
//
// A recorded set is the mix at the start and every change after it, by beat, kept as a short text
// (`setText`/`parseSet`, checked strictly by `isSetText`: storage and Voortgang overzetten keep only
// what passes). It is stored on the device only and never sent anywhere.
import { parseLine, parseSteps, loopEvents, nextOnGrid, clampBpm } from '../../js/beat.js';

export const TRACK_IDS = Object.freeze(['beat', 'bass', 'melody', 'fun']);
export const LOOPS_PER_TRACK = 3;
export const SWITCH_GRID = 0.5; // beats: a tap takes effect on the next half beat
export const MIN_BPM = 80;
export const MAX_BPM = 140;
export const START_BPM = 110;
export const MAX_SET_BEATS = 256; // a recording stops by itself after this (about 2 minutes at 120)
export const MAX_SET_EVENTS = 400;
export const VOLUME_STEPS = 10; // a track's volume is 0..10 tenths
export const START_VOLUME = 8;

const steps = (spec, len = 4) => {
  const out = [];
  for (const [inst, line] of Object.entries(spec)) {
    const hits = parseSteps(line);
    const bars = len / 4;
    for (let b = 0; b < bars; b++) for (const h of hits) if (h.at < 4) out.push({ at: b * 4 + h.at, inst, len: 0.25, vol: h.vol });
  }
  return out;
};
const notes = (inst, line, vol = 1) => parseLine(line).notes.map((n) => ({ ...n, inst, vol }));

const RAW = {
  beat: [
    { len: 4, events: steps({ kick: 'x...x...x...x...', hat: '..x...x...x...x.' }) },
    { len: 4, events: steps({ kick: 'x.....x.x.......', clap: '....x.......x...', hat: 'o.o.o.o.o.o.o.o.' }) },
    { len: 4, events: steps({ kick: 'x...x...x...x...', ohat: '..x...x...x...x.', clap: '....x.......x...', shaker: 'oooooooooooooooo' }) },
  ],
  bass: [
    { len: 8, events: notes('bass', 'C2:1.5 C2:.5 R:1 G2:1 | A1:1.5 A1:.5 R:1 E2:1') },
    { len: 8, events: notes('bass', 'C2:.5 C3:.5 C2:.5 C3:.5 C2:.5 C3:.5 C2:.5 C3:.5 | A1:.5 A2:.5 A1:.5 A2:.5 A1:.5 A2:.5 A1:.5 A2:.5', 0.9) },
    { len: 8, events: notes('bass', 'C2 E2 G2 A2 | A1 C2 E2 G2') },
  ],
  melody: [
    { len: 8, events: notes('bell', 'E5 G5 A5 G5 | E5 D5 C5:2') },
    { len: 8, events: notes('pluck', 'C5:.5 E5:.5 G5:.5 E5:.5 C5:.5 E5:.5 G5:.5 E5:.5 | A4:.5 C5:.5 E5:.5 C5:.5 A4:.5 C5:.5 E5:.5 C5:.5', 0.85) },
    { len: 8, events: notes('lead', 'G5:1.5 E5:.5 R:.5 D5:.5 C5 | A5 G5 E5:1.5 R:.5') },
  ],
  fun: [
    { len: 8, events: [{ at: 0, inst: 'boing', len: 0.5, vol: 0.9 }, { at: 3.5, inst: 'pop', midi: 79, len: 0.25, vol: 0.8 }, { at: 4, inst: 'boing', len: 0.5, vol: 0.9 }, { at: 7.5, inst: 'pop', midi: 84, len: 0.25, vol: 0.8 }] },
    { len: 4, events: [{ at: 1.5, inst: 'chirp', len: 0.25, vol: 0.9 }, { at: 3.5, inst: 'chirp', len: 0.25, vol: 0.7 }] },
    { len: 8, events: [{ at: 0, inst: 'whoop', len: 1, vol: 0.8 }, ...steps({ cowbell: '......x...x...x.' }, 8)] },
  ],
};

export const LOOPS = Object.freeze(
  Object.fromEntries(TRACK_IDS.map((tr) => [tr, Object.freeze(RAW[tr].map((l, k) => Object.freeze({ id: `${tr}${k + 1}`, track: tr, n: k + 1, len: l.len, events: Object.freeze(l.events.slice().sort((a, b) => a.at - b.at)) })))])),
);
export const LOOP_IDS = Object.freeze(TRACK_IDS.flatMap((tr) => LOOPS[tr].map((l) => l.id)));
export const loopById = (id) => {
  const m = /^([a-z]+)([1-3])$/.exec(String(id));
  return m && LOOPS[m[1]] ? LOOPS[m[1]][Number(m[2]) - 1] || null : null;
};

// ---------- the mix ----------

/**
 * The mix: per track the loop number playing (0 none) with the beat it came in (`since`), the loop
 * it replaced until then (`was`, `until`), and the track's volume (0..10).
 */
export function emptyMix() {
  return Object.fromEntries(TRACK_IDS.map((tr) => [tr, { n: 0, since: 0, was: 0, until: 0, vol: START_VOLUME }]));
}

export const anyOn = (mix) => TRACK_IDS.some((tr) => mix[tr].n > 0);

/** Switch a track to loop n (0: off) from beat `at` on. A new mix; the old loop plays until `at`. */
export function switchLoop(mix, track, n, at) {
  const cur = mix[track];
  if (!cur || !(n >= 0 && n <= LOOPS_PER_TRACK) || n === cur.n) return mix;
  return { ...mix, [track]: { ...cur, n, since: at, was: cur.n, until: at } };
}

/** A track's volume (0..10 tenths). */
export function setVolume(mix, track, v) {
  if (!mix[track]) return mix;
  const vol = Math.max(0, Math.min(VOLUME_STEPS, Math.round(v)));
  return vol === mix[track].vol ? mix : { ...mix, [track]: { ...mix[track], vol } };
}

/** A tap on a loop pad at the scheduling frontier `frontier`: the same pad again turns it off. */
export function tapLoop(mix, track, n, frontier) {
  const at = nextOnGrid(frontier, SWITCH_GRID);
  return switchLoop(mix, track, mix[track].n === n ? 0 : n, at);
}

/** Every note of the mix in [from, to) of beats, each with its track as the channel. */
export function mixEvents(mix, from, to) {
  const out = [];
  for (const tr of TRACK_IDS) {
    const m = mix[tr];
    if (m.was > 0) for (const e of loopEvents(LOOPS[tr][m.was - 1].events, LOOPS[tr][m.was - 1].len, from, to, { until: m.until })) out.push({ ...e, ch: tr });
    if (m.n > 0) for (const e of loopEvents(LOOPS[tr][m.n - 1].events, LOOPS[tr][m.n - 1].len, from, to, { since: m.since })) out.push({ ...e, ch: tr });
  }
  return out.sort((a, b) => a.beat - b.beat);
}

// ---------- a recorded set ----------

/**
 * A set: { bpm, start: { loops: [n per track], vols: [0..10 per track] }, events: [{ q, kind, track,
 * value }], length } where q is the beat in quarters of a beat from the start of the recording,
 * kind 'loop' | 'vol' | 'bpm', and length the set's length in quarters.
 */
export function newSet(mix, bpm) {
  return { bpm: clampBpm(bpm, MIN_BPM, MAX_BPM), start: { loops: TRACK_IDS.map((tr) => mix[tr].n), vols: TRACK_IDS.map((tr) => mix[tr].vol) }, events: [], length: 0 };
}

/** Add a change at `beats` beats after the start (rounded to a quarter beat). False when it is full. */
export function record(set, beats, kind, track, value) {
  const q = Math.max(0, Math.round(beats * 4));
  if (set.events.length >= MAX_SET_EVENTS || q > MAX_SET_BEATS * 4) return false;
  const ti = kind === 'bpm' ? 0 : TRACK_IDS.indexOf(track);
  if (ti < 0) return false;
  const last = set.events[set.events.length - 1];
  set.events.push({ q: Math.max(q, last ? last.q : 0), kind, track: kind === 'bpm' ? null : track, value });
  set.length = Math.max(set.length, q);
  return true;
}

/** Close a recording `beats` after its start. */
export function endSet(set, beats) {
  set.length = Math.min(MAX_SET_BEATS * 4, Math.max(set.length, Math.round(beats * 4), 4));
  return set;
}

const SET_RE = /^D1\|(\d{2,3})\|([0-3]{4})\|([0-9a]{4})\|(\d{1,4})\|((?:\d{1,4}:(?:l[0-3][0-3]|v[0-3][0-9a]|t\d{2,3})(?:,|$))*)$/;

/** The set as a short text: "D1|bpm|loops|vols|length|q:change,...". */
export function setText(set) {
  const v = (n) => (n === 10 ? 'a' : String(n));
  const ev = set.events
    .map((e) => {
      if (e.kind === 'loop') return `${e.q}:l${TRACK_IDS.indexOf(e.track)}${e.value}`;
      if (e.kind === 'vol') return `${e.q}:v${TRACK_IDS.indexOf(e.track)}${v(e.value)}`;
      return `${e.q}:t${e.value}`;
    })
    .join(',');
  return `D1|${set.bpm}|${set.start.loops.join('')}|${set.start.vols.map(v).join('')}|${set.length}|${ev}`;
}

/** Is this text a set we made: the exact shape, tempos in range, beats in order and in range. */
export function isSetText(s) {
  if (typeof s !== 'string' || s.length > 6000) return false;
  const m = SET_RE.exec(s);
  if (!m) return false;
  const bpm = Number(m[1]);
  const len = Number(m[4]);
  if (bpm < MIN_BPM || bpm > MAX_BPM || len > MAX_SET_BEATS * 4) return false;
  const ev = m[5] ? m[5].split(',').filter(Boolean) : [];
  if (ev.length > MAX_SET_EVENTS || m[5].endsWith(',')) return false;
  let last = 0;
  for (const e of ev) {
    const [q, c] = e.split(':');
    const n = Number(q);
    if (n < last || n > len) return false;
    last = n;
    if (c[0] === 't' && (Number(c.slice(1)) < MIN_BPM || Number(c.slice(1)) > MAX_BPM)) return false;
  }
  return true;
}

/** A set from its text (null when it is not one). */
export function parseSet(s) {
  if (!isSetText(s)) return null;
  const [, bpm, loops, vols, length, ev] = s.split('|');
  const v = (c) => (c === 'a' ? 10 : Number(c));
  const events = (ev ? ev.split(',') : []).map((e) => {
    const [q, c] = e.split(':');
    if (c[0] === 't') return { q: Number(q), kind: 'bpm', track: null, value: Number(c.slice(1)) };
    return { q: Number(q), kind: c[0] === 'l' ? 'loop' : 'vol', track: TRACK_IDS[Number(c[1])], value: c[0] === 'l' ? Number(c[2]) : v(c[2]) };
  });
  return { bpm: Number(bpm), start: { loops: [...loops].map(Number), vols: [...vols].map(v) }, events, length: Number(length) };
}

/** The mix a set starts with (every loop in from beat `at`). */
export function startMix(set, at = 0) {
  let mix = emptyMix();
  TRACK_IDS.forEach((tr, k) => {
    mix = setVolume(mix, tr, set.start.vols[k]);
    if (set.start.loops[k] > 0) mix = switchLoop(mix, tr, set.start.loops[k], at);
  });
  return mix;
}

/**
 * Play a set back: the changes in [from, to) beats (the set started at beat `at`), applied to the
 * mix in order, and the notes of every stretch between them. Returns { mix, notes, changes, bpm,
 * ended }: `changes` the applied ones with their beat (for the pads and the sliders on screen),
 * `bpm` the last tempo change, `ended` true once the set's length is reached.
 */
export function playSet(set, mix, at, from, to) {
  const end = at + set.length / 4;
  const stop = Math.min(to, end);
  const notes = [];
  const changes = [];
  let bpm = null;
  let cur = from;
  for (const e of set.events) {
    const beat = at + e.q / 4;
    if (beat < from || beat >= stop) continue;
    if (beat > cur) notes.push(...mixEvents(mix, cur, beat));
    cur = Math.max(cur, beat);
    if (e.kind === 'loop') mix = switchLoop(mix, e.track, e.value, beat);
    else if (e.kind === 'vol') mix = setVolume(mix, e.track, e.value);
    else bpm = e.value;
    changes.push({ ...e, beat });
  }
  if (stop > cur) notes.push(...mixEvents(mix, cur, stop));
  return { mix, notes, changes, bpm, ended: to >= end };
}
