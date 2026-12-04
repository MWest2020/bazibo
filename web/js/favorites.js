// "Mijn spelletjes": the games a child starred, pinned in a section of their own at the top of the
// home screen (Mark, 4 Dec 2026: "een sterretje om ze onder een favoriete selectie te kunnen
// plaatsen ... gepinned bovenaan"). Pure, so tests/favorites.test.js can check it; the list lives
// in the save document as settings.favorites (storage.js) and main.js draws the section.
//
// The list is game ids in the order they were starred. An id this version does not know (a game a
// newer version added, or one that was taken out) stays in the stored list, so it is not lost, but
// is never shown.

export const FAV_MAX = 96; // more than every game; a bound on what a save or a transfer can carry
const ID_RE = /^[a-z][a-z0-9_-]{0,31}$/; // the shape of a game id (also transfer.js)
const NOT_IDS = new Set([...Object.getOwnPropertyNames(Object.prototype), 'prototype']);

const isId = (v) => typeof v === 'string' && ID_RE.test(v) && !NOT_IDS.has(v);

/** Whatever is stored, as a clean list: ids of the right shape, each once, in their order. */
export function readFavorites(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const v of raw) {
    if (out.length >= FAV_MAX) break;
    if (isId(v) && !out.includes(v)) out.push(v);
  }
  return out;
}

/** The favourites to show, in starred order: only games in `known` (the ids of GAMES). */
export function shownFavorites(list, known) {
  const games = new Set(known);
  return readFavorites(list).filter((id) => games.has(id));
}

export function isFavorite(list, id) {
  return readFavorites(list).includes(id);
}

/** Star or unstar `id`: a new star goes to the end (the order they were starred). A new list. */
export function toggleFavorite(list, id) {
  const now = readFavorites(list);
  if (!isId(id)) return now;
  if (now.includes(id)) return now.filter((x) => x !== id);
  return now.length < FAV_MAX ? [...now, id] : now;
}

/** Two lists together (Voortgang overzetten, merge): this device's first, then the new ones. */
export function mergeFavorites(mine, incoming) {
  return readFavorites([...readFavorites(mine), ...readFavorites(incoming)]);
}
