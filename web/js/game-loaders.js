// How each game's code is loaded: on demand, when its tile is tapped, or at idle once the home screen
// is up (main.js `loadGame`), never all of it before the first tile (Mark, 7 Dec 2026: "de pagina
// laadt nu wel iets langzamer ... we laden veel js files. wachten we daar op?"). A game's strings
// (web/games/<id>/strings.js) and its meta.js stay in the first load: the tile's name and section
// need them. Adding a game: one line here, with its meta in games.js and its art in tools/gen-tile-art.mjs.
// The service worker still caches every file (sw.js ASSETS), so after the first visit all of it works offline.
export const LOADERS = Object.freeze({
  bubbels: () => import('../games/bubbels/bubbels.js').then((m) => m.createBubbels),
  dogudoku: () => import('../games/dogudoku/dogudoku.js').then((m) => m.createDogudoku),
  picturedoku: () => import('../games/picturedoku/picturedoku.js').then((m) => m.createPicturedoku),
  memory: () => import('../games/memory/memory.js').then((m) => m.createMemory),
  legpuzzel: () => import('../games/legpuzzel/legpuzzel.js').then((m) => m.createLegpuzzel),
  schuif: () => import('../games/schuif/schuif.js').then((m) => m.createSchuif),
  stapeltjes: () => import('../games/stapeltjes/stapeltjes.js').then((m) => m.createStapeltjes),
  verschillen: () => import('../games/verschillen/verschillen.js').then((m) => m.createVerschillen),
  vier: () => import('../games/vier/vier.js').then((m) => m.createVier),
  dammen: () => import('../games/dammen/dammen.js').then((m) => m.createDammen),
  baghchal: () => import('../games/baghchal/baghchal.js').then((m) => m.createBaghchal),
  kamertje: () => import('../games/kamertje/kamertje.js').then((m) => m.createKamertje),
  schaak: () => import('../games/schaak/schaak.js').then((m) => m.createSchaak),
  ganzen: () => import('../games/ganzen/ganzen.js').then((m) => m.createGanzen),
  pachisi: () => import('../games/pachisi/pachisi.js').then((m) => m.createPachisi),
  kwartet: () => import('../games/kwartet/kwartet.js').then((m) => m.createKwartet),
  slang: () => import('../games/slang/slang.js').then((m) => m.createSlang),
  kleuren: () => import('../games/kleuren/kleuren.js').then((m) => m.createKleuren),
  tekenen: () => import('../games/tekenen/tekenen.js').then((m) => m.createTekenen),
  tekenles: () => import('../games/tekenles/tekenles.js').then((m) => m.createTekenles),
  klok: () => import('../games/klok/klok.js').then((m) => m.createKlok),
  letters: () => import('../games/letters/letters.js').then((m) => m.createLetters),
  verstop: () => import('../games/verstop/verstop.js').then((m) => m.createVerstop),
  treintje: () => import('../games/treintje/treintje.js').then((m) => m.createTreintje),
  codeer: () => import('../games/codeer/codeer.js').then((m) => m.createCodeer),
  puntjes: () => import('../games/puntjes/puntjes.js').then((m) => m.createPuntjes),
  elastiek: () => import('../games/elastiek/elastiek.js').then((m) => m.createElastiek),
  blokken: () => import('../games/blokken/blokken.js').then((m) => m.createBlokken),
  glijhockey: () => import('../games/glijhockey/glijhockey.js').then((m) => m.createGlijhockey),
  flipperkast: () => import('../games/flipperkast/flipperkast.js').then((m) => m.createFlipperkast),
  mollen: () => import('../games/mollen/mollen.js').then((m) => m.createMollen),
  groei: () => import('../games/groei/groei.js').then((m) => m.createGroei),
  sps: () => import('../games/sps/sps.js').then((m) => m.createSps),
  verf: () => import('../games/verf/verf.js').then((m) => m.createVerf),
  kralen: () => import('../games/kralen/kralen.js').then((m) => m.createKralen),
  planeten: () => import('../games/planeten/planeten.js').then((m) => m.createPlaneten),
  verhalen: () => import('../games/verhalen/verhalen.js').then((m) => m.createVerhalen),
  weetjes: () => import('../games/weetjes/weetjes.js').then((m) => m.createWeetjes),
  uitleg: () => import('../games/uitleg/uitleg.js').then((m) => m.createUitleg),
  woordzoeker: () => import('../games/woordzoeker/woordzoeker.js').then((m) => m.createWoordzoeker),
  aankleden: () => import('../games/aankleden/aankleden.js').then((m) => m.createAankleden),
  tuintje: () => import('../games/tuintje/tuintje.js').then((m) => m.createTuintje),
  speelplek: () => import('../games/speelplek/speelplek.js').then((m) => m.createSpeelplek),
  rusttafel: () => import('../games/rusttafel/rusttafel.js').then((m) => m.createRusttafel),
  zweeds: () => import('../games/zweeds/zweeds.js').then((m) => m.createZweeds),
  kermis: () => import('../games/kermis/kermis.js').then((m) => m.createKermis),
  keuken: () => import('../games/keuken/keuken.js').then((m) => m.createKeuken),
  kangoeroe: () => import('../games/kangoeroe/kangoeroe.js').then((m) => m.createKangoeroe),
  tafels: () => import('../games/tafels/tafels.js').then((m) => m.createTafels),
  winkel: () => import('../games/winkel/winkel.js').then((m) => m.createWinkel),
  kaart: () => import('../games/kaart/kaart.js').then((m) => m.createKaart),
  doolhof: () => import('../games/doolhof/doolhof.js').then((m) => m.createDoolhof),
  piano: () => import('../games/piano/piano.js').then((m) => m.createPiano),
  xylofoon: () => import('../games/xylofoon/xylofoon.js').then((m) => m.createXylofoon),
  drums: () => import('../games/drums/drums.js').then((m) => m.createDrums),
  papegaai: () => import('../games/papegaai/papegaai.js').then((m) => m.createPapegaai),
  lachspiegel: () => import('../games/lachspiegel/lachspiegel.js').then((m) => m.createLachspiegel),
  disco: () => import('../games/disco/disco.js').then((m) => m.createDisco),
  dj: () => import('../games/dj/dj.js').then((m) => m.createDj),
  afval: () => import('../games/afval/afval.js').then((m) => m.createAfval),
  voeren: () => import('../games/voeren/voeren.js').then((m) => m.createVoeren),
  eieren: () => import('../games/eieren/eieren.js').then((m) => m.createEieren),
  reis: () => import('../games/reis/reis.js').then((m) => m.createReis),
  moestuin: () => import('../games/moestuin/moestuin.js').then((m) => m.createMoestuin),
  trekker: () => import('../games/trekker/trekker.js').then((m) => m.createTrekker),
  wiebijwie: () => import('../games/wiebijwie/wiebijwie.js').then((m) => m.createWiebijwie),
  geluiden: () => import('../games/geluiden/geluiden.js').then((m) => m.createGeluiden),
  gevoelens: () => import('../games/gevoelens/gevoelens.js').then((m) => m.createGevoelens),
  schenken: () => import('../games/schenken/schenken.js').then((m) => m.createSchenken),
  beweeg: () => import('../games/beweeg/beweeg.js').then((m) => m.createBeweeg),
  kleurvanger: () => import('../games/kleurvanger/kleurvanger.js').then((m) => m.createKleurvanger),
});

// A piece of code that did not come (issue #221): a browser cancelled the request (Chromium, a module
// served by the service worker: net::ERR_ABORTED, #245) or the connection dropped. The same words as
// js/herstart.js's (tests/herstart.test.js keeps the two equal).
const LOAD_FAILURE = /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|ChunkLoadError|Loading chunk [^ ]+ failed|Failed to load module script/i;

/** Whether an error says that a piece of code did not load (and not that it loaded and broke). */
export function isLoadFailure(err) {
  if (!err) return false;
  if (err.name === 'ChunkLoadError') return true;
  return LOAD_FAILURE.test(typeof err === 'string' ? err : String(err.message || ''));
}

/**
 * Load a game's code (`load`: its LOADERS entry); with `retry` (the release flag herstart-vangnet)
 * a load that did not come is asked once more at once, before anyone sees a card. Today's browsers
 * fetch a failed module again on a new import (Chromium and Firefox, checked 10 Dec 2026), so this
 * helps without a reload; an error of the code itself is never retried.
 */
export function loadCode(load, retry) {
  return load().catch((err) => (retry && isLoadFailure(err) ? load() : Promise.reject(err)));
}
