// The home tiles' pictures as one small module (web/js/tile-art.js), so the home screen can show
// every tile with its picture without loading 44 games' art modules first (Mark, 7 Dec 2026: "de
// pagina laadt nu wel iets langzamer ... we laden veel js files"). Each picture is made by the
// game's own art code (the same function main.js called before), so the art stays the game's;
// `npm test` (tests/tile-art.test.js) fails when web/js/tile-art.js differs from what this writes.
// Run after changing a tile's art: `npm run tiles`, then `npm run stamp`.
// Not here: Bubbels (a canvas drawn by the shell's bubble-art.js) and Tekenen (a canvas drawn by its
// own renderer, web/games/tekenen/tile.js): both are drawn in the page as before.
import { writeFileSync } from 'node:fs';
import { RELEASE, useFlags } from '../web/js/release.js';
import { fileURLToPath } from 'node:url';
import { dogSvg } from '../web/games/dogudoku/art.js';
import { pictureSvg } from '../web/games/picturedoku/art.js';
import { tokenSvg } from '../web/games/vier/art.js';
import { tileSvg as memory } from '../web/games/memory/art.js';
import { tileSvg as legpuzzel } from '../web/games/legpuzzel/art.js';
import { tileSvg as schuif } from '../web/games/schuif/art.js';
import { tileSvg as stapeltjes } from '../web/games/stapeltjes/art.js';
import { tileSvg as verschillen } from '../web/games/verschillen/art.js';
import { tileSvg as dammen } from '../web/games/dammen/art.js';
import { tileSvg as baghchal } from '../web/games/baghchal/art.js';
import { tileSvg as kamertje } from '../web/games/kamertje/art.js';
import { tileSvg as lachspiegel } from '../web/games/lachspiegel/art.js';
import { tileSvg as schaak } from '../web/games/schaak/art.js';
import { tileSvg as ganzen } from '../web/games/ganzen/art.js';
import { tileSvg as pachisi } from '../web/games/pachisi/ludo-art.js'; // Ludo is the tile (Pachisi is its second mode)
import { tileSvg as kwartet } from '../web/games/kwartet/art.js';
import { snakeSvg } from '../web/games/slang/art.js';
import { tileMandalaSvg } from '../web/games/kleuren/tile.js';
import { tileSvg as aankleden } from '../web/games/aankleden/art.js';
import { tileSvg as tuintje } from '../web/games/tuintje/art.js';
import { tileSvg as speelplek } from '../web/games/speelplek/art.js';
import { tileSvg as rusttafel } from '../web/games/rusttafel/art.js';
import { tileSvg as klok } from '../web/games/klok/art.js';
import { tileSvg as letters } from '../web/games/letters/art.js';
import { tileSvg as verstop } from '../web/games/verstop/art.js';
import { tileSvg as treintje } from '../web/games/treintje/art.js';
import { tileSvg as codeer } from '../web/games/codeer/art.js';
import { tileSvg as puntjes } from '../web/games/puntjes/art.js';
import { tileSvg as elastiek } from '../web/games/elastiek/art.js';
import { tileSvg as blokken } from '../web/games/blokken/art.js';
import { tileSvg as glijhockey } from '../web/games/glijhockey/art.js';
import { tileSvg as flipperkast } from '../web/games/flipperkast/art.js';
import { tileSvg as mollen } from '../web/games/mollen/art.js';
import { tileSvg as groei } from '../web/games/groei/art.js';
import { tileSvg as sps } from '../web/games/sps/art.js';
import { tileSvg as verf } from '../web/games/verf/art.js';
import { tileSvg as kralen } from '../web/games/kralen/art.js';
import { tileSvg as planeten } from '../web/games/planeten/art.js';
import { bookTileSvg } from '../web/games/verhalen/art.js';
import { tileSvg as weetjes } from '../web/games/weetjes/art.js';
import { tileSvg as uitleg } from '../web/games/uitleg/art.js';
import { SHELVES as BOOKS } from '../web/games/verhalen/meta.js';
import { tileSvg as woordzoeker } from '../web/games/woordzoeker/art.js';
import { tileSvg as zweeds } from '../web/games/zweeds/art.js';
import { tileSvg as kermis } from '../web/games/kermis/art.js';
import { tileSvg as keuken } from '../web/games/keuken/art.js';
import { tileSvg as kangoeroe } from '../web/games/kangoeroe/art.js';
import { tileSvg as tafels } from '../web/games/tafels/art.js';
import { tileSvg as tekenles } from '../web/games/tekenles/art.js';
import { tileSvg as winkel } from '../web/games/winkel/art.js';
import { tileSvg as kaart } from '../web/games/kaart/art.js';
import { tileSvg as doolhof } from '../web/games/doolhof/art.js';
import { tileSvg as piano } from '../web/games/piano/art.js';
import { tileSvg as xylofoon } from '../web/games/xylofoon/art.js';
import { tileSvg as drums } from '../web/games/drums/art.js';
import { tileSvg as papegaai } from '../web/games/papegaai/art.js';
import { tileSvg as disco } from '../web/games/disco/art.js';
import { tileSvg as dj } from '../web/games/dj/art.js';
import { tileSvg as afval } from '../web/games/afval/art.js';
import { tileSvg as voeren } from '../web/games/voeren/art.js';
import { tileSvg as eieren } from '../web/games/eieren/art.js';
import { tileSvg as moestuin } from '../web/games/moestuin/art.js';
import { tileSvg as trekker } from '../web/games/trekker/art.js';
import { tileSvg as reis } from '../web/games/reis/art.js';
import { tileSvg as wiebijwie } from '../web/games/wiebijwie/art.js';
import { tileSvg as geluiden } from '../web/games/geluiden/art.js';
import { tileSvg as gevoelens } from '../web/games/gevoelens/art.js';
import { tileSvg as schenken } from '../web/games/schenken/art.js';
import { tileSvg as beweeg } from '../web/games/beweeg/art.js';
import { tileSvg as kleurvanger } from '../web/games/kleurvanger/art.js';

/**
 * Every tile's picture, by game id: the markup that goes into its `.tile-art`. Drawn with 'kunst-polish' off: the
 * home tiles are not part of the art polish (docs/design/art-audit.md), so they stay as they are whether the flag is
 * true, 'test' or false after a kill (a kill must never make web/js/tile-art.js stale and fail its npm test). Drawn with
 * 'klok-kunst' on: Klok kijken's tile is the redrawn alarm clock since that flag went live (Mark's mail of 17 Dec 2026,
 * "mag live"), and stays so after a kill for the same reason.
 */
export function tilePictures() {
  useFlags({ ...RELEASE, 'kunst-polish': false, 'klok-kunst': true });
  try {
    return drawTilePictures();
  } finally {
    useFlags(null);
  }
}

function drawTilePictures() {
  // Dogudoku: a little 3x3 garden with three puppies, from the game's own pictures
  const garden = new Array(9).fill('');
  garden[2] = dogSvg(0);
  garden[3] = dogSvg(3);
  garden[7] = dogSvg(4);
  // Vier op een rij: a little board with three tokens in a slanting row
  const board = new Array(12).fill('');
  board[9] = tokenSvg('pup');
  board[6] = tokenSvg('pup');
  board[3] = tokenSvg('pup');
  board[10] = tokenSvg('bubble');
  board[11] = tokenSvg('bubble');
  board[7] = tokenSvg('bubble');
  return {
    dogudoku: `<span class="mini-board">${garden.map((s) => `<span>${s}</span>`).join('')}</span>`,
    // Picturedoku: a little 2x2 sudoku with four of the game's pictures
    picturedoku: `<span class="mini-sudoku">${[1, 2, 3, 4].map((v) => `<span>${pictureSvg(v)}</span>`).join('')}</span>`,
    vier: `<span class="mini-vier-tile">${board.map((s) => `<span>${s}</span>`).join('')}</span>`,
    memory: memory(),
    legpuzzel: legpuzzel(),
    schuif: schuif(),
    stapeltjes: stapeltjes(),
    verschillen: verschillen(),
    dammen: dammen(),
    baghchal: baghchal(),
    kamertje: kamertje(),
    lachspiegel: lachspiegel(),
    schaak: schaak(),
    ganzen: ganzen(),
    pachisi: pachisi(),
    kwartet: kwartet(),
    slang: snakeSvg(),
    kleuren: tileMandalaSvg(),
    aankleden: aankleden(),
    tuintje: tuintje(),
    speelplek: speelplek(),
    rusttafel: rusttafel(),
    klok: klok(),
    letters: letters(),
    verstop: verstop(),
    treintje: treintje(),
    codeer: codeer(),
    puntjes: puntjes(),
    elastiek: elastiek(),
    blokken: blokken(),
    glijhockey: glijhockey(),
    flipperkast: flipperkast(),
    mollen: mollen(),
    groei: groei(),
    sps: sps(),
    verf: verf(),
    kralen: kralen(),
    planeten: planeten(),
    weetjes: weetjes(),
    uitleg: uitleg(),
    // Verhalen has no tile of its own: a book per collection on the Boekenplank (main.js buildTiles), `verhalen-<book>`
    ...Object.fromEntries(BOOKS.map((sh) => [`verhalen-${sh.id}`, bookTileSvg(sh)])),
    woordzoeker: woordzoeker(),
    zweeds: zweeds(),
    kermis: kermis(),
    keuken: keuken(),
    kangoeroe: kangoeroe(),
    tafels: tafels(),
    tekenles: tekenles(),
    winkel: winkel(),
    kaart: kaart(),
    doolhof: doolhof(),
    piano: piano(),
    xylofoon: xylofoon(),
    drums: drums(),
    papegaai: papegaai(),
    disco: disco(),
    dj: dj(),
    afval: afval(),
    voeren: voeren(),
    eieren: eieren(),
    moestuin: moestuin(),
    trekker: trekker(),
    reis: reis(),
    wiebijwie: wiebijwie(),
    geluiden: geluiden(),
    gevoelens: gevoelens(),
    schenken: schenken(),
    beweeg: beweeg(),
    kleurvanger: kleurvanger(),
  };
}

export function tileArtModule() {
  const pics = tilePictures();
  // a book of the Boekenplank is `verhalen-<book>`: quoted, as no plain name holds a dash
  const lines = Object.entries(pics).map(([id, svg]) => `  ${/^\w+$/.test(id) ? id : JSON.stringify(id)}: ${JSON.stringify(svg)},`);
  return `// GENERATED by tools/gen-tile-art.mjs (\`npm run tiles\`) from each game's own tile art: do not edit.
// The home tiles' pictures, so the home screen needs none of the games' code (main.js drawTiles).
export const TILE_ART = Object.freeze({
${lines.join('\n')}
});
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = new URL('../web/js/tile-art.js', import.meta.url);
  writeFileSync(out, tileArtModule());
  console.log(`wrote ${fileURLToPath(out)}`);
}
