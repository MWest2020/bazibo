// Verhaalreis as a picture book (Mark's mail of 28 Dec 2026, 09:30: "pages with per page some story and a question.
// What time is it in the picture, how many x. Spell y or seek z"; release flag 'reis-boek'; docs/plans/
// verhaalreis-boek-2026-12.md). Pure: the books, their pages and the questions about each page's picture, seeded.
// Each page is a painted background (web/games/reis/boek/<img>.webp, generated with agy, prompts in tools/reis-boek-prompts.txt)
// with everything a question is about drawn over it in code (boek-ui.js): the things to count, the clock, the hidden
// wolf, the coins. The scene's coordinates are 1000 by 750.
import { randomTime, answerOptions, sameFace } from '../klok/time.js';
import { rng, nearOptions } from './rules.js';

export const BOOK_IDS = Object.freeze(['geitjes', 'bonen', 'biggetjes', 'rodekip']);
/** A book with a release flag of its own is on the shelf only while that flag is on (web/js/release.js): the two
 *  books of 'reis-boek-2' (Mark's mail of 28 Dec 2026, 19:24: "Also, more stories would be fucking awesome."). */
export const BOOK_FLAGS = Object.freeze({ biggetjes: 'reis-boek-2', rodekip: 'reis-boek-2' });
export const BOOK_TIERS = Object.freeze(['t1', 't2', 't3']);
/** Languages with words to spell (the word games' rule): elsewhere a spelling page asks its `alt` question. */
export const SPELL_LANGS = Object.freeze(['nl', 'en']);
/** Coins drawn in the pictures (plain discs with their value: never a real coin's design). */
export const COINS = Object.freeze([1, 2]); // the euro coins a child knows; a 5 is a note, never a coin

const area = (x, y, w, h) => Object.freeze([x, y, w, h]);
/** A place to look: its box (the button) and where the one who hides looks out: over the top edge at (px, py)
 *  ('top', by default the middle of the box's top), past its left or right edge, sitting under it ('under': the
 *  feet on px, py), inside it, its door open ('in': px, py the foot of the opening) or in a bed ('bed': the chin at
 *  the quilt's edge px, py). `puff`: the edge is a cloud
 *  without an outline, so a little outlined cloud is drawn in front of the one who hides. */
const spot = (id, x, y, w, h, peek = null, puff = false, hole = null) => {
  const pk = peek || [x + w / 2, y, 'top'];
  // the button is the place and the face that looks out of it: a tap on the one who hides is a tap on the place
  const face =
    pk[2] === 'top' ? [pk[0] - 100, pk[1] - 95, 200, 100] : pk[2] === 'right' ? [pk[0], pk[1] - 75, 75, 150] : pk[2] === 'left' ? [pk[0] - 75, pk[1] - 75, 75, 150] : [pk[0] - 50, pk[1] - 100, 100, 100]; // 'under' (sitting on px, py) and 'in' (px, py the middle of the opening's foot)
  const x0 = Math.max(0, Math.min(x, face[0]));
  const y0 = Math.max(0, Math.min(y, face[1]));
  const x1 = Math.min(1000, Math.max(x + w, face[0] + face[2]));
  const y1 = Math.min(750, Math.max(y + h, face[1] + face[3]));
  // `hole`: for 'in', the door of the thing as it is painted ([x, y, w, h]): it stands open on exactly that opening,
  // never a bigger one (Mark, 28 Dec 2026: "the inside of the closet is bigger than the outside")
  return Object.freeze({ id, box: Object.freeze([x0, y0, x1 - x0, y1 - y0]), peek: Object.freeze(pk), puff, ...(hole ? { hole: Object.freeze(hole) } : {}) });
};
/** Count `thing`s (min..max) laid out in `box`. */
const tel = (thing, min, max, box) => ({ kind: 'tel', thing, min, max, box });
/** Two kinds of things, each counted, together: a sum from the picture. */
const som = (things, a, b, box) => ({ kind: 'som', things, a, b, box });
/** `total` of them in the story, `min`..`max` of them in the picture: how many are not there (a take-away from the picture). */
const rest = (thing, total, min, max, box) => ({ kind: 'rest', thing, total, min, max, box });
/** `min`..`max` `thing`s in the picture, each gets or gives `times` of something the question names ({c}): so many times so many. */
const keer = (thing, min, max, times, box) => ({ kind: 'keer', thing, min, max, times, box });
/** `thing`s in rows (rows x cols): a multiplication from the picture. */
const rijen = (thing, rows, cols, box) => ({ kind: 'rijen', thing, rows, cols, box });
/** The clock of the page's picture (SCENES): Klok kijken's tier ('t1' whole hours, 't2' half, 't4' five minutes). */
const klok = (tier) => ({ kind: 'klok', tier, at: Object.freeze([0, 0, 0]) });
/** Find `who` hidden at one of the `spots` (tap it in the picture, or its named button). */
const zoek = (who, spots) => ({ kind: 'zoek', who, spots });
/** Which of the `spots` is the highest (fixed in the picture: the answer `answer`). */
const hoogst = (spots, ans) => ({ kind: 'hoogst', spots, answer: ans });
/** The first letter of `word` (a key reis.boek.word.<word>), three letters to choose from. */
const letter = (word, alt) => ({ kind: 'letter', word, alt });
/** Spell `word` with letter tiles (its letters and two more). */
const spel = (word, alt) => ({ kind: 'spel', word, alt });
/** Coins in `box` (values from `coins`, `n` of them): how many euro together. */
const geld = (coins, min, max, box) => ({ kind: 'geld', coins, min, max, box });
/** A ruler along `box` with ticks of `step` metres: how high is Punt (at tick k of min..max). A page says who or what
 *  is measured with `climb`: Punt on the beanstalk (none), the wolf on a ladder ('ladder', its rungs the ruler's marks;
 *  `ladder`: [x at the ground, x at the top, y of the top])
 *  or the wheat that grows ('graan'). */
const meten = (step, min, max, box, unit = null) => ({ kind: 'meten', step, min, max, box, ...(unit ? { unit } : {}) }); // `unit` 'cm': the marks are centimetres (the wheat), else metres
/**
 * A page: its picture, its question per age, and what the picture needs to know to draw things where they belong:
 * `cast` (who stands where: 'who@x,y', the point their feet touch), `floor` (the y of the surface the counted things
 * stand on: a table top, the earth of the flower box; the front row stands on it, a row behind a little further back),
 * `perch` (the birds sit: in a tree), `hide` (the counted kids are hiding: they look out of the picture's hiding places instead of standing in a row),
 * `castBy` (who is there besides, per age: the story's own people when that age counts something else). A question
 * may carry a `key` of its own: the words of another page (the oldest count mother's coins on the last page).
 */
const page = (img, q, extra = {}) => Object.freeze({ img, q: Object.freeze(q), ...extra });
// `key`: the number of the page's words (reis.boek.<book>.p<key>): since the round of 28 Dec 2026 a book has fewer
// pages than it has words for ("een paar pagina's": each page stronger); the words of the pages left out stay in
// strings-boek.js and in the voice packs, so a page can come back without a new recording.

// ---------- De wolf en de zeven geitjes (Grimm, public domain; our own gentle retelling, with the whole ending) ----------
const GRASS = area(300, 545, 660, 190);
const CROWN = area(110, 130, 300, 190); // the apple tree's crown
const LAWN = area(40, 655, 330, 85);
const OUT = area(690, 545, 300, 195); // beside the sleeping wolf
const DANCE = area(200, 585, 500, 160); // in front of the house, left of the well
const HIDE = area(170, 610, 460, 130);
const SEVEN = (y) => ['geitje0@300', 'geitje1@395', 'geitje2@490', 'geitje3@585', 'geitje4@680', 'geitje5@775', 'geitje6@870'].map((c) => `${c},${y}`);
const GEITJES = Object.freeze([
  // the story says seven kids, so the picture has seven at every age: the youngest count the hens
  page('g-meadow', { t1: tel('kip', 2, 6, GRASS), t2: som(['geitje', 'kip'], [7, 7], [2, 5], area(250, 520, 730, 215)), t3: rijen('kip', [2, 3], [3, 6], GRASS) }, { key: 1, cast: ['moeder@150,705'], castBy: { t1: SEVEN(532), t3: SEVEN(532) } }),
  page('g-room', { t1: klok('t1'), t2: klok('t2'), t3: klok('t4') }, { key: 2, clock: true, cast: ['geitje0@372,722', 'moeder@505,728', 'geitje3@650,726'] }),
  page('g-door', { t1: zoek('wolf', 3), t2: zoek('wolf', 4), t3: zoek('wolf', 4) }, { key: 3 }),
  page('g-window', { t1: tel('bloem', 2, 6, area(255, 385, 500, 110)), t2: tel('bloem', 5, 8, area(250, 330, 510, 165)), t3: rijen('bloem', [2, 2], [3, 5], area(250, 330, 510, 165)) }, { key: 4, floor: 512, cast: ['wolfraam@118,748'] }),
  page('g-kitchen', { t1: letter('deur', tel('ei', 2, 4, area(545, 395, 330, 60))), t2: spel('meel', tel('ei', 3, 6, area(545, 395, 330, 60))), t3: spel('wolf', tel('ei', 3, 6, area(545, 395, 330, 60))) }, { key: 5, floor: 472, cast: ['wolfmeel@205,712', 'geitje1@470,722', 'geitje3@590,728'] }),
  page('g-room', { t1: tel('geitje', 2, 4, HIDE), t2: rest('geitje', 7, 2, 4, HIDE), t3: zoek('geitje', 4) }, { key: 6, hide: true, cast: ['wolf@912,748'] }),
  page('g-room', { t1: klok('t1'), t2: klok('t2'), t3: klok('t4') }, { key: 7, clock: true, peek: true, cast: ['wolfdik@480,746'] }),
  page('g-tree', { t1: tel('appel', 2, 6, CROWN), t2: tel('appel', 5, 10, CROWN), t3: rijen('appel', [2, 3], [3, 5], CROWN) }, { key: 8, cast: ['wolfvol@610,690'] }),
  page('g-door', { t1: letter('mand', tel('bloem', 2, 5, LAWN)), t2: spel('mand', tel('bloem', 3, 6, LAWN)), t3: spel('markt', tel('bloem', 4, 7, LAWN)) }, { key: 9, cast: ['geitje6@370,724', 'moederl@620,726'] }),
  page('g-tree', { t1: tel('geitje', 2, 6, OUT), t2: rest('geitje', 6, 1, 5, OUT), t3: keer('geitje', 2, 6, [2, 5], OUT) }, { key: 10, cast: ['appels@260,225', 'moederschaar@560,650', 'wolfopen@480,668'] }),
  page('g-well', { t1: tel('geitje', 7, 7, DANCE), t2: som(['geitje', 'kip'], [7, 7], [2, 4], DANCE), t3: keer('geitje', 7, 7, [2, 5], DANCE) }, { key: 11, cast: ['moeder@100,722', 'wolfput@800,578'] }),
]);

// ---------- Punt en de bonenstaak (the English folk tale, Jack and the Beanstalk, with Punt; our own gentle retelling) ----------
const BED = area(100, 545, 310, 120); // the vegetable bed's earth
const MARKET = area(315, 470, 370, 112);
const SOIL = area(360, 585, 440, 90);
const TOP = area(240, 478, 540, 60); // the kitchen table's top, in front of the basket
const PURSE = area(240, 478, 300, 60);
const NEST = area(690, 626, 250, 100); // the hen's nest on the giant's floor
const BONEN = Object.freeze([
  page('b-garden', { t1: tel('vogel', 2, 6, area(300, 30, 640, 150)), t2: tel('sla', 5, 10, BED), t3: rijen('sla', [2, 2], [3, 5], BED) }, { key: 1, cast: ['koe@825,744', 'punt@500,734', 'moederpunt@625,740'] }),
  page('b-market', { t1: tel('boon', 3, 6, MARKET), t2: tel('boon', 6, 10, MARKET), t3: rijen('boon', [2, 2], [3, 5], MARKET) }, { key: 2, floor: 580, cast: ['koopman@500,472', 'punt@150,735', 'koe@825,744'] }),
  page('b-home', { t1: tel('munt1', 1, 3, PURSE), t2: geld([1, 1, 2], 2, 3, PURSE), t3: geld([1, 1, 2], 3, 4, PURSE) }, { key: 3, floor: 528, cast: ['bonen@690,528', 'puntsip@120,738', 'moederboos@885,742'] }),
  page('b-window', { t1: letter('boon', tel('boon', 2, 5, SOIL)), t2: spel('boon', tel('boon', 3, 8, SOIL)), t3: spel('bonen', tel('boon', 4, 9, SOIL)) }, { key: 4, cast: ['moederraam@292,372'] }),
  page('b-morning', { t1: hoogst(3, 'staak'), t2: tel('vogel', 5, 10, area(50, 30, 480, 210)), t3: rijen('vogel', [2, 2], [3, 5], area(50, 30, 480, 210)) }, { key: 5, cast: ['punt@430,742'] }),
  page('b-climb', { t1: meten(1, 2, 6, area(900, 50, 40, 640)), t2: meten(2, 2, 6, area(900, 50, 40, 640)), t3: meten(5, 3, 9, area(900, 50, 40, 640)) }, { key: 6 }),
  page('b-clouds', { t1: zoek('kip', 3), t2: zoek('kip', 3), t3: zoek('kip', 3) }, { key: 7, cast: ['puntklein@330,712'] }),
  page('b-giantroom', { t1: klok('t1'), t2: klok('t2'), t3: klok('t4') }, { key: 8, clock: true, cast: ['reusslaap@334,593', 'kip@640,744', 'puntklein@760,744'] }),
  page('b-giantroom', { t1: tel('ei', 2, 5, NEST), t2: tel('ei', 5, 9, NEST), t3: rijen('ei', [2, 2], [3, 5], NEST) }, { key: 9, floor: 726, cast: ['reuswakker@334,593', 'nest@815,724', 'puntklein@470,744', 'kip@590,746'] }),
  page('b-waydown', { t1: letter('reus', tel('vogel', 2, 5, area(60, 500, 880, 150))), t2: spel('reus', tel('vogel', 3, 8, area(60, 500, 880, 150))), t3: spel('kasteel', tel('vogel', 4, 10, area(60, 500, 880, 150))) }, { key: 10, cast: ['puntstaak@505,455', 'reus@790,215'] }),
  page('b-home', { t1: tel('ei', 1, 3, TOP), t2: geld([2], 5, 7, TOP), t3: geld([2, 2, 1], 8, 9, TOP) }, { key: 11, floor: 528, cast: ['punt@120,738', 'kip@300,744', 'moederpunt@885,742'] }),
]);

// ---------- De drie biggetjes (Joseph Jacobs, English Fairy Tales, 1890, public domain; our own gentle retelling: ----------
// the wolf blows two houses away and nobody is caught, lands with his tail in the soup and runs off; flag 'reis-boek-2')
const ROADSIDE = area(440, 510, 520, 215); // the meadow right of the path
const STRAW_SKY = area(620, 50, 350, 230); // the empty sky right of the straw house's roof, over the haystack and the bush
const STICK_LAWN = area(50, 585, 450, 145); // the grass left of the house of sticks
const STICK_SKY = area(240, 50, 300, 400); // the air between the wolf and the house of sticks: the straw flies where the wind blows
const BRICK_LAWN = area(300, 616, 640, 122); // the grass in front of and beside the brick house
const LADDER = area(905, 220, 40, 400); // the measuring pole beside the brick house seen from farther away: its foot on the grass where the ladder stands
const MANTEL = area(70, 108, 420, 52); // the shelf over the pigs' fireplace: bowls stand on it (its upper edge is y 163)
const WOOD = area(600, 652, 370, 92); // the floor right of the table: the firewood
const BIGGETJES = Object.freeze([
  page('p-road', { t1: tel('bloem', 3, 6, area(440, 610, 520, 84)), t2: tel('bloem', 6, 10, ROADSIDE), t3: rijen('bloem', [2, 2], [5, 7], ROADSIDE) }, { key: 1, cast: ['big2@295,598', 'big1@188,652', 'big0@82,712'] }),
  page('p-straw', { t1: letter('huis', tel('vogel', 2, 5, STRAW_SKY)), t2: spel('stro', tel('vogel', 3, 8, STRAW_SKY)), t3: spel('huisje', tel('vogel', 4, 9, STRAW_SKY)) }, { key: 2, cast: ['big0@520,660'] }),
  page('p-sticks', { t1: tel('tak', 3, 6, STICK_LAWN), t2: tel('tak', 6, 10, STICK_LAWN), t3: keer('tak', 3, 6, [2, 5], STICK_LAWN) }, { key: 3, cast: ['big1@610,610'] }),
  page('p-brick', { t1: hoogst(3, 'steenhuis'), t2: rest('steen', 10, 3, 7, BRICK_LAWN), t3: rijen('steen', [2, 2], [3, 6], area(300, 612, 470, 126)) }, { key: 4, cast: ['big2@170,690'] }),
  page('p-straw', { t1: zoek('wolf', 3), t2: zoek('wolf', 3), t3: zoek('wolf', 3) }, { key: 5, cast: ['bigraam@508,471'] }), // the little pig is inside: its face at the round window
  page('p-sticks', { t1: tel('strootje', 2, 6, STICK_SKY), t2: tel('strootje', 6, 10, STICK_SKY), t3: rest('strootje', 20, 8, 14, STICK_SKY) }, { key: 6, cast: ['big1@640,612', 'wolfblaast@110,735', 'big0@440,690'] }),
  page('p-inside', { t1: klok('t1'), t2: klok('t2'), t3: klok('t4') }, { key: 7, clock: true, clockAt: Object.freeze([180, 270]), cast: ['big0@250,722', 'big1@400,732', 'big2@882,694'] }), // the third little pig at the door: it goes on the lock
  page('p-roof', { t1: meten(1, 1, 4, LADDER), t2: meten(50, 1, 4, LADDER, 'cm'), t3: meten(60, 2, 4, LADDER, 'cm') }, { key: 8, climb: 'ladder', ladder: Object.freeze([520, 412, 204]) }), // the ladder: its foot on the grass, its top against the chimney ([x at the ground, x at the top, y of the top])
  page('p-inside', { t1: tel('blok', 2, 5, area(600, 664, 370, 76)), t2: som(['blok', 'tak'], [2, 4], [2, 3], WOOD), t3: rijen('blok', [2, 2], [3, 5], WOOD) }, { key: 9, cast: ['pan@281,590', 'big1@60,716', 'big0@135,740', 'big2@455,708'] }),
  page('p-inside', { t1: letter('pan', tel('kom', 2, 5, MANTEL)), t2: spel('soep', tel('kom', 3, 6, MANTEL)), t3: spel('staart', tel('kom', 3, 6, MANTEL)) }, { key: 10, floor: 163, cast: ['wolfpan@281,590', 'big2@470,712', 'big0@612,732', 'big1@762,716'] }),
  page('p-inside', { t1: klok('t1'), t2: klok('t2'), t3: klok('t4') }, { key: 11, clock: true, clockAt: Object.freeze([300, 390]), cast: ['pan@281,590', 'kommen@656,553', 'big2@468,690', 'big0@656,742', 'big1@845,694'] }), // three bowls of soup on the table, one for each little pig
]);

// ---------- De kleine rode kip (the English folk tale The Little Red Hen, public domain; our own retelling with a ----------
// kind ending: whoever lays the table and washes up eats along, and next time everyone helps; flag 'reis-boek-2')
const YARD = area(250, 600, 380, 120); // the sand of the farmyard
const SILL = area(486, 434, 240, 46); // the kitchen window's sill, seen from the yard
const EARTH = area(130, 562, 590, 80); // the field's band of earth
const SEEDS = area(340, 564, 420, 78); // the middle of the field: where the four of them sow
const MILL_GRASS = area(60, 590, 480, 150); // the grass left of the path to the mill
const KITCHEN_TOP = area(350, 516, 320, 52); // the kitchen table's top
const RODEKIP = Object.freeze([
  page('k-yard', { t1: tel('korrel', 3, 6, YARD), t2: tel('korrel', 6, 10, YARD), t3: rest('korrel', 20, 8, 14, YARD) }, { key: 1, cast: ['rodekip@75,705', 'katl@745,655', 'eendl@690,742', 'hondl@895,738'], castBy: { t3: ['graanzak@175,722'] } }),
  page('k-field', { t1: zoek('kat', 3), t2: zoek('kat', 3), t3: zoek('kat', 3) }, { key: 2, cast: ['rodekip@250,640', 'graanzak@150,648', 'eendl@520,742', 'hondl@690,746'] }),
  page('k-field', { t1: meten(1, 2, 5, area(905, 330, 40, 320)), t2: meten(10, 2, 6, area(905, 330, 40, 320), 'cm'), t3: meten(25, 2, 6, area(905, 330, 40, 320), 'cm') }, { key: 3, climb: 'graan', wheat: Object.freeze([70, 770]), cast: ['rodekip@90,742'] }),
  page('k-field', { t1: tel('schoof', 3, 6, EARTH), t2: rest('schoof', 10, 4, 8, EARTH), t3: keer('schoof', 3, 6, [2, 5], EARTH) }, { key: 4, floor: 648, cast: ['katl@225,540', 'eendl@540,540', 'hondl@672,542', 'staandgraan@850,648', 'rodekip@70,734'] }), // the three stand behind the field, in front of the fence: nobody over a sheaf
  page('k-mill', { t1: hoogst(3, 'molen'), t2: tel('zak', 4, 7, area(40, 652, 520, 76)), t3: rijen('zak', [2, 2], [3, 5], MILL_GRASS) }, { key: 5, cast: ['kat@105,578', 'eendl@650,604', 'hondl@835,652', 'rodekipl@560,700'], castBy: { t1: ['graanzak@470,682'] } }), // the three who said "Ik niet" watch from the shed // 6-7 and 8-10 count the sacks: the hen's own stands among them, never one more beside her
  page('k-kitchen', { t1: letter('witmeel', tel('kom', 2, 5, KITCHEN_TOP)), t2: spel('witmeel', tel('kom', 3, 6, KITCHEN_TOP)), t3: spel('oven', tel('kom', 3, 6, KITCHEN_TOP)) }, { key: 6, floor: 570, cast: ['meelzak@165,706', 'rodekip@270,712', 'katl@530,722', 'hondl@740,728', 'eendl@915,722'] }),
  page('k-kitchen', { t1: klok('t1'), t2: klok('t2'), t3: klok('t4') }, { key: 7, clock: true, clockAt: Object.freeze([180, 240]), cast: ['ovenvuur@176,448', 'rodekip@225,700'] }), // the dough in the oven's warm mouth, the hen beside it; three or four o'clock
  page('k-yard', { t1: tel('brood', 2, 4, SILL), t2: som(['brood', 'bol'], [1, 2], [1, 2], SILL), t3: keer('brood', 2, 4, [4, 8], SILL) }, { key: 8, floor: 482, cast: ['kat@250,712', 'hond@450,722', 'eend@620,716'] }),
  page('k-kitchen', { t1: letter('brood', tel('bord', 2, 5, KITCHEN_TOP)), t2: spel('brood', tel('bord', 3, 6, KITCHEN_TOP)), t3: spel('tafel', tel('bord', 3, 6, KITCHEN_TOP)) }, { key: 9, floor: 570, cast: ['tafelbrood@800,462', 'tafelbrood@878,462', 'hond@455,735', 'kat@625,722', 'eend@760,738', 'rodekipl@925,715'] }), // all three have turned to the bread on the cupboard, the hen beside it
  page('k-kitchen', { t1: klok('t1'), t2: klok('t2'), t3: klok('t4') }, { key: 10, clock: true, clockAt: Object.freeze([300, 360]), cast: ['tafelbrood@510,570', 'borden@510,570', 'rodekip@225,655', 'katl@805,665', 'hondbord@425,748', 'eendl@665,746'] }), // round the table: the dog brings the last plate; five or six o'clock
  page('k-field', { t1: tel('korrel', 3, 6, SEEDS), t2: tel('korrel', 6, 10, SEEDS), t3: rijen('korrel', [2, 2], [3, 6], SEEDS) }, { key: 11, cast: ['rodekip@150,640', 'graanzak@248,648', 'hondl@880,655', 'eend@70,746', 'kat@335,748'] }), // all four at the field now: the hen and the cat on the earth, the seed sack between them
]);

export const BOOKS = Object.freeze({ geitjes: GEITJES, bonen: BONEN, biggetjes: BIGGETJES, rodekip: RODEKIP });
export const PAGE_COUNT = Object.freeze({ geitjes: GEITJES.length, bonen: BONEN.length, biggetjes: BIGGETJES.length, rodekip: RODEKIP.length });
/** Who stands on each book's cover and on its last picture (the end page): 'who@x,y' as a page's `cast`. */
export const COVERS = Object.freeze({
  geitjes: Object.freeze({ img: 'g-cover', cast: Object.freeze(['wolfloert@70,640', 'moeder@560,710', 'geitje0@330,700', 'geitje1@760,665', 'geitje2@880,725']) }),
  bonen: Object.freeze({ img: 'b-cover', cast: Object.freeze(['punt@170,738']) }),
  biggetjes: Object.freeze({ img: 'p-cover', cast: Object.freeze(['big0@180,668', 'big1@480,684', 'big2@800,668']) }), // each little pig in front of its own house
  rodekip: Object.freeze({ img: 'k-cover', cast: Object.freeze(['rodekip@280,665', 'eendl@470,725', 'katl@615,690', 'hondl@850,712']) }),
});
export const ENDS = Object.freeze({
  geitjes: Object.freeze({ img: 'g-home', cast: Object.freeze(['moeder@150,665', 'geitje0@300,660', 'geitje1@400,610', 'geitje2@500,660', 'geitje3@600,610', 'geitje4@700,660', 'geitje5@800,610', 'geitje6@900,660']) }),
  bonen: Object.freeze({ img: 'b-home', cast: Object.freeze(['punt@120,738', 'kip@300,744', 'moederpunt@885,742', 'goudei@502,432']) }),
  biggetjes: Object.freeze({ img: 'p-brick', cast: Object.freeze(['big0@250,690', 'big1@400,712', 'big2@550,690']) }),
  rodekip: Object.freeze({ img: 'k-kitchen', cast: Object.freeze(['tafelbrood@510,570', 'borden@510,570', 'rodekip@225,655', 'katl@805,665', 'hondbord@425,748', 'eendl@665,746']) }),
});

/**
 * What each background shows, measured on the pictures: its clock ([x, y, r]: the painted blank face; with `rim` there
 * is none painted and the whole clock is drawn; `mini`: a little painted face that shows the same time), its hiding
 * places, and `case`: the door of the tall clock's case as it is painted (the youngest kid hides in it).
 */
export const SCENES = Object.freeze({
  'g-door': Object.freeze({ spots: Object.freeze([spot('ton', 230, 462, 150, 230), { ...spot('struik', 625, 462, 190, 200, [720, 474, 'top']), round: true }, spot('boom', 30, 150, 150, 560, [152, 430, 'right']), spot('muur', 835, 355, 165, 300)]) }),
  'g-room': Object.freeze({
    // a wall clock of its own between the window and the tall clock (drawn whole); the tall clock's face shows the same time
    clock: Object.freeze([728, 188, 90]),
    rim: true,
    mini: Object.freeze([908, 262, 36]),
    case: Object.freeze([870, 350, 78, 205]),
    // where the story says the kids hide: in the bed (the quilt up to its nose), under the table, in the wardrobe (its
    // left door open: exactly the painted door), behind the long curtain
    spots: Object.freeze([spot('bed', 590, 400, 300, 270, [730, 494, 'bed']), spot('tafel', 288, 478, 196, 152, [385, 622, 'under']), spot('kast', 160, 262, 172, 325, [208, 563, 'in'], false, [178, 287, 60, 278]), spot('gordijn', 490, 190, 130, 390, [569, 505, 'left'])]),
  }),
  'b-giantroom': Object.freeze({ clock: Object.freeze([268, 232, 114]) }),
  'b-clouds': Object.freeze({ spots: Object.freeze([spot('wolkstruik', 110, 590, 190, 130, [200, 700, 'top'], true), spot('wolk', 520, 440, 170, 130, [600, 530, 'top'], true), spot('poort', 690, 470, 120, 120, [746, 566, 'top'], true)]) }),
  'b-morning': Object.freeze({ spots: Object.freeze([spot('huis', 50, 360, 300, 270), spot('appelboom', 350, 300, 165, 330), spot('staak', 550, 10, 290, 700)]) }),
  // ----- De drie biggetjes -----
  // the wolf looks out past the straw house's left wall (the open grass between the tree and the house), over the big
  // haystack or over the big bush (round tops: the cut follows them)
  'p-straw': Object.freeze({ spots: Object.freeze([spot('strohuis', 283, 235, 320, 335, [316, 486, 'left']), { ...spot('hooiberg', 590, 372, 215, 198, [702, 386, 'top']), round: true }, { ...spot('struik', 797, 428, 171, 142, [882, 440, 'top']), round: true }]) }),
  'p-brick': Object.freeze({ spots: Object.freeze([spot('steenhuis', 68, 60, 500, 530), spot('boompje', 606, 318, 216, 272), spot('struikje', 820, 495, 180, 95)]) }),
  // the pigs' room has no painted clock: its wall clock is drawn whole, on the wall above the table
  'p-inside': Object.freeze({ clock: Object.freeze([660, 215, 100]), rim: true }),
  // ----- De kleine rode kip -----
  // the cat is 107 high: it looks out past the bush's left side (clear of the fence's posts), over the rain barrel (as
  // high as the cat itself) or from behind the tree's trunk, up where a cat climbs (above the fence's rails); never over
  // the haystack, which stands behind the fence and is far higher than a cat (the reviews)
  'k-field': Object.freeze({ spots: Object.freeze([spot('struik', 313, 410, 156, 110, [314, 478, 'left']), spot('ton', 695, 420, 86, 110, [737, 424, 'top']), spot('boom', 730, 155, 235, 330, [880, 400, 'right'])]) }),
  'k-mill': Object.freeze({ spots: Object.freeze([spot('molen', 198, 62, 355, 505), spot('boompje', 575, 313, 183, 245), spot('schuurtje', 760, 460, 205, 112)]) }),
  'k-kitchen': Object.freeze({ clock: Object.freeze([505, 250, 104]), rim: true }),
});
/** How big whoever hides is drawn (boek-art.js peeker's `size`): the same kid, hen and wolf as on the other pages. */
export const PEEK_SIZE = Object.freeze({ geitje: 0.5, kip: 0.36, wolf: 1, kat: 0.45 }); // the farm's cat is about 107 high where it stands: its head as wide as a kid's
/** The biggest a counted thing is drawn: a kid is the same kid on every page (104 high where it stands in the cast). */
export const SIZE_CAP = Object.freeze({
  geitje: 108, kip: 84, sla: 72, ei: 62, boon: 64, appel: 72, munt1: 74, munt2: 74,
  // the second shelf: things on a table or a sill fit a pig's or a hen's hands
  tak: 96, steen: 76, strootje: 74, blok: 88, kom: 70, bord: 78, korrel: 52, schoof: 104, zak: 80, brood: 64, bol: 64,
});
/** How big whoever hides is drawn (boek-art.js peeker's `size`): the same kid, hen and wolf as on the other pages. */
export const PEEK_SIZE = Object.freeze({ geitje: 0.5, kip: 0.36, wolf: 1 });
/** The biggest a counted thing is drawn: a kid is the same kid on every page (104 high where it stands in the cast). */
export const SIZE_CAP = Object.freeze({ geitje: 108, kip: 84, sla: 72, ei: 62, boon: 64, appel: 72, munt1: 74, munt2: 74 });

const between = (rand, [lo, hi]) => lo + Math.floor(rand() * (hi - lo + 1));
const shuffle = (a, rand) => {
  for (let k = a.length - 1; k > 0; k--) {
    const j = Math.floor(rand() * (k + 1));
    [a[k], a[j]] = [a[j], a[k]];
  }
  return a;
};

/** Positions for `n` things inside `box` (x, y, w, h), as an even grid with a little seeded jitter; never overlapping. */
export function layout(n, box, rand) {
  const [x, y, w, h] = box;
  const cols = Math.max(1, Math.round(Math.sqrt((n * w) / h)));
  const rows = Math.ceil(n / cols);
  const cw = w / cols;
  const ch = h / rows;
  const out = [];
  for (let i = 0; i < n; i++) {
    const c = i % cols;
    const r = Math.floor(i / cols);
    out.push([Math.round(x + cw * (c + 0.5) + (rand() - 0.5) * cw * 0.1), Math.round(y + ch * (r + 0.5) + (rand() - 0.5) * ch * 0.1)]);
  }
  return out;
}
/** How far below its middle a thing touches the ground, as a part of its size (0: it hangs or flies). */
const FOOT = Object.freeze({ geitje: 0.45, kip: 0.45, bloem: 0.5, ei: 0.42, boon: 0.3, munt: 0.45, sla: 0.3, tak: 0.16, blok: 0.16, steen: 0.24, kom: 0.28, bord: 0.16, korrel: 0.24, schoof: 0.48, zak: 0.46, brood: 0.26, bol: 0.26 }); // a wisp of straw in the wind has none; two kinds counted together (blocks and sticks, loaves and rolls) share one value: they lie on one surface
export const footOf = (thing) => FOOT[thing.startsWith('munt') ? 'munt' : thing] || 0;
/**
 * Where a page's counted things are drawn: [{ thing, x, y (its middle), i, size }], the ones at the back first. On a
 * page with a `floor` the front row is the full one and stands on the floor (a row that is not full lies behind it);
 * flowers all stand in the earth at `floor`, the ones at the back on longer stems.
 */
export function placed(pg, q) {
  const list = (q.kind === 'tel' ? q.things : q.drawn) || [];
  if (!list.length) return [];
  const size = q.size || 90;
  const items = list.map((d, i) => ({ thing: d.thing, x: d.at[0], y: d.at[1], i, size }));
  const stands = items.some((it) => footOf(it.thing) > 0); // a bird in the air has no floor
  if (pg.floor && stands && items[0].thing !== 'bloem') {
    const ys = items.map((it) => it.y);
    const flip = Math.min(...ys) + Math.max(...ys);
    for (const it of items) it.y = flip - it.y;
    const low = Math.max(...items.map((it) => it.y + footOf(it.thing) * size));
    for (const it of items) it.y += pg.floor - low;
    // a row behind that is not full lies in the middle, behind the others (never alone at the table's edge)
    const frontY = Math.max(...items.map((it) => it.y));
    const front = items.filter((it) => frontY - it.y < size * 0.4);
    const back = items.filter((it) => frontY - it.y >= size * 0.4);
    if (back.length && back.length < front.length && q.kind !== 'rijen') {
      const mid = (list) => (Math.min(...list.map((it) => it.x)) + Math.max(...list.map((it) => it.x))) / 2;
      const shift = Math.round(mid(front) - mid(back));
      for (const it of back) it.x += shift;
    }
  }
  if (!pg.floor && stands && q.kind !== 'rijen') {
    // on the grass a short row behind stands between the ones in front, never head to foot
    const ys = [...items].sort((a, c) => a.y - c.y);
    const rowOf = new Map();
    let row = 0;
    ys.forEach((it, k) => {
      if (k && it.y - ys[k - 1].y > size * 0.5) row++;
      rowOf.set(it, row);
    });
    const xs = [...new Set(items.filter((it) => rowOf.get(it) === 0).map((it) => it.x))].sort((a, c) => a - c);
    const step = xs.length > 1 ? (xs[xs.length - 1] - xs[0]) / (xs.length - 1) : 0;
    // the last row, if it is a short one, moves half a step: it stays within the row before it
    const last = items.filter((it) => rowOf.get(it) === row);
    if (row > 0 && step && last.length < xs.length) for (const it of last) it.x += Math.round(step / 2);
  }
  if (pg.floor && items[0].thing === 'bloem') {
    // the flowers of a row behind stand between the ones in front, so every stem is seen
    const front = Math.max(...items.map((it) => it.y));
    const xs = [...new Set(items.map((it) => it.x))].sort((a, c) => a - c);
    const step = xs.length > 1 ? xs[1] - xs[0] : size;
    for (const it of items) if (front - it.y > size * 0.3) it.x += Math.round(step / 2); // half a place: its whole stem down to the earth
  }
  for (const it of items) it.y = Math.round(it.y);
  return items.sort((a, b) => a.y - b.y || a.i - b.i);
}
/** On a page where the counted ones hide (`hide`): the `n` hiding places they look out of, seeded by the question. */
export function hiders(q, scene) {
  const list = (q.kind === 'tel' ? q.things : q.drawn) || [];
  const n = list.length;
  const spots = (scene.spots || []).slice();
  const rand = rng(list.reduce((s, d) => s + d.at[0] * 31 + d.at[1], n));
  return shuffle(spots, rand).slice(0, n);
}
/** How big (in scene units) `n` things laid out in `box` can be drawn: their cell, a little overlap allowed, at most 150. */
export function thingSize(n, box, cols = null, thing = '') {
  const [, , w, h] = box;
  const c = cols ?? Math.max(1, Math.round(Math.sqrt((n * w) / h)));
  const r = Math.ceil(n / c);
  return Math.round(Math.min((w / c) * 0.88, (h / r) * 1.1, SIZE_CAP[thing] || 150));
}
/** Positions for rows x cols things inside `box`, in straight rows (a multiplication to see). */
export function gridLayout(rows, cols, box) {
  const [x, y, w, h] = box;
  const out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push([Math.round(x + (w / cols) * (c + 0.5)), Math.round(y + (h / rows) * (r + 0.5))]);
  return out;
}

/**
 * The question of one page for age `tier` in language `lang`, seeded: { kind, answer, options, ... and what the picture
 * must show (`things`: [{ thing, at }], `time`, `hide`) }. `scene` is the background's measurements (SCENES).
 */
export function pageQuestion(pg, tier, lang, rand, scene = {}) {
  const q = pg.q[tier];
  // spelling only where the words are plain a-z (SPELL_LANGS); elsewhere the page's other question (`alt`)
  if ((q.kind === 'letter' || q.kind === 'spel') && !SPELL_LANGS.includes(lang)) return { ...question(q.alt, rand, scene), alt: true };
  return { ...question(q, rand, scene), ...(q.key ? { key: q.key } : {}) };
}
function question(q, rand, scene) {
  if (q.kind === 'tel') {
    const n = between(rand, [q.min, q.max]);
    return { kind: 'tel', thing: q.thing, answer: n, options: nearOptions(n, 3, rand, 1, Math.max(q.max + 2, n + 2)), things: layout(n, q.box, rand).map((at) => ({ thing: q.thing, at })), size: thingSize(n, q.box, null, q.thing) };
  }
  if (q.kind === 'rest') {
    // `n` of the story's `total` are in the picture: how many are not
    const n = between(rand, [q.min, q.max]);
    return { kind: 'rest', thing: q.thing, shown: n, answer: q.total - n, options: nearOptions(q.total - n, 3, rand, 1, q.total), drawn: layout(n, q.box, rand).map((at) => ({ thing: q.thing, at })), size: thingSize(n, q.box, null, q.thing) };
  }
  if (q.kind === 'keer') {
    const n = between(rand, [q.min, q.max]);
    const c = between(rand, q.times);
    return { kind: 'keer', thing: q.thing, shown: n, vars: { c }, answer: n * c, options: nearOptions(n * c, 3, rand, 2, n * c + 10), drawn: layout(n, q.box, rand).map((at) => ({ thing: q.thing, at })), size: thingSize(n, q.box, null, q.thing) };
  }
  if (q.kind === 'som') {
    const a = between(rand, q.a);
    const b = between(rand, q.b);
    const pos = shuffle(layout(a + b, q.box, rand), rand);
    const things = pos.map((at, i) => ({ thing: i < a ? q.things[0] : q.things[1], at }));
    return { kind: 'som', things: q.things, vars: { a, b }, answer: a + b, options: nearOptions(a + b, 3, rand, 1, a + b + 4), drawn: things, size: thingSize(a + b, q.box, null, q.things[0]) };
  }
  if (q.kind === 'rijen') {
    const r = between(rand, q.rows);
    const c = between(rand, q.cols);
    return { kind: 'rijen', thing: q.thing, vars: { r, c }, answer: r * c, options: nearOptions(r * c, 3, rand, 1, r * c + 10), drawn: gridLayout(r, c, q.box).map((at) => ({ thing: q.thing, at })), size: thingSize(r * c, q.box, c, q.thing) };
  }
  if (q.kind === 'klok') {
    const t = randomTime(q.tier, rand);
    const wrong = answerOptions(t, q.tier, rand, 'nl').map((o) => o.t).filter((x) => !sameFace(x, t));
    return { kind: 'klok', time: t, answer: t, options: shuffle([t, ...shuffle(wrong, rand).slice(0, 2)], rand), at: scene.clock || q.at, rim: !!scene.rim, mini: scene.mini || null };
  }
  if (q.kind === 'zoek') {
    const spots = (scene.spots || []).slice(0, q.spots);
    const hide = spots[Math.floor(rand() * spots.length)]?.id;
    return { kind: 'zoek', who: q.who, answer: hide, options: spots.map((s) => s.id), spots };
  }
  if (q.kind === 'hoogst') {
    const spots = (scene.spots || []).slice(0, q.spots);
    return { kind: 'hoogst', answer: q.answer, options: shuffle(spots.map((s) => s.id), rand), spots };
  }
  if (q.kind === 'letter') return { kind: 'letter', word: q.word, answer: null, options: null }; // filled by the UI with the word in `lang`
  if (q.kind === 'spel') return { kind: 'spel', word: q.word, answer: null, options: null };
  if (q.kind === 'geld') {
    const n = between(rand, [q.min, q.max]);
    const coins = Array.from({ length: n }, () => q.coins[Math.floor(rand() * q.coins.length)]);
    const sum = coins.reduce((s, v) => s + v, 0);
    return { kind: 'geld', answer: sum, options: nearOptions(sum, 3, rand, 1, sum + 6), drawn: layout(n, q.box, rand).map((at, i) => ({ thing: `munt${coins[i]}`, at })), size: thingSize(n, q.box, null, 'munt1') };
  }
  if (q.kind === 'meten') {
    const k = between(rand, [q.min, q.max]);
    return { kind: 'meten', step: q.step, ticks: q.max + 1, at: k, answer: k * q.step, options: stepOptions(k, q.step, q.max, rand), box: q.box, ...(q.unit ? { unit: q.unit } : {}) };
  }
  throw new Error(`reis boek: unknown question ${q.kind}`);
}
/** Three choices on the ruler's own steps: the right one and its neighbours. */
function stepOptions(k, step, max, rand) {
  const ks = [k, k + 1, k - 1, k + 2].filter((x) => x >= 1 && x <= max + 1);
  return shuffle([k, ...ks.filter((x) => x !== k).slice(0, 2)].map((x) => x * step), rand);
}

/** A letter question or a spelling, now that the word in the reader's language is known (upper case, a-z only). */
export function wordQuestion(q, word, rand) {
  const w = word.toUpperCase();
  if (q.kind === 'letter') {
    const others = shuffle('ABDEGKLMNOPRSTW'.split('').filter((c) => c !== w[0]), rand).slice(0, 2);
    return { ...q, text: w, answer: w[0], options: shuffle([w[0], ...others], rand) };
  }
  const extra = shuffle('ABDEGKLMNOPRSTW'.split('').filter((c) => !w.includes(c)), rand).slice(0, 2);
  return { ...q, text: w, answer: w, tiles: shuffle([...w.split(''), ...extra], rand) };
}

/** A spelling under way: the letters laid so far (`done`), a tile tapped. Returns { done, result: 'ok'|'again'|'word' }. */
export function spellTap(word, done, letterTapped) {
  const next = word[done.length];
  if (letterTapped !== next) return { done, result: 'again' };
  const d = done + letterTapped;
  return { done: d, result: d === word ? 'word' : 'ok' };
}

/** The whole book for one reading: every page's question, seeded (the same seed, the same book). */
export function makeBook({ book, tier, seed, lang = 'nl', scenes = SCENES }) {
  // every page its own random stream: a language change mid-book leaves the other pages as they were
  const qs = BOOKS[book].map((pg, i) => pageQuestion(pg, tier, lang, rng(seed + 7919 * (i + 1)), scenes[pg.img] || {}));
  // the story's time only goes on: where two pages of one book show the same room's clock, the later page is later
  // (as the face shows it: one to five hours later, never the same face, never past twelve)
  const clocks = qs.map((q, i) => (q.kind === 'klok' ? i : -1)).filter((i) => i >= 0 && BOOKS[book][i].img === BOOKS[book][qs.findIndex((x) => x.kind === 'klok')].img);
  // a page may say when it is (`clockAt`: [from, to] in minutes on the face: dinner is at five or six): its time is drawn again until it is
  qs.forEach((q, n) => {
    const at = BOOKS[book][n].clockAt;
    for (let k = 1; at && q.kind === 'klok' && k <= 400 && !(faceTime(qs[n].time) >= at[0] && faceTime(qs[n].time) <= at[1]); k++) qs[n] = pageQuestion(BOOKS[book][n], tier, lang, rng(seed + 7919 * (n + 1) + 15485863 * k), scenes[BOOKS[book][n].img] || {});
  });
  if (clocks.length === 2 && !clocks.some((n) => BOOKS[book][n].clockAt)) {
    const [i, j] = clocks;
    const again = (n, k) => pageQuestion(BOOKS[book][n], tier, lang, rng(seed + 7919 * (n + 1) + 104729 * k), scenes[BOOKS[book][n].img] || {});
    for (let k = 1; k <= 80 && (faceTime(qs[i].time) > 600 || faceTime(qs[i].time) < 60); k++) qs[i] = again(i, k);
    for (let k = 1; k <= 200 && !(faceTime(qs[j].time) - faceTime(qs[i].time) >= 60 && faceTime(qs[j].time) - faceTime(qs[i].time) <= 300); k++) qs[j] = again(j, k);
  }
  return qs;
}

/** A time as a clock's face shows it: minutes past twelve (0 to 719). */
export function faceTime(t) {
  return ((t % 720) + 720) % 720;
}

export { rng };
