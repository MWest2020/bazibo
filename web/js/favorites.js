// "Mijn spelletjes": the games a child (or a parent) starred, pinned in a section of their own at the
// top of the home screen (Mark, 4 Dec 2026: "een sterretje om ze onder een favoriete selectie te kunnen
// plaatsen ... gepinned bovenaan"; back on acceptance on his mail of 14 Dec 2026: "de mijn spelletjes
// feature", behind the release flag 'home-mijn-spelletjes'). Pure, so tests/favorites.test.js can check
// it; the list lives in the save document as settings.favorites (storage.js), Voortgang overzetten
// carries it (transfer.js keptList, the same shape), and home-favorites.js draws the section.
//
// The list holds tile keys in the order they were starred: a game's id (`treintje`), or for a book of
// the Boekenplank `<game>-<book>` (`verhalen-wereld`), the part of the tile's id after `tile-`. A key this
// version does not know (a game a newer version added, one taken out, a book whose flag is off) stays in
// the stored list, so it is not lost, but is never shown.

export const FAV_MAX = 96; // more than every tile; a bound on what a save or a transfer can carry (transfer.js KEPT_MAX)
const ID_RE = /^[a-z][a-z0-9_-]{0,31}$/; // the shape of a key (transfer.js KEPT_ID)
const NOT_IDS = new Set([...Object.getOwnPropertyNames(Object.prototype), 'prototype']);

export const isFavKey = (v) => typeof v === 'string' && ID_RE.test(v) && !NOT_IDS.has(v);

/** Whatever is stored, as a clean list: keys of the right shape, each once, in their order. */
export function readFavorites(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const v of raw) {
    if (out.length >= FAV_MAX) break;
    if (isFavKey(v) && !out.includes(v)) out.push(v);
  }
  return out;
}

/** The tile key of a game, or of one book of a game with books. */
export const favKey = (gameId, bookId) => (bookId ? `${gameId}-${bookId}` : gameId);

/** The favourites to show, in starred order: only keys in `known` (the tiles on this home screen). */
export function shownFavorites(list, known) {
  const tiles = new Set(known);
  return readFavorites(list).filter((id) => tiles.has(id));
}

export function isFavorite(list, id) {
  return readFavorites(list).includes(id);
}

/** Star or unstar `id`: a new star goes to the end (the order they were starred). A new list. */
export function toggleFavorite(list, id) {
  const now = readFavorites(list);
  if (!isFavKey(id)) return now;
  if (now.includes(id)) return now.filter((x) => x !== id);
  return now.length < FAV_MAX ? [...now, id] : now;
}

/** Two lists together (a save read late): the stored one first, then the session's new ones. */
export function mergeFavorites(mine, incoming) {
  return readFavorites([...readFavorites(mine), ...readFavorites(incoming)]);
}
