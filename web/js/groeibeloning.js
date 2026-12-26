// Groeiend plantje of diertje (release flag 'ouders-groeien'; Mark's brief of 26 Dec 2026, the plan and how it works
// in docs/reference/shell-ui.md#groeiend-plantje-of-diertje, his answers of 26 Dec 2026: "Ja, voor ouders bedoel ik." /
// "Gevoelens niet. Groei enkel de leeropgaven. Kuikentje en plantje. Kan ook een draakje uit een ei en verschillende
// plantjes.", and his mail of 26 Dec 2026, 18:14, after trying it: "I love the plant, but it is too small. I thought more
// above the stars after a full exercise. Then, after a full row of exercises have a plant.").
//
// The rules, pure: every set of exercises a child finishes in a learning game makes a plant grow one step (or an egg
// hatch a step further), shown big above the stars on the set's end card. After SETS finished sets in that game it is
// grown (the flower open, the chick or the dragon out). Mistakes do not matter: a finished set always counts, a set left
// halfway does not. It never wilts, shrinks or goes away: the step is kept on this device (settings.growPlants, per
// game); grown, the next finished set starts a new seed of the same kind (the grown one is kept as growDone, for
// Aankleden). No coins, points, streaks, timers, random rewards or notifications: only a picture that grows, and one
// calm line on the end card. Nothing shows while the child plays.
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

/** How many finished sets grow a plant from a seed to grown (one step each; the same in every game). */
export const SETS = 5;

/** The largest `n` a stored entry may have: SETS now; up to 64 in entries kept before 27 Dec 2026, when a step was one
 *  exercise of a set (`n` its length), read as the same share of the way (stepOf). */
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
 * The step (0..SETS-1) a stored entry stands at: its `s` when it counts sets (n = SETS); an older entry (n = the length
 * of a set) the same share of the way or a little more, never less, and never grown.
 */
export function stepOf(saved) {
  if (!isEntry(saved)) return 0;
  if (saved.n === SETS) return saved.s;
  return Math.min(SETS - 1, Math.ceil((saved.s * SETS) / saved.n - 1e-9));
}

/** A handle that does nothing: a game without the shell's growth (the flag off, a test). */
export const NOOP = Object.freeze({
  start() {},
  off() {},
  endCard: (opts) => opts,
  state: () => null,
});

/** The handle a game uses: `shell.grow(key)` when the shell has it (the flag on), else one that does nothing. */
export const growHandle = (shell, key) => (typeof shell?.grow === 'function' && shell.grow(key)) || NOOP;

/**
 * The plants of one app. deps:
 *   store: { loadGrowPlants(), saveGrowPlant(key, entry), saveGrowDone(skin) }
 *   on(): switched on now; skin(): the skin now
 *   view: { card(skin, from, to) (the end card's picture: grows from step `from` to `to`), say(text) } (the page; tests
 *     pass their own)
 *   words: { step(kind, n, total), card(kind), end(kind) } (the strings)
 * Returns handle(key): the same handle for the same key.
 *
 * A handle: start() when a set begins; endCard(opts) on the end card's showOverlay options when the set is finished (one
 * step, counted once per set; adds the big picture and the line); off() for a set without a plant (Kleurenkermis's race,
 * two players, Verf mengen's Atelier).
 */
export function createGrowth({ store, on, skin, view, words }) {
  const handles = new Map();

  function make(key) {
    let set = null; // the set now: { grew: { from, to } once its end card counted it }

    return {
      start() {
        set = on() ? { grew: null } : null;
      },
      endCard(opts) {
        // a session that could not read the save yet (storage.js readFailed: it plays in memory, writes nothing) shows no
        // plant: it would start from a seed, the default kind, on even if a parent chose Uit (Opus review before live)
        if (!set || !on() || store.readFailed?.()) return opts;
        if (!set.grew) {
          // the set is finished: one step, kept at once (a grown plant: the next set starts a new seed)
          const from = stepOf(store.loadGrowPlants()[key]);
          const to = Math.min(SETS, from + 1);
          store.saveGrowPlant(key, { s: to >= SETS ? 0 : to, n: SETS });
          if (to >= SETS) store.saveGrowDone(skin());
          set.grew = { from, to };
        }
        const { from, to } = set.grew;
        const kind = kindOf(skin());
        const line = to >= SETS ? words.end(kind) : words.card(kind);
        view.say(to >= SETS ? words.end(kind) : words.step(kind, to, SETS));
        return {
          ...opts,
          note: opts.note ? `${opts.note} ${line}` : line,
          grow: view.card(skin(), from, to),
          marks: { ...(opts.marks || {}), note: FLAG },
        };
      },
      off() {
        set = null;
      },
      state: () => set && { grew: set.grew && { ...set.grew } },
    };
  }

  function handle(key) {
    if (typeof key !== 'string' || !KEY_RE.test(key)) return NOOP;
    if (!handles.has(key)) handles.set(key, make(key));
    return handles.get(key);
  }
  return handle;
}
