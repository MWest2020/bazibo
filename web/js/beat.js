// The beat clock and the note lines of the music games (Disco and DJ), pure (tested in
// tests/beat.test.js). The sound itself is in music.js; this file only says WHEN.
//
// A clock maps the audio context's time (seconds) to beats and back: { bpm, t0, b0 } means beat b0
// falls at time t0. A tempo change makes a new clock that passes through the moment of the change,
// so the music never jumps. Events are asked for in half-open windows [from, to) of beats, so a
// scheduler that walks on window by window plays every note exactly once, however the windows fall.

/** A clock where beat `b0` falls at time `t0` (seconds). */
export function makeClock(bpm, t0, b0 = 0) {
  return Object.freeze({ bpm, t0, b0 });
}

export const beatAt = (c, t) => c.b0 + ((t - c.t0) * c.bpm) / 60;
export const timeAt = (c, b) => c.t0 + ((b - c.b0) * 60) / c.bpm;

/** The same music at another tempo from beat `b` on (beat b keeps its time). */
export function retempo(c, bpm, b) {
  return makeClock(bpm, timeAt(c, b), b);
}

/** The first beat on the grid (every `grid` beats) at or after beat b (a tiny bit after counts as on it). */
export function nextOnGrid(b, grid = 1) {
  const k = Math.ceil(b / grid - 1e-6);
  return k * grid + 0; // + 0: never -0
}

/** A tempo kept inside the range the games allow. */
export function clampBpm(bpm, min = 80, max = 140) {
  const n = Math.round(Number(bpm));
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : min;
}

// ---------- notes ----------

const LETTER = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** 'C4' -> 60, 'F#5' -> 78, 'Bb3' -> 58; null for anything else. */
export function midiOf(name) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(String(name));
  if (!m) return null;
  return 12 * (Number(m[3]) + 1) + LETTER[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}

export const freq = (midi) => 440 * 2 ** ((midi - 69) / 12);

/**
 * A line of notes: 'E5:1 G5:.5 R:.5 C5' (a note or R for a rest, a length in beats, 1 when left out;
 * '|' between bars is only for reading). Returns { notes: [{ at, midi, len }], beats }.
 */
export function parseLine(text) {
  const notes = [];
  let at = 0;
  for (const tok of String(text).split(/\s+/)) {
    if (!tok || tok === '|') continue;
    const m = /^([A-G][#b]?-?\d|R)(?::(\d*\.?\d+))?$/.exec(tok);
    if (!m) throw new Error(`beat: unknown note ${JSON.stringify(tok)}`);
    const len = m[2] === undefined ? 1 : Number(m[2]);
    if (!(len > 0 && len <= 8)) throw new Error(`beat: odd length ${JSON.stringify(tok)}`);
    if (m[1] !== 'R') notes.push({ at, midi: midiOf(m[1]), len });
    at += len;
  }
  return { notes, beats: at };
}

/**
 * A drum line on a grid of `steps` per bar: 'x...x...x...x...' ('x' a hit, 'o' a soft one, '.'
 * nothing). Returns the hits as [{ at (beats), vol }] over `bars` bars of 4 beats.
 */
export function parseSteps(text, steps = 16) {
  const s = String(text).replace(/\s|\|/g, '');
  const out = [];
  for (let k = 0; k < s.length; k++) {
    if (s[k] === 'x') out.push({ at: (k * 4) / steps, vol: 1 });
    else if (s[k] === 'o') out.push({ at: (k * 4) / steps, vol: 0.55 });
    else if (s[k] !== '.') throw new Error(`beat: odd step ${JSON.stringify(s[k])}`);
  }
  return out;
}

/**
 * The events of a loop of `len` beats that fall in [from, to), at absolute beats: the loop runs on
 * the global clock (its start is any multiple of `len`), so a loop switched on mid-bar comes in at
 * the right place and every loop stays in step with every other. Only events at `since` or later and
 * before `until` are given (the loop is on from `since` until `until`).
 * `events` are [{ at, ... }] with 0 <= at < len; each comes back as { ...event, beat }.
 */
export function loopEvents(events, len, from, to, { since = -Infinity, until = Infinity } = {}) {
  const out = [];
  const a = Math.max(from, since);
  const b = Math.min(to, until);
  if (!(b > a) || !(len > 0)) return out;
  for (let k = Math.floor(a / len); k * len < b; k++) {
    for (const e of events) {
      const beat = k * len + e.at;
      if (beat >= a && beat < b) out.push({ ...e, beat });
    }
  }
  return out.sort((x, y) => x.beat - y.beat);
}

/** The whole beats in [from, to) (for the lights and the dancers' bounce). */
export function beatsIn(from, to) {
  const out = [];
  for (let b = Math.ceil(from - 1e-9) + 0; b < to; b++) out.push(b); // + 0: never -0
  return out;
}
