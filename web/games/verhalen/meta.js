// What the shell needs to know about Verhalen (Stories), without loading the game.
// Free: the first two stories of every shelf: De schildpad en de haas and Anansi en de pot vol slimme ideeën,
// and on Uit de Lage Landen (flag verhalen-lage-landen) Het vrouwtje van Stavoren and De Kamper steur (Mark's
// "deels betaald. deels vrij", 11 Dec 2026). The other stories are part of the full version (the one app-wide
// purchase). In the booklet Esopet (flag verhalen-esopet) De hond en het bot and De vos en de raaf are free, the other
// five fables are in the full version. Nothing to win: a story is read page by page, at the child's own pace.
import { isOn } from '../../js/release.js';

// The books of the Boekenplank (Mark's mail of 11 Dec 2026: "er moeten dus meerdere boeken komen. From the world is een
// boek, from the low lands is een boek. Esopet is een boek"): each collection is a book of its own on the home screen
// (a tile drawn as a book, `verhalen.shelf.<id>` its name), and tapping it opens that book's story list. A book with a
// `flag` is there only while that release flag is on (isOn): Uit de Lage Landen behind 'verhalen-lage-landen', Esopet
// behind 'verhalen-esopet'. Here, not in stories.js, because the home screen needs them without loading the game.
// True stories ("feitenverhaaltjes", his mail of 10 Dec) would be one more, e.g. { id: 'echt', stories: [...] }.
// Every story is in exactly one book (tests/verhalen.test.js).
export const SHELVES = Object.freeze([
  Object.freeze({ id: 'wereld', stories: Object.freeze(['schildpad', 'anansi', 'rijstbal', 'rijstbal2', 'olifanten', 'feest']) }),
  Object.freeze({ id: 'laag', flag: 'verhalen-lage-landen', stories: Object.freeze(['stavoren', 'steur', 'hunebed', 'kinderdijk', 'aardmannetjes', 'beiaard']) }),
  // Esopet, a booklet of its own (flag verhalen-esopet): its covers look like little books (a spine, verhalen.css)
  Object.freeze({ id: 'esopet', flag: 'verhalen-esopet', stories: Object.freeze(['hond', 'vosraaf', 'leeuwmuis', 'stadsmuis', 'kikkers', 'ooievaar', 'berg']) }),
]);

/** The books on the home screen: those without a flag, and those whose flag `on(flag)` says is on (`=== true`). */
export const booksShown = (on) => SHELVES.filter((sh) => !sh.flag || on(sh.flag) === true);

export const meta = Object.freeze({
  id: 'verhalen',
  titleKey: 'games.verhalen',
  group: 'books', // the section on the home screen (GROUPS in js/games.js): Boekenplank, its own section (Mark's mail of 10 Dec 2026)
  shelves: SHELVES, // a tile per book shown on the home screen, not one for the game (main.js buildTiles)
  booksShown, // which books: main.js (isOn) and the website (released) ask the same function
  freeStories: Object.freeze(['schildpad', 'anansi', 'stavoren', 'steur', 'hond', 'vosraaf']),
  /** Is this story (`{ story }`) behind the full version? Never while 'boekenplank-gratis' is on (`on`: isOn). */
  isLocked(item, owned, on = isOn) {
    if (owned || on('boekenplank-gratis') === true) return false; // the whole Boekenplank free (Mark, 22 Dec 2026)
    return !this.freeStories.includes(item.story);
  },
});
