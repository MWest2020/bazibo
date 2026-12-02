// Limonade's table (Mark, 2 Dec 2026: "mag ook een diertje of diertjes aan een tafel die de limonade
// opdrinken"): pure, tested in tests/schenken.test.js. One animal for every kind of lemonade in the
// level sits at the table, each with its favourite (the kind with the same index in FLAVOURS). When a
// pour fills a glass with one kind, that animal drinks; on a pour that cannot happen they all look
// curious (never sad); when the level is done they all cheer.
//
// Nothing here changes the puzzle: who has had a drink is read from the glasses as they are (a full
// one-kind glass of its favourite), so an undo or "Opnieuw" puts the animal back to waiting, and the
// win check and the solver never see the table. The drink itself is only a picture: a copy of the glass
// flies to the table and the glass in the puzzle fills up again.

import { glassDone } from './rules.js';

/** The animals, one per kind of lemonade, in FLAVOURS order (the drawings are in art.js). */
export const ANIMALS = Object.freeze(['vos', 'poes', 'kuiken', 'kikker', 'olifant', 'uil', 'big', 'schildpad']);
export const MOODS = Object.freeze(['wait', 'curious', 'drink', 'yum', 'happy', 'party']);
/** What stands in front of an animal: nothing yet, its glass being drunk, or the empty glass. */
export const CUPS = Object.freeze(['none', 'drink', 'empty']);
/** A drink: the glass flies to the table, the animal drinks it, then says mmm (ms). */
export const FLY_MS = 500;
export const DRINK_MS = 900;
export const YUM_MS = 1200;
export const CURIOUS_MS = 900;

/** Who sits at the table for a level: one animal for each of its kinds (its palette), in that order. */
export function seatsFor(level) {
  if (Array.isArray(level?.palette)) return level.palette.filter((c) => Number.isInteger(c) && c >= 0 && c < ANIMALS.length);
  const n = Math.max(0, Math.min(ANIMALS.length, Number(level?.colours) || 0));
  return Array.from({ length: n }, (_, c) => c);
}

/** The kinds that stand as a full glass of one kind right now. */
export function served(glasses, cap) {
  const out = new Set();
  for (const g of glasses) if (g.length === cap && glassDone(g, cap)) out.add(g[0]);
  return out;
}

/**
 * The kind a pour just finished, or null: a glass that was not a full glass of one kind before the
 * pour and is one after it (a pour can finish at most one glass: only the glass poured into grows).
 */
export function finishedBy(before, after, cap) {
  for (let i = 0; i < after.length; i++) {
    const g = after[i];
    if (g.length === cap && glassDone(g, cap) && !(before[i] && before[i].length === cap && glassDone(before[i], cap))) return g[0];
  }
  return null;
}

/**
 * Every seat as it should be drawn: { colour, animal, mood, cup }. `drinks` maps a kind to the phase
 * of its drink ('fly', 'drink' or 'yum'); `curious` is a pour that just could not happen; `party` the
 * level done (once the last drink is over).
 */
export function seatView(seats, glasses, cap, { drinks = {}, curious = false, party = false } = {}) {
  const had = served(glasses, cap);
  return seats.map((colour) => {
    const animal = ANIMALS[colour];
    const phase = drinks[colour];
    if (party) return { colour, animal, mood: 'party', cup: 'none' }; // paws up, the glasses put away
    if (phase === 'fly') return { colour, animal, mood: curious ? 'curious' : 'wait', cup: 'none' };
    if (phase === 'drink') return { colour, animal, mood: 'drink', cup: 'drink' };
    if (phase === 'yum') return { colour, animal, mood: 'yum', cup: 'empty' };
    if (curious) return { colour, animal, mood: 'curious', cup: had.has(colour) ? 'empty' : 'none' };
    if (had.has(colour)) return { colour, animal, mood: 'happy', cup: 'empty' };
    return { colour, animal, mood: 'wait', cup: 'none' };
  });
}

/** How the seats are laid out: one row for up to `perRow` animals, else two rows as even as can be. */
export function seatRows(n, perRow) {
  if (n <= 0) return { rows: 0, cols: 0 };
  const rows = n <= perRow ? 1 : 2;
  return { rows, cols: Math.ceil(n / rows) };
}
