// Xylofoon: the bars, how they lie on the screen, and Echo (Naspelen), pure so the tests can play them.
//
// Two instruments with the same eight coloured bars, each its own note of one pentatonic scale (C D E G A, no F or B),
// so any bars in any order, together or one after another, sound good: nothing can go wrong. The wooden xylophone
// sounds low and warm (C4 to E5), the metal one (Klokkenspel) an octave higher and bright (C5 to E6). The longest bar
// is the lowest note, as on a real xylophone.
//
// The layout: on a wide box the bars stand side by side (low on the left), on a tall box (an upright phone) they lie
// one above the other (low at the bottom, so higher is higher). Every bar's lane, the strip that answers a finger,
// runs across the whole frame, so a short high bar is as easy to hit as a long low one and a finger sliding across
// the lanes plays every bar it passes (a glissando).
//
// Echo: the xylophone plays a short tune, the bars lighting up one by one; then the child plays it back. Only the
// order counts, never the timing (nothing here takes a clock). Another bar is never a mistake: it sounds, the tune
// simply waits for the right one, and after HELP_AFTER other bars the right one glows to show the way. No stars, no
// score; a round is ROUND_TUNES tunes, each a bar longer after one played back without the glow, a bar shorter after
// one that needed it, always within MIN_LEN and MAX_LEN. Nothing of a round is saved.

/** The pitches of the scale, as MIDI numbers, low to high: C D E G A C D E. */
const PENTA = Object.freeze([60, 62, 64, 67, 69, 72, 74, 76]);
/** The note names (strings key `xylofoon.note.<name>`), the same for both instruments. */
export const NOTE_NAMES = Object.freeze(['c', 'd', 'e', 'g', 'a', 'c2', 'd2', 'e2']);
/** The bars' colours, low to high: a rainbow, every bar different and each next one clearly another colour. */
export const COLOURS = Object.freeze(['#e5484d', '#f2862b', '#f5c33b', '#4fb35a', '#21a99c', '#3b82e6', '#6a5ae0', '#c25ab8']);

export const BAR_COUNT = PENTA.length;

/** The two instruments: the octave shift and the look; `hout` is free, `metaal` comes with the full version (meta.js). */
export const INSTRUMENTS = Object.freeze([
  Object.freeze({ id: 'hout', shift: 0 }),
  Object.freeze({ id: 'metaal', shift: 12 }),
]);
export const INSTRUMENT_IDS = Object.freeze(INSTRUMENTS.map((i) => i.id));
export const instrumentById = (id) => INSTRUMENTS.find((i) => i.id === id) || null;

/** The frequency (Hz) of MIDI note `m`. */
export const midiHz = (m) => 440 * 2 ** ((m - 69) / 12);

/** The bars of an instrument, low to high: index, note name, MIDI note, frequency, colour and length (1 = the longest). */
export function barsOf(id) {
  const ins = instrumentById(id) || INSTRUMENTS[0];
  return PENTA.map((m, i) => Object.freeze({
    i,
    note: NOTE_NAMES[i],
    midi: m + ins.shift,
    hz: midiHz(m + ins.shift),
    colour: COLOURS[i],
    len: barLength(i),
  }));
}

/** A bar's length as a share of the longest: from 1 for the lowest down to SHORTEST for the highest. */
export const SHORTEST = 0.6;
export function barLength(i, n = BAR_COUNT) {
  return 1 - (n > 1 ? (i / (n - 1)) * (1 - SHORTEST) : 0);
}

/** The smallest lane (px) a finger gets, across the bars, at every tested size. Below it the screen gets tight (a smaller
 *  header, less padding: xylofoon.js layout), and only then may a lane be as narrow as MIN_LANE_TIGHT (the game's page
 *  says so, as AGENTS allows): a 320 px phone upright in Echo with the sound-off line showing. */
export const MIN_LANE = 48;
export const MIN_LANE_TIGHT = 44;
/** The widest a lane gets (a big tablet): the frame stays an instrument, not a wall of colour. */
export const MAX_LANE = 120;
/** How long the bars may be (px) along their length, at most. */
export const MAX_BAR = 520;

/**
 * Where the bars go in a box of `w` by `h` px: `orient` 'wide' (side by side, low on the left) or 'tall' (one above the
 * other, low at the bottom); `scale` js/groot.js's uiScale() (1 on phones and tablets); `lane` the px each bar's lane gets across the bars, `long` the px the longest bar gets
 * along its length, and `fits` whether every lane is MIN_LANE or more. A box only a little taller than wide still
 * stands the bars side by side: they are longer than they are wide.
 */
export function barLayout(w, h, n = BAR_COUNT, scale = 1) {
  const W = Math.max(0, w) || 0;
  const H = Math.max(0, h) || 0;
  const k = scale > 0 ? scale : 1; // a classroom display draws everything larger (js/groot.js uiScale): so do the caps
  const orient = H > W * 1.15 ? 'tall' : 'wide';
  const across = orient === 'wide' ? W : H; // the bars share this
  const along = orient === 'wide' ? H : W; // a bar's length runs this way
  const lane = Math.min(MAX_LANE * k, across / n);
  const long = Math.min(MAX_BAR * k, along, lane * 6);
  return { orient, lane, long, fits: lane >= MIN_LANE };
}

// ---------- Echo (Naspelen) ----------

export const MIN_LEN = 2;
export const MAX_LEN = 6;
export const START_LEN = 2;
/** Tunes in a round of Echo. */
export const ROUND_TUNES = 5;
/** Other bars at one place in the tune before the right bar glows (and the next tune is a bar shorter). */
export const HELP_AFTER = 2;
/** The pause between two notes when the xylophone plays a tune (ms): one calm pace, never faster. */
export const TUNE_GAP = 700;

/**
 * A tune of `len` bars: it starts in the lower middle, steps one or two bars up or down (a real little tune, never a
 * leap across the whole frame), never the same bar twice in a row and always within the eight bars. `rand` gives 0..1.
 */
export function makeTune(len, rand = Math.random, n = BAR_COUNT) {
  const pick = (list) => list[Math.min(list.length - 1, Math.floor(rand() * list.length))];
  const tune = [pick([1, 2, 3, 4])];
  while (tune.length < len) {
    const at = tune[tune.length - 1];
    const steps = [-2, -1, 1, 2].map((d) => at + d).filter((b) => b >= 0 && b < n);
    tune.push(pick(steps));
  }
  return tune;
}

/** The next tune's length: a bar longer after a tune played back without help, a bar shorter after help. */
export function nextLength(len, helped) {
  return helped ? Math.max(MIN_LEN, len - 1) : Math.min(MAX_LEN, len + 1);
}

/**
 * A round of Echo. `listen()` starts the xylophone playing the tune (the child's try begins again at its first note)
 * and gives the bars to play; `heard()` once its last note has sounded (only then does a tap count: a tap while it
 * plays only sounds). `press(bar)` answers:
 *   'idle'   the tune is not heard yet (or the round is over): the bar just sounds, nothing counts
 *   'again'  the bar just played right, tapped again: nothing counts (a double tap)
 *   'other'  another bar: it only sounds; after HELP_AFTER of them at one place the right bar glows
 *   'ok'     the next bar of the tune
 *   'tune'   the tune is complete: the next one is ready to be played by listen()
 *   'done'   that was the last tune of the round
 * `glow()` is the bar to light up: only once help is shown for this place. Nothing is ever taken back: a child who
 * plays other bars stays where the tune was.
 */
export function createEcho(rand = Math.random) {
  let tuneNo = 0;
  let len = START_LEN;
  let tune = makeTune(len, rand);
  let pos = 0;
  let heard = false;
  let others = 0; // other bars at this place
  let helped = false; // the glow was shown somewhere in this tune
  let done = false;
  const lengths = [];
  return {
    get tuneNo() { return tuneNo; },
    get length() { return len; },
    get tune() { return tune.slice(); },
    get pos() { return pos; },
    get heard() { return heard; },
    get help() { return !done && heard && others >= HELP_AFTER; },
    get helped() { return helped; },
    get done() { return done; },
    /** The lengths of the tunes played so far (for the tests; never saved). */
    get lengths() { return lengths.slice(); },
    listen() {
      if (done) return [];
      pos = 0;
      others = 0;
      return tune.slice();
    },
    heardAll() {
      if (!done) heard = true;
    },
    press(bar) {
      if (done || !heard) return 'idle';
      if (pos > 0 && bar === tune[pos - 1] && bar !== tune[pos]) return 'again';
      if (bar !== tune[pos]) {
        others++;
        if (others >= HELP_AFTER) helped = true;
        return 'other';
      }
      pos++;
      others = 0;
      if (pos < len) return 'ok';
      lengths.push(len);
      tuneNo++;
      if (tuneNo >= ROUND_TUNES) {
        done = true;
        return 'done';
      }
      len = nextLength(len, helped);
      tune = makeTune(len, rand);
      pos = 0;
      heard = false;
      helped = false;
      return 'tune';
    },
    glow() {
      return this.help ? [tune[pos]] : [];
    },
  };
}

/** A small seeded random (mulberry32), so a test or the smoke test can play a known round. */
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A computer key's bar: 1 to 8, or A S D F G H J K as on the piano's coloured keys. */
export const KEYMAP = Object.freeze({ 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 7, a: 0, s: 1, d: 2, f: 3, g: 4, h: 5, j: 6, k: 7 });
