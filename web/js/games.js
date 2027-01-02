// The games in the app, in the order of the tiles on the home screen. A game that is not ready
// yet shows as a "coming soon" tile. Adding a game: web/games/<id>/ with meta.js (id, titleKey,
// group, free tier), strings.js and a controller, then an entry here, a line in game-loaders.js
// (its code, loaded on demand) and its tile picture in tools/gen-tile-art.mjs (`npm run tiles`);
// the shell builds its tile in the section of its `group` (main.js) and draws that picture.
import { isOn } from './release.js';
import { meta as bubbels } from '../games/bubbels/meta.js';
import { meta as dogudoku } from '../games/dogudoku/meta.js';
import { meta as picturedoku } from '../games/picturedoku/meta.js';
import { meta as memory } from '../games/memory/meta.js';
import { meta as legpuzzel } from '../games/legpuzzel/meta.js';
import { meta as schuif } from '../games/schuif/meta.js';
import { meta as stapeltjes } from '../games/stapeltjes/meta.js';
import { meta as verschillen } from '../games/verschillen/meta.js';
import { meta as verstop } from '../games/verstop/meta.js';
import { meta as treintje } from '../games/treintje/meta.js';
import { meta as codeer } from '../games/codeer/meta.js';
import { meta as puntjes } from '../games/puntjes/meta.js';
import { meta as elastiek } from '../games/elastiek/meta.js';
import { meta as vier } from '../games/vier/meta.js';
import { meta as dammen } from '../games/dammen/meta.js';
import { meta as baghchal } from '../games/baghchal/meta.js';
import { meta as kamertje } from '../games/kamertje/meta.js';
import { meta as schaak } from '../games/schaak/meta.js';
import { meta as ganzen } from '../games/ganzen/meta.js';
import { meta as pachisi } from '../games/pachisi/meta.js';
import { meta as kwartet } from '../games/kwartet/meta.js';
import { meta as slang } from '../games/slang/meta.js';
import { meta as kleuren } from '../games/kleuren/meta.js';
import { meta as tekenen } from '../games/tekenen/meta.js';
import { meta as tekenles } from '../games/tekenles/meta.js';
import { meta as aankleden } from '../games/aankleden/meta.js';
import { meta as tuintje } from '../games/tuintje/meta.js';
import { meta as speelplek } from '../games/speelplek/meta.js';
import { meta as rusttafel } from '../games/rusttafel/meta.js';
import { meta as klok } from '../games/klok/meta.js';
import { meta as letters } from '../games/letters/meta.js';
import { meta as kangoeroe } from '../games/kangoeroe/meta.js';
import { meta as tafels } from '../games/tafels/meta.js';
import { meta as keuken } from '../games/keuken/meta.js';
import { meta as winkel } from '../games/winkel/meta.js';
import { meta as kermis } from '../games/kermis/meta.js';
import { meta as doolhof } from '../games/doolhof/meta.js';
import { meta as kaart } from '../games/kaart/meta.js';
import { meta as kralen } from '../games/kralen/meta.js';
import { meta as gevoelens } from '../games/gevoelens/meta.js';
import { meta as planeten } from '../games/planeten/meta.js';
import { meta as verhalen } from '../games/verhalen/meta.js';
import { meta as weetjes } from '../games/weetjes/meta.js';
import { meta as uitleg } from '../games/uitleg/meta.js';
import { meta as verf } from '../games/verf/meta.js';
import { meta as woordzoeker } from '../games/woordzoeker/meta.js';
import { meta as zweeds } from '../games/zweeds/meta.js';
import { meta as sps } from '../games/sps/meta.js';
import { meta as mollen } from '../games/mollen/meta.js';
import { meta as groei } from '../games/groei/meta.js';
import { meta as blokken } from '../games/blokken/meta.js';
import { meta as glijhockey } from '../games/glijhockey/meta.js';
import { meta as flipperkast } from '../games/flipperkast/meta.js';
import { meta as piano } from '../games/piano/meta.js';
import { meta as xylofoon } from '../games/xylofoon/meta.js';
import { meta as drums } from '../games/drums/meta.js';
import { meta as papegaai } from '../games/papegaai/meta.js';
import { meta as lachspiegel } from '../games/lachspiegel/meta.js';
import { meta as disco } from '../games/disco/meta.js';
import { meta as dj } from '../games/dj/meta.js';
import { meta as afval } from '../games/afval/meta.js';
import { meta as voeren } from '../games/voeren/meta.js';
import { meta as eieren } from '../games/eieren/meta.js';
import { meta as reis } from '../games/reis/meta.js';
import { meta as moestuin } from '../games/moestuin/meta.js';
import { meta as trekker } from '../games/trekker/meta.js';
import { meta as wiebijwie } from '../games/wiebijwie/meta.js';
import { meta as geluiden } from '../games/geluiden/meta.js';
import { meta as schenken } from '../games/schenken/meta.js';
import { meta as beweeg } from '../games/beweeg/meta.js';
import { meta as kleurvanger } from '../games/kleurvanger/meta.js';

// The sections of the home screen, in order: by audience (Bazibo 2.0, v2-proposal.md, phase 2):
// Leren first for the teachers, then Puzzels, Bordspellen, Creatief, Actie. A game picks one with
// `group` in its meta.js; within a section the tiles follow the order of GAMES. Each group has its
// colour in style.css (--bz-<id>-acc, -tint, -ink).
export const GROUPS = [
  { id: 'learning', titleKey: 'home.group.learning' },
  // Boekenplank: reading, its own section on Mark's mail of 10 Dec 2026 ("ik denk dat we dit willen
  // uitwerken in een aparte sectie? Boekenplank? Bibliotheek?"). It wears the brand's purple (style.css)
  // and a mark of three books (main.js), not a scrap of the logo's ring (design/brand/). Verhalen's books and
  // Dierenweetjes sit here, so while both their release flags are off the section is not there at all.
  { id: 'books', titleKey: 'home.group.books' },
  { id: 'puzzles', titleKey: 'home.group.puzzles' },
  { id: 'board', titleKey: 'home.group.board' },
  { id: 'creative', titleKey: 'home.group.creative' },
  { id: 'action', titleKey: 'home.group.action' },
];
// The word games: their content is Dutch or English words, so while the app speaks German they
// have no tile (step 1 of German; they come back with German words in step 2,
// docs/reference/i18n-de.md#the-word-games-in-step-1). Slangetje's letter levels and Egeltje's word
// rounds are hidden inside those games the same way (`hiddenForLang` there too).
export const WORD_GAMES = Object.freeze(['letters', 'woordzoeker', 'zweeds']);
/** The word games and parts that have German words (#261): shown in German while the shared release flag
 *  `woorden-de` is on. The rest wait (docs/reference/i18n-de.md). */
export const DE_WORDS_READY = Object.freeze(['woordzoeker']);
/** The word games and parts that get German words from our own German lexicon (games/letters/lexicon-de.js,
 *  docs/reference/words-de.md): shown in German while the shared release flag `woorden-de-2` is on. */
export const DE_WORDS_READY_2 = Object.freeze(['letters', 'zweeds', 'slang-letters', 'doolhof-word']);
/** The word games and parts that get French words from our own French lexicon (games/letters/lexicon-fr.js,
 *  docs/reference/words-fr.md): shown in French while the shared release flag `woorden-fr` is on. */
export const FR_WORDS_READY = Object.freeze(['letters', 'woordzoeker', 'zweeds', 'slang-letters', 'doolhof-word']);
/** The languages whose word games wait for their own words: German (step 2 under way, DE_WORDS_READY), French and
 *  Spanish (no word lists yet, docs/reference/i18n-fr-es.md), Czech, Swedish and Turkish (no lexicon: a child learning
 *  to read would learn Dutch or English spelling; docs/reference/i18n-cs-sv-tr.md). */
export const NO_WORDS_LANGS = Object.freeze(['de', 'fr', 'es', 'cs', 'sv', 'tr', 'uk']);
/** Whether game `id` (or a word part `<id>-<part>`) waits for its words in language `lang` (`on`: the release flags). */
export const hiddenForLang = (id, lang, on = isOn) =>
  NO_WORDS_LANGS.includes(lang) &&
  (WORD_GAMES.includes(id) || ['slang-letters', 'doolhof-word'].includes(id)) &&
  !(lang === 'de' && ((DE_WORDS_READY.includes(id) && on('woorden-de')) || (DE_WORDS_READY_2.includes(id) && on('woorden-de-2')))) &&
  !(lang === 'fr' && FR_WORDS_READY.includes(id) && on('woorden-fr'));

// A game for the website only (meta.js `webOnly`: Lachspiegel, whose camera text in the iOS app needs a store
// release first, #371) has no tile and no way in inside the apps, whatever its release flag says. `app`:
// store-links.js inApp(window).
/** Whether game `g` may show where the page runs (the website, or the app when `app`). */
export const shownHere = (g, app) => !(g?.webOnly === true && app === true);

// Where a game with an unknown `group` lands (with an error in the console), so it never disappears.
export const OTHER_GROUP = Object.freeze({ id: 'other', titleKey: 'home.group.other' });

export const GAMES = [
  { ...bubbels, status: 'ready' },
  { ...dogudoku, status: 'ready' },
  { ...picturedoku, status: 'ready' },
  { ...memory, status: 'ready' },
  { ...stapeltjes, status: 'ready' },
  { ...legpuzzel, status: 'ready' },
  { ...schuif, status: 'ready' },
  { ...verschillen, status: 'ready' },
  { ...verstop, status: 'ready' },
  { ...treintje, status: 'ready' },
  { ...mollen, status: 'ready' },
  { ...groei, status: 'ready' },
  { ...schenken, status: 'ready' },
  { ...woordzoeker, status: 'ready' },
  { ...zweeds, status: 'ready' },
  { ...vier, status: 'ready' },
  { ...dammen, status: 'ready' },
  { ...baghchal, status: 'ready' },
  { ...kamertje, status: 'ready' },
  { ...schaak, status: 'ready' },
  { ...ganzen, status: 'ready' },
  { ...pachisi, status: 'ready' },
  { ...kwartet, status: 'ready' },
  { ...sps, status: 'ready' },
  { ...slang, status: 'ready' },
  { ...blokken, status: 'ready' },
  { ...glijhockey, status: 'ready' },
  { ...flipperkast, status: 'ready' },
  { ...beweeg, status: 'ready' },
  { ...kleurvanger, status: 'ready' },
  { ...kleuren, status: 'ready' },
  { ...tekenen, status: 'ready' },
  { ...tekenles, status: 'ready' },
  { ...verf, status: 'ready' },
  { ...aankleden, status: 'ready' },
  { ...tuintje, status: 'ready' },
  { ...speelplek, status: 'ready' },
  { ...rusttafel, status: 'ready' },
  { ...piano, status: 'ready' },
  { ...xylofoon, status: 'ready' },
  { ...drums, status: 'ready' },
  { ...papegaai, status: 'ready' },
  { ...lachspiegel, status: 'ready' },
  { ...disco, status: 'ready' },
  { ...dj, status: 'ready' },
  { ...klok, status: 'ready' },
  { ...letters, status: 'ready' },
  { ...doolhof, status: 'ready' },
  { ...codeer, status: 'ready' },
  { ...puntjes, status: 'ready' },
  { ...kangoeroe, status: 'ready' },
  { ...tafels, status: 'ready' },
  { ...keuken, status: 'ready' },
  { ...afval, status: 'ready' },
  { ...voeren, status: 'ready' },
  { ...eieren, status: 'ready' },
  { ...reis, status: 'ready' },
  { ...moestuin, status: 'ready' },
  { ...trekker, status: 'ready' },
  { ...wiebijwie, status: 'ready' },
  { ...geluiden, status: 'ready' },
  { ...winkel, status: 'ready' },
  { ...kermis, status: 'ready' },
  { ...kaart, status: 'ready' },
  { ...kralen, status: 'ready' },
  { ...elastiek, status: 'ready' },
  { ...gevoelens, status: 'ready' },
  { ...planeten, status: 'ready' },
  { ...verhalen, status: 'ready' },
  { ...weetjes, status: 'ready' },
  { ...uitleg, status: 'ready' },
];
