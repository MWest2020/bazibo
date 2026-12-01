// DJ-set's scratch record and its one-shot pads, pure (tested in tests/dj.test.js).
// Mark, 1 Dec 2026: "dj set is supercool ... maar ook een scratch plaat en paar toetjes als het kan".
//
// The record turns once per bar (four beats) while the music plays. A finger on it turns it: how
// fast and which way it turns sets the scratch sound's speed and direction (`scratchRate`); let go
// and it spins back into the beat (`restAngle` of the next beat). The pads play a sound of our own
// (js/music.js), the keys a note of C major pentatonic, so they always fit the loops.

export const TURN_BEATS = 4; // one turn per bar
export const MAX_RATE = 3;

/** The angle (degrees, 0 = up, clockwise) of point (x, y) seen from the record's centre (cx, cy). */
export function angleOf(cx, cy, x, y) {
  return ((Math.atan2(x - cx, cy - y) * 180) / Math.PI + 360) % 360;
}

/** The turn from angle a to angle b, the short way round: (-180, 180]. */
export function deltaAngle(a, b) {
  let d = (((b - a) % 360) + 360) % 360;
  if (d > 180) d -= 360;
  return d;
}

/** Degrees per second when the record turns at its own speed at this tempo. */
export const normalSpeed = (bpm) => (360 * bpm) / 60 / TURN_BEATS;

/**
 * The scratch for a finger turning the record at `dps` degrees per second (+ clockwise): { rate,
 * dir }, rate 1 is the record's own speed, never above MAX_RATE; below 0.05 it is still.
 */
export function scratchRate(dps, bpm) {
  const r = Math.min(MAX_RATE, Math.abs(dps) / normalSpeed(bpm));
  return { rate: r < 0.05 ? 0 : r, dir: dps < 0 ? -1 : 1 };
}

/** A smoothed speed: a finger's jitter never makes the sound stutter. */
export function smooth(prev, next, k = 0.35) {
  return prev + (next - prev) * k;
}

/** Where the record stands on a beat: a quarter turn a beat. */
export function restAngle(beat) {
  return ((((Math.round(beat) % TURN_BEATS) + TURN_BEATS) % TURN_BEATS) * 360) / TURN_BEATS;
}

/** The one-shot pads ("toetjes"): a party horn, a rewind, a drum fill, a laser and a ta-da. */
export const FX = Object.freeze(['horn', 'rewind', 'fill', 'laser', 'tada']);
/** The keys: C major pentatonic (C D E G A), so every key fits every loop; five, so they fit a 320 px phone at 48 px. */
export const KEYS = Object.freeze([72, 74, 76, 79, 81]);

/** The drum fill: a beat of snare and toms going down, from beat `at`. */
export function fillEvents(at) {
  return [
    { beat: at, inst: 'snare', len: 0.25, vol: 0.8 },
    { beat: at + 0.25, inst: 'snare', len: 0.25, vol: 0.7 },
    { beat: at + 0.5, inst: 'tom', midi: 50, len: 0.25, vol: 0.9 },
    { beat: at + 0.75, inst: 'tom', midi: 45, len: 0.25, vol: 0.9 },
    { beat: at + 1, inst: 'kick', len: 0.25, vol: 1 },
  ];
}
