// Beweegdisco (Move Disco): the moves and a session, pure (tested in tests/beweeg.test.js).
//
// Mark, 1 Dec 2026: "misschien disco een fitness variant maken? dat kinderen leren bewegen. mag
// onder actie". Blokje shows a simple move to the music; the child does it in the room. Every move
// here is safe for children of 3 to 10 without anything else: no headstands, no rolls, nothing on a
// chair or with equipment, nothing that needs a partner; the hardest are a star jump and hopping on
// one foot (with "hold on to something if you wobble" in the docs). A session has a warm-up, the
// moves and a cool-down; it is a few minutes long, never a race, nothing is counted or scored.
//
// A move lasts `beats` beats of the song (8 or 16: "count to eight", the count shown as dots), so it
// is always in time; the calm mode plays the songs slower and leaves out the bouncy moves.

/**
 * The moves: `energy` 1 calm (fine for warming up, cooling down and the calm mode), 2 lively, 3
 * bouncy (jumps and hops: never in the calm mode, never twice in a row). `pose` is the CSS class
 * Blokje dances it with.
 */
export const MOVES = Object.freeze({
  march: Object.freeze({ energy: 1, pose: 'march' }), // marching on the spot
  arms: Object.freeze({ energy: 1, pose: 'arms' }), // arms up high and down again
  tall: Object.freeze({ energy: 1, pose: 'tall' }), // stretch up tall, on tiptoes
  toes: Object.freeze({ energy: 1, pose: 'toes' }), // bend down and touch your toes (or knees)
  breathe: Object.freeze({ energy: 1, pose: 'breathe' }), // breathe in slowly, arms up, out, arms down
  sway: Object.freeze({ energy: 1, pose: 'wiggle' }), // sway side to side like a tree
  clap: Object.freeze({ energy: 2, pose: 'clap' }), // clap your hands to the beat
  spin: Object.freeze({ energy: 2, pose: 'spin' }), // turn round slowly on the spot
  shake: Object.freeze({ energy: 2, pose: 'shake' }), // shake your arms and legs loose
  freeze: Object.freeze({ energy: 2, pose: 'freeze' }), // dance, then freeze like a statue
  jump: Object.freeze({ energy: 3, pose: 'jump' }), // little jumps on the spot
  star: Object.freeze({ energy: 3, pose: 'star' }), // star jumps
  hop: Object.freeze({ energy: 3, pose: 'hop' }), // hop on one foot, then the other
});
export const MOVE_IDS = Object.freeze(Object.keys(MOVES));

/** The sessions: about how long, and how many moves. */
export const LENGTHS = Object.freeze({
  short: Object.freeze({ minutes: '2-3', moves: 14 }),
  long: Object.freeze({ minutes: '3-5', moves: 22 }),
});
export const LENGTH_IDS = Object.freeze(Object.keys(LENGTHS));
export const MODES = Object.freeze(['active', 'calm']);
// Mark, 1 Dec 2026: "moet vanzelf gaan, niet tussendoor naar next klikken". A move is two counts of
// eight (about 8-11 seconds), then a bar that shows what comes next, then the next move: all by
// itself, on the beat. "Klaar" is gone; a small skip button stays for who wants it.
export const BEATS_PER_MOVE = 16; // two counts of eight
export const PREVIEW_BEATS = 4; // one bar: "Straks: ..." before the next move
export const WARM_UP = Object.freeze(['march', 'arms']);
export const COOL_DOWN = Object.freeze(['tall', 'breathe']);
/** The tempo of the calm mode (every song, slower); the active mode plays each song at its own tempo. */
export const CALM_BPM = 88;
export const MAX_BPM = 126;

export function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A session: [{ move, beats, part: 'warm' | 'move' | 'cool' }]. The warm-up and the cool-down are
 * always the same calm moves; in between moves from the mode's set, never the same twice in a row,
 * never two bouncy ones in a row (a less bouncy one between, to get your breath back), with a freeze in
 * every session of the active mode (children love it). The same seed gives the same session.
 */
export function makeSession({ length = 'short', mode = 'active', seed = 1 } = {}) {
  const L = LENGTHS[length];
  if (!L || !MODES.includes(mode)) throw new Error(`beweeg: unknown session ${length} ${mode}`);
  const rand = rng(seed);
  const allowed = MOVE_IDS.filter((id) => (mode === 'calm' ? MOVES[id].energy < 3 : true) && !COOL_DOWN.includes(id)); // the cool-down's moves stay for the end
  const middle = [];
  const n = L.moves - WARM_UP.length - COOL_DOWN.length;
  let last = WARM_UP[WARM_UP.length - 1];
  const forceAt = 1 + Math.floor(rand() * Math.max(1, n - 2));
  for (let k = 0; k < n; k++) {
    const prev = MOVES[last];
    const recent = [...WARM_UP, ...middle].slice(-3);
    // never a spin right after shaking or a freeze (dizzy), never a jump right after a spin
    const dizzy = (a, b) => (b === 'spin' && (a === 'shake' || a === 'freeze')) || (a === 'spin' && MOVES[b].energy === 3);
    let options = allowed.filter((id) => id !== last && !(prev.energy === 3 && MOVES[id].energy === 3) && !dizzy(last, id) && !recent.includes(id) && !COOL_DOWN.includes(id));
    if (!options.length) options = allowed.filter((id) => id !== last);
    // the bouncy ones only in the middle part, not right after the warm-up or before the cool-down
    if (k === 0 || k === n - 1) options = options.filter((id) => MOVES[id].energy < 3).length ? options.filter((id) => MOVES[id].energy < 3) : options;
    // a freeze in every lively session (children love it): from a random place on, as soon as it may
    const wantFreeze = mode === 'active' && k >= forceAt && !middle.includes('freeze') && options.includes('freeze');
    const id = wantFreeze ? 'freeze' : options[Math.floor(rand() * options.length)];
    middle.push(id);
    last = id;
  }
  return [
    ...WARM_UP.map((move) => ({ move, beats: BEATS_PER_MOVE, next: PREVIEW_BEATS, part: 'warm' })),
    ...middle.map((move) => ({ move, beats: BEATS_PER_MOVE, next: PREVIEW_BEATS, part: 'move' })),
    ...COOL_DOWN.map((move, k) => ({ move, beats: BEATS_PER_MOVE, next: k === COOL_DOWN.length - 1 ? 0 : PREVIEW_BEATS, part: 'cool' })),
  ];
}

/** How long a session takes at this tempo, in seconds. */
export function durationSec(session, bpm) {
  return (session.reduce((s, m) => s + m.beats + (m.next || 0), 0) * 60) / bpm;
}

/** The tempo a song plays at in a mode. */
export function bpmFor(songBpm, mode) {
  return mode === 'calm' ? CALM_BPM : Math.min(MAX_BPM, songBpm);
}

/**
 * Where a session is at a beat counted from its start: { index, phase, beat, count, left, done }.
 * phase 'move': the move is danced, `count` 1..8 the beat in its count of eight (the dots); phase
 * 'next': the bar after it that shows the next move, `left` the beats until it starts (4..1).
 */
export function positionAt(session, beat) {
  let b = Math.max(0, Math.floor(beat));
  for (let i = 0; i < session.length; i++) {
    const m = session[i];
    if (b < m.beats) return { index: i, phase: 'move', beat: b, count: (b % 8) + 1, left: 0, done: false };
    b -= m.beats;
    if (b < (m.next || 0)) return { index: i, phase: 'next', beat: m.beats + b, count: 0, left: m.next - b, done: false };
    b -= m.next || 0;
  }
  return { index: session.length, phase: 'done', beat: 0, count: 0, left: 0, done: true };
}

/** The beat (from the session's start) where move `index` begins. */
export function startOf(session, index) {
  let b = 0;
  for (let i = 0; i < Math.min(index, session.length); i++) b += session[i].beats + (session[i].next || 0);
  return b;
}
