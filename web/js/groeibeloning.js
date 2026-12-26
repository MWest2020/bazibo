// Groeiend plantje of diertje (release flag 'ouders-groeien'; Mark's brief of 26 Dec 2026, the plan and how it works
// in docs/reference/shell-ui.md#groeiend-plantje-of-diertje, and his answers of 26 Dec 2026: "Ja, voor ouders bedoel ik." / "Gevoelens niet.
// Groei enkel de leeropgaven. Kuikentje en plantje. Kan ook een draakje uit een ei en verschillende plantjes.").
//
// The rules, pure: while a child does a set of exercises in a learning game, a little plant grows (or an egg hatches),
// one step for every exercise done. The number of steps is the length of the set; at its last exercise it is grown
// (the flower opens, the chick or the dragon is out). A mistake changes nothing. It never wilts, shrinks or goes
// away: the step of an unfinished set is kept on this device (settings.growPlants, per game), and the next set in that
// game starts where it stood. No coins, points, streaks, timers, random rewards or notifications: only a picture that
// grows, and one calm line on the end card.
//
// A parent switches it on or off (on by default) and picks what grows, in Settings › Voor ouders behind the parental
// gate (groeibeloning-ui.js). Everything stays on this device; nothing travels in Voortgang overzetten.

export const FLAG = 'ouders-groeien';

/** What can grow, in the order the parents' screen shows them. The plants open a flower; the eggs hatch. */
export const SKINS = Object.freeze(['zonnebloem', 'tulp', 'cactus', 'kuiken', 'draak']);
export const DEFAULT_SKIN = 'zonnebloem';
const PLANTS = new Set(['zonnebloem', 'tulp', 'cactus']);

/** The kind of a skin for the words: 'plant' (Je plantje …), 'kuiken' or 'draak' (… is uit het ei). */
export const kindOf = (skin) => (PLANTS.has(skin) ? 'plant' : skin === 'draak' ? 'draak' : 'kuiken');

/** The games with a clear set of known length (the plan's list; Gevoelens never, Mark 26 Dec 2026). Tafels' Blikjes
 *  spuiten is its own plant (key 'tafels-blik'). */
export const GAMES = Object.freeze(['tafels', 'klok', 'kangoeroe', 'letters', 'kermis', 'kralen', 'winkel', 'keuken', 'verf', 'kaart', 'moestuin']); // Moestuin: the farm game with a set (release flag 'moestuin')

/** The longest set a plant counts (a longer one is a mistake in a game, never stored). */
export const MAX_SET = 64;
const MAX_KEYS = 32;
const KEY_RE = /^[a-z][a-z0-9-]{0,23}$/;

/** On unless a parent switched it off (nothing stored = on). */
export const readOn = (v) => v !== false;
/** The skin a parent chose, or the default. */
export const readSkin = (v) => (SKINS.includes(v) ? v : DEFAULT_SKIN);

const isEntry = (e) =>
  !!e && typeof e === 'object' && Number.isInteger(e.n) && e.n >= 1 && e.n <= MAX_SET && Number.isInteger(e.s) && e.s >= 0 && e.s < e.n;

/** settings.growPlants as stored, cleaned: { <game>: { s: step, n: steps of that set } }, only entries that make sense. */
export function cleanPlants(v) {
  const out = {};
  if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
  for (const [k, e] of Object.entries(v)) {
    if (Object.keys(out).length >= MAX_KEYS) break;
    if (KEY_RE.test(k) && isEntry(e)) out[k] = { s: e.s, n: e.n };
  }
  return out;
}

/** settings.growDone as stored, cleaned: the skins that have been fully grown at least once on this device (for
 *  Aankleden; never a count). */
export const cleanDone = (v) => (Array.isArray(v) ? SKINS.filter((s) => v.includes(s)) : []);

/** The share of a stored entry (0 for none). */
export const shareOf = (e) => (isEntry(e) ? e.s / e.n : 0);

/** Two entries of the same game (a merge of saves): the one that had grown further; a plant never gets smaller. */
export const furthest = (a, b) => (!isEntry(a) ? (isEntry(b) ? b : undefined) : !isEntry(b) || shareOf(a) >= shareOf(b) ? a : b);

/**
 * The step a new set of `total` exercises starts at: where the stored plant stood (the same share of its own set, never
 * less), at most one step before grown, so it is only ever grown by the last exercise of a set.
 */
export function carry(saved, total) {
  if (!Number.isInteger(total) || total < 1) return 0;
  if (!isEntry(saved)) return 0;
  return Math.min(total - 1, Math.ceil(saved.s * total / saved.n - 1e-9));
}

/** The step after `done` exercises of a set that started at `base`: one more per exercise from a seed; from a plant
 *  that had grown already the steps left are spread over the set (never back, never grown before the last one). */
export function stageAfter(base, done, total) {
  if (done >= total) return total;
  if (total <= 1) return base;
  return Math.min(total - 1, base + Math.ceil((done * (total - 1 - base)) / (total - 1)));
}

/** A handle that does nothing: a game without the shell's growth (the flag off, a test). */
export const NOOP = Object.freeze({
  start() {},
  step() {},
  off() {},
  redraw() {},
  endCard: (opts) => opts,
  state: () => null,
});

/** The handle a game uses: `shell.grow(key)` when the shell has it (the flag on), else one that does nothing. */
export const growHandle = (shell, key) => (typeof shell?.grow === 'function' && shell.grow(key)) || NOOP;

/**
 * The plants of one app. deps:
 *   store: { loadGrowPlants(), saveGrowPlant(key, entry), saveGrowDone(skin) }
 *   on(): switched on now; skin(): the skin now
 *   view: { show(key, anchor, { skin, stage, total, grew }), hide(key), say(text) } (the page; tests pass their own)
 *   words: { step(kind, n, total), end(kind) } (the strings)
 * Returns handle(key): the same handle for the same key.
 *
 * A handle: start(total, anchor) when a set begins (anchor: the element the plant stands in, the set's dots);
 * step() when an exercise is done (never on a mistake); endCard(opts) on the end card's showOverlay options (adds the
 * line and the grown picture); off() for a set without a plant (Kleurenkermis's race, two players).
 */
export function createGrowth({ store, on, skin, view, words }) {
  const handles = new Map();

  function make(key) {
    let set = null; // { total, base, done, stage, anchor } of the set now

    function draw(grew) {
      if (!set) return;
      view.show(key, set.anchor, { skin: skin(), stage: set.stage, total: set.total, grew });
    }

    function keep() {
      // a grown plant is done: the next set starts with a new seed (the grown one is kept as growDone)
      store.saveGrowPlant(key, { s: set.stage >= set.total ? 0 : set.stage, n: set.total });
    }

    function grown() {
      if (set.bloomed) return;
      set.bloomed = true;
      set.stage = set.total;
      keep();
      store.saveGrowDone(skin());
    }

    return {
      start(total, anchor) {
        if (!on() || !Number.isInteger(total) || total < 1 || total > MAX_SET) {
          set = null;
          view.hide(key);
          return;
        }
        const base = carry(store.loadGrowPlants()[key], total);
        set = { total, base, done: 0, stage: base, anchor, bloomed: false };
        view.ready?.(); // the live region there before anything is said in it
        draw(false);
      },
      step() {
        if (!set || set.bloomed || !on()) return;
        set.done += 1;
        const before = set.stage;
        set.stage = stageAfter(set.base, set.done, set.total);
        if (set.stage === before) return; // a plant that had grown in an earlier set waits a step: nothing to show or say
        if (set.stage >= set.total) grown();
        else keep();
        draw(true);
        // the screen reader hears each step; the last one is the end card's line
        if (!set.bloomed) view.say(words.step(kindOf(skin()), set.stage, set.total));
      },
      endCard(opts) {
        if (!set || !on()) return opts;
        if (!set.bloomed) {
          grown(); // the set is over: grown, also when a game counted one exercise less
          draw(true);
        }
        const line = words.end(kindOf(skin()));
        return {
          ...opts,
          note: opts.note ? `${opts.note} ${line}` : line,
          noteArt: view.art ? view.art(skin()) : '',
          marks: { ...(opts.marks || {}), note: FLAG },
        };
      },
      off() {
        set = null;
        view.hide(key);
      },
      /** Drawn again as it stands (switched back on, another skin chosen). */
      redraw() {
        if (set && on()) draw(false);
      },
      state: () => set && { total: set.total, stage: set.stage, done: set.done, base: set.base, bloomed: set.bloomed },
    };
  }

  function handle(key) {
    if (typeof key !== 'string' || !KEY_RE.test(key)) return NOOP;
    if (!handles.has(key)) handles.set(key, make(key));
    return handles.get(key);
  }
  handle.redrawAll = () => handles.forEach((h) => h.redraw());
  return handle;
}
