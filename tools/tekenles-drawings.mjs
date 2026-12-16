// Leren tekenen: the twenty drawings as they are made. Bazibo's own, in the style of its Kleurplaten and word pictures
// (round heads, bodies behind heads, dot eyes); no drawing app's or book's lessons, art or words copied (Mark,
// 2 Dec 2026: concepts only). This is the source: tools/gen-tekenles.mjs writes the drawings out as plain path data
// (web/games/tekenles/drawings.js), so the app never works out a line itself (cutting a part behind another takes
// a moment, too long for a phone at the start). Change a drawing here, then `npm run tekenles` and `npm run stamp`;
// `npm test` (tests/tekenles.test.js) fails when drawings.js differs from what this makes.
//
// A drawing: { id, ink, steps: [{ d, say }] }, as lessons.js describes.
import { circle, ellipse, onEllipse, arc, line, shape, rbox, spiral, star, join, clip, chain, mirror, capsule, ribbon } from '../web/games/tekenles/paths.js';

// Bazibo's drawings (Kleurplaten, the word pictures) are shapes laid over each other: a head in front of a body, ears
// behind a head. A line drawing shows only what is in front, so a part behind another is drawn as what shows of it
// (clip): the line stops exactly on the outline in front, it never crosses it (Mark, 16 Dec 2026: "let wel op
// sommige (lelijke) overlap, zoals de oren van de hond en de lijnen van de auto, oren panda"). Steps still go from
// big to small; a part drawn later behind an earlier one starts and ends on the earlier one's outline.
const both = (d) => join(d, mirror(d));
const eyes = (y, dx = 6, r = 2, cx = 50) => join(circle(cx - dx, y, r), circle(cx + dx, y, r));
const ovalEyes = (y, dx, rx, ry, cx = 50) => join(ellipse(cx - dx, y, rx, ry), ellipse(cx + dx, y, rx, ry));
/** A smile under a nose at (x, y): a little stroke down, then a curve to each side. */
const nosey = (x, y, w = 5, down = 2.2) => {
  const r = (v) => Math.round(v * 10) / 10;
  const b = r(y + down);
  return join(line([x, y], [x, b]), `M${x} ${b}Q${r(x - w * 0.55)} ${r(b + 3.2)} ${r(x - w)} ${r(b + 0.8)}`, `M${x} ${b}Q${r(x + w * 0.55)} ${r(b + 3.2)} ${r(x + w)} ${r(b + 0.8)}`);
};

// ---------- the shapes the steps share (a part's outline, used again where a later part goes behind it) ----------

// Kind
const KID_HEAD = circle(50, 27, 14);
const KID_BODY = 'M45.2 40.2L36 66Q35 69 38 69L62 69Q65 69 64 66L54.8 40.2';
const KID_BODY_SHAPE = `${KID_BODY}Z`;
const KID_SHOES = join(ellipse(42, 86, 6, 3.8), ellipse(58, 86, 6, 3.8));
/** The hair: curls round the top of the head, from its side to its other side (the head's top is the hairline). */
const KID_HAIR = (() => {
  const pts = [190, 222, 254, 286, 318, 350].map((a) => onEllipse(50, 27, 18.5, 18.5, a));
  const [sx, sy] = onEllipse(50, 27, 14, 14, 165);
  const [ex, ey] = onEllipse(50, 27, 14, 14, 15);
  let d = `M${sx} ${sy}Q${pts[0][0] - 1.5} ${sy - 1} ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [cx, cy] = onEllipse(50, 27, 23, 23, 190 + (i - 0.5) * 32);
    d += `Q${cx} ${cy} ${pts[i][0]} ${pts[i][1]}`;
  }
  return `${d}Q${pts[pts.length - 1][0] + 1.5} ${ey - 1} ${ex} ${ey}`;
})();

// Huis: a small cloud of smoke over the chimney, three round puffs as one line (as the tree's crown)
const PUFFS = [circle(66, 11, 2.8), circle(71, 8.5, 3.4), circle(75.5, 11, 2.6)];
const SMOKE = chain(join(...PUFFS.map((c, i) => clip(c, PUFFS.filter((_, k) => k !== i)))));
// Kat
const CAT_HEAD = circle(50, 34, 18);
const CAT_EAR = shape([36, 31], [31, 7], [49, 21]);
const CAT_BODY = ellipse(50, 69, 19, 19);
// Panda
const PANDA_HEAD = ellipse(50, 36, 21, 19);
const PANDA_BODY = ellipse(50, 70, 21, 19);
// Hond
const DOG_HEAD = ellipse(50, 34, 20, 18);
const MUZZLE = [50, 41.5, 11, 7];
const NOSE_FROM = onEllipse(...MUZZLE, 252);
const NOSE_TO = onEllipse(...MUZZLE, 288);
const DOG_EAR = 'M39 22C27 16 18 24 20 38C21 47 25 53 30 53C35 53 37 45 37 36Z';
const DOG_BODY = ellipse(50, 69, 19, 19);
// Vogel
const BIRD_HEAD = circle(68, 34, 14);
const BIRD_BODY = ellipse(44, 58, 27, 19);
const BRANCH = rbox(8, 86, 84, 5, 2.5);
// Schildpad
const SHELL = 'M18 62C18 44 32 32 50 32C68 32 82 44 82 62';
const SHELL_SHAPE = `${SHELL}Z`;
const RIM = rbox(14, 62, 72, 8, 4);
const TURTLE_HEAD = circle(86, 54, 9);
// Konijn
const BUN_HEAD = circle(50, 44, 15);
const BUN_EAR = ellipse(42, 18, 5.5, 13.5, -10);
const BUN_BODY = circle(50, 73, 16);
// Raket
const ROCKET = 'M40 76L40 42C40 28 45 19 50 12C55 19 60 28 60 42L60 76Z';
// Slak
const SNAIL_SHELL = circle(42, 52, 22);
const SNAIL_BODY = 'M8 81Q12 74 22 74L60 74L66 62C70 52 82 51 86 59C90 68 88 81 78 81Z';
// Uil
const OWL = 'M50 14C32 14 22 34 22 56C22 76 34 88 50 88C66 88 78 76 78 56C78 34 68 14 50 14Z';
// Lieveheersbeestje
const BUG = ellipse(50, 58, 26, 28);
const BUG_HEAD = circle(50, 28, 13);
// Olifant
const ELE_HEAD = circle(66, 38, 16);
const ELE_BODY = ellipse(40, 56, 27, 19);
// Vlinder
const FLY_BODY = rbox(46, 36, 8, 42, 4);
const FLY_HEAD = circle(50, 27, 9);
const FLY_TOP = 'M50 50C40 26 12 16 12 36C12 51 32 57 50 57Z';
const FLY_BOTTOM = 'M50 57C34 56 20 66 24 78C27 88 40 85 50 71Z';
// Boom
const CROWN = [circle(50, 28, 16), circle(33, 37, 13), circle(67, 37, 13), circle(37, 52, 12), circle(63, 52, 12), circle(50, 54, 12)];
/** The crown: what shows of each round bump, the others in front of it (one cloud, no lines inside). */
const CROWN_LINE = chain(join(...CROWN.map((c, i) => clip(c, CROWN.filter((_, k) => k !== i)))));
// Bloem
const PETALS = [270, 330, 30, 90, 150, 210].map((a) => circle(...onEllipse(50, 30, 14, 14, a), 8.5));
const CENTRE = circle(50, 30, 9);

export const DRAWINGS = [
    {
      id: 'zon',
      ink: '#e08a00',
      steps: [
        { d: circle(50, 50, 19), say: 'sunCircle' },
        // a ray is a point on the sun: its two sides start on the circle
        { d: join(...[270, 0, 90, 180].map((a) => line(onEllipse(50, 50, 19, 19, a - 13), onEllipse(50, 50, 35, 35, a), onEllipse(50, 50, 19, 19, a + 13)))), say: 'raysBig' },
        { d: join(...[315, 45, 135, 225].map((a) => line(onEllipse(50, 50, 19, 19, a - 11), onEllipse(50, 50, 30, 30, a), onEllipse(50, 50, 19, 19, a + 11)))), say: 'raysSmall' },
        { d: ovalEyes(45, 7, 2.2, 3), say: 'eyes' },
        { d: arc(50, 51, 6.5, 5, 20, 160), say: 'smile' },
        { d: join(circle(38.5, 53.5, 2.2), circle(61.5, 53.5, 2.2)), say: 'cheeks' },
      ],
    },
    {
      id: 'kind',
      ink: '#3a6fe8',
      steps: [
        { d: KID_HEAD, say: 'head' },
        { d: KID_HAIR, say: 'hair' },
        { d: KID_BODY, say: 'kidBody' },
        { d: both(clip(capsule([46.5, 49], [27, 60], 4), KID_BODY_SHAPE)), say: 'arms' },
        { d: join(both(clip(capsule([42, 66], [42, 85], 3.4), [KID_BODY_SHAPE, KID_SHOES])), KID_SHOES), say: 'legsShoes' },
        { d: eyes(26, 5, 1.8), say: 'eyes' },
        { d: arc(50, 31, 5, 3.6, 20, 160), say: 'smile' },
      ],
    },
    {
      id: 'huis',
      ink: '#e5484d',
      steps: [
        { d: line([24, 52], [24, 86], [76, 86], [76, 52]), say: 'walls' },
        { d: shape([16, 52], [50, 22], [84, 52]), say: 'roof' },
        { d: join('M44 86L44 70Q44 64 50 64Q56 64 56 70L56 86', circle(51.5, 76, 1.1)), say: 'door' },
        { d: both(join(shape([29, 58], [39, 58], [39, 68], [29, 68]), line([34, 58], [34, 68]), line([29, 63], [39, 63]))), say: 'windows' },
        // the chimney stands on the roof: its sides start on the slope (y = 22 + (x - 50) * 30 / 34)
        { d: line([62, 22 + (12 * 30) / 34], [62, 19], [70, 19], [70, 22 + (20 * 30) / 34]), say: 'chimney' },
        { d: SMOKE, say: 'smoke' },
      ],
    },
    {
      id: 'vis',
      ink: '#2ec4b6',
      steps: [
        { d: ellipse(46, 50, 28, 18), say: 'fishBody' },
        { d: clip(shape([64, 50], [90, 31], [83, 50], [90, 69]), ellipse(46, 50, 28, 18)), say: 'tail' },
        { d: clip('M33 40L39 23Q49 21 59 28L61 40Z', ellipse(46, 50, 28, 18)), say: 'fin' },
        { d: join(circle(30, 45, 5), circle(30, 45, 1.7)), say: 'fishEye' },
        { d: `M${onEllipse(46, 50, 28, 18, 165).join(' ')}Q23 57.5 26.5 54.5`, say: 'mouth' },
        { d: join(clip('M48 25Q54 50 48 75', ellipse(46, 50, 28, 18), { keep: 'inside' }), clip('M58 25Q64 50 58 75', ellipse(46, 50, 28, 18), { keep: 'inside' })), say: 'stripes' },
        { d: join(circle(12, 35, 2.6), circle(8.5, 25, 2), circle(13, 16, 1.6)), say: 'bubbles' },
      ],
    },
    {
      id: 'kat',
      ink: '#ff8a3d',
      steps: [
        { d: CAT_HEAD, say: 'head' },
        { d: both(clip(CAT_EAR, CAT_HEAD)), say: 'catEars' },
        { d: clip(CAT_BODY, CAT_HEAD), say: 'body' },
        {
          d: both(clip(ellipse(41, 87.5, 6.5, 3.6), CAT_BODY)),
          say: 'paws',
        },
        { d: clip(ribbon([56, 80], [78, 86], [90, 74], [84, 56], 6, 5), CAT_BODY), say: 'tail' },
        { d: ovalEyes(33, 7, 2.4, 3.4), say: 'eyes' },
        { d: join(shape([47.5, 39.5], [52.5, 39.5], [50, 42.5]), `M50 42.5Q48 46 44.5 44.5`, `M50 42.5Q52 46 55.5 44.5`), say: 'noseMouth' },
        { d: both(join(line(onEllipse(50, 34, 18, 18, 168), [22, 42]), line(onEllipse(50, 34, 18, 18, 186), [21.5, 31]))), say: 'whiskers' },
      ],
    },
    {
      id: 'panda',
      ink: '#3b3b4a',
      steps: [
        { d: PANDA_HEAD, say: 'head' },
        { d: both(clip(circle(32, 21, 7.5), PANDA_HEAD)), say: 'roundEars' },
        { d: clip(PANDA_BODY, PANDA_HEAD), say: 'body' },
        { d: both(clip(capsule([40, 66], [24, 58], 5), PANDA_BODY)), say: 'arms' },
        { d: both(clip(ellipse(39, 88, 7.5, 4.5), PANDA_BODY)), say: 'paws' },
        { d: join(ellipse(41, 37, 5.5, 7.5, 28), ellipse(59, 37, 5.5, 7.5, -28)), say: 'patches' },
        { d: eyes(35.5, 8.5, 1.5), say: 'eyes' },
        { d: join(ellipse(50, 45.5, 3.6, 2.6), nosey(50, 48.1, 4.6, 1.6)), say: 'noseMouth' },
      ],
    },
    {
      id: 'auto',
      ink: '#e5484d',
      steps: [
        // the body has an arch over each wheel, so the wheels never cross its line
        { d: `M10 58Q10 52 16 52L84 52Q90 52 90 58L90 66Q90 72 84 72L81 72${arc(70, 72, 11, 11, 0, -180).replace(/^M[^C]*/, '')}L41 72${arc(30, 72, 11, 11, 0, -180).replace(/^M[^C]*/, '')}L16 72Q10 72 10 66Z`, say: 'carBody' },
        { d: 'M22 52L32 36Q34 33 37 33L63 33Q66 33 68 36L78 52', say: 'cabin' },
        { d: both(shape([29, 47.5], [35.6, 37], [47, 37], [47, 47.5])), say: 'carWindows' },
        { d: join(circle(30, 72, 7.6), circle(70, 72, 7.6)), say: 'wheels' },
        { d: join(circle(30, 72, 3), circle(70, 72, 3)), say: 'hubs' },
        { d: join(line([50, 52], [50, 72]), line([54, 57], [58, 57])), say: 'carDoor' },
        { d: ellipse(84, 59, 2, 2.8), say: 'light' },
      ],
    },
    {
      id: 'bloem',
      ink: '#ff8fc7',
      steps: [
        { d: CENTRE, say: 'centre' },
        { d: chain(join(...[0, 5, 4, 3, 2, 1].map((i) => clip(PETALS[i], [CENTRE, PETALS[(i + 1) % 6], PETALS[(i + 5) % 6]])))), say: 'petals' },
        { d: join(circle(46.8, 28, 1.3), circle(53.2, 28, 1.3), arc(50, 32, 3, 2.2, 20, 160)), say: 'happyFace' },
        { d: line([50, 52.5], [50, 76]), say: 'stem' },
        { d: join('M50 70Q41 59 32 62Q39 72 50 70Z', 'M50 64Q59 53 68 56Q61 66 50 64Z'), say: 'leaves' },
        { d: join(rbox(35, 76, 30, 7, 2), line([38, 83], [41, 94], [59, 94], [62, 83])), say: 'pot' },
      ],
    },
    {
      id: 'boom',
      ink: '#2fae5b',
      steps: [
        { d: CROWN_LINE, say: 'crown' },
        { d: clip(join('M44 60L44 80Q43 85 37 86', 'M56 60L56 80Q57 85 63 86'), CROWN), say: 'trunk' },
        { d: line([12, 86], [88, 86]), say: 'ground' },
        { d: ellipse(50, 77, 2.4, 3.2), say: 'hole' },
        { d: join(circle(40, 34, 3.5), circle(58, 25, 3.5), circle(64, 45, 3.5), circle(44, 52, 3.5)), say: 'apples' },
        { d: join(line([18, 86], [20, 81], [22, 86]), line([22, 86], [24.5, 80], [27, 86]), line([73, 86], [75.5, 80], [78, 86]), line([78, 86], [80, 81], [82, 86])), say: 'grass' },
      ],
    },
    {
      id: 'hond',
      ink: '#a0643b',
      steps: [
        { d: DOG_HEAD, say: 'head' },
        { d: both(clip(DOG_EAR, DOG_HEAD)), say: 'dogEars' },
        { d: clip(DOG_BODY, [DOG_HEAD, DOG_EAR, mirror(DOG_EAR)]), say: 'body' },
        {
          d: both(clip(ellipse(41, 87.5, 6.5, 3.6), DOG_BODY)),
          say: 'paws',
        },
        { d: clip(ribbon([58, 76], [72, 78], [80, 70], [84, 60], 6.5, 4.5), DOG_BODY), say: 'tail' },
        { d: ellipse(...MUZZLE), say: 'muzzle' },
        { d: eyes(28.5, 7.5, 2.4), say: 'eyes' },
        // the nose hangs from the top of the snout (its top is the snout's line), the mouth under it
        { d: join(`M${NOSE_FROM.join(' ')}Q${NOSE_FROM[0]} 40 50 40Q${NOSE_TO[0]} 40 ${NOSE_TO.join(' ')}`, nosey(50, 40, 4.5, 1.6)), say: 'noseMouth' },
      ],
    },
    {
      id: 'vogel',
      ink: '#3a6fe8',
      steps: [
        { d: BIRD_HEAD, say: 'birdHead' },
        { d: clip(BIRD_BODY, BIRD_HEAD), say: 'ovalBody' },
        { d: clip(shape([28, 52], [7, 42], [12, 56], [7, 68], [28, 62]), BIRD_BODY), say: 'tail' },
        { d: 'M26 58Q40 46 55 54Q45 68 26 58Z', say: 'wing' },
        { d: clip(shape([78, 29], [93, 35], [78, 41]), BIRD_HEAD), say: 'beak' },
        { d: circle(71, 31, 2.2), say: 'eye' },
        { d: join(clip(line([39, 70], [39, 90]), [BIRD_BODY, BRANCH]), clip(line([50, 70], [50, 90]), [BIRD_BODY, BRANCH])), say: 'birdLegs' },
        { d: join(BRANCH, 'M80 86Q83 78 90 76Q89 84 80 86Z'), say: 'branch' },
      ],
    },
    {
      id: 'schildpad',
      ink: '#2fae5b',
      steps: [
        { d: SHELL, say: 'shell' },
        { d: RIM, say: 'rim' },
        {
          d: join(
            shape([59, 48], [54.5, 55.8], [45.5, 55.8], [41, 48], [45.5, 40.2], [54.5, 40.2]),
            clip(line([45.5, 40.2], [36, 28]), SHELL_SHAPE, { keep: 'inside' }),
            clip(line([54.5, 40.2], [64, 28]), SHELL_SHAPE, { keep: 'inside' }),
            line([45.5, 55.8], [42, 62]),
            line([54.5, 55.8], [58, 62]),
          ),
          say: 'pattern',
        },
        { d: clip(TURTLE_HEAD, [SHELL_SHAPE, RIM]), say: 'turtleHead' },
        { d: join('M22 70L22 79Q22 82 25 82L30 82Q33 82 33 79L33 70', 'M67 70L67 79Q67 82 70 82L75 82Q78 82 78 79L78 70'), say: 'feet' },
        { d: clip(shape([18, 64], [7, 67], [18, 68]), RIM), say: 'smallTail' },
        { d: join(circle(89, 51.5, 1.5), 'M86 57.5Q88.5 59.5 90.5 57.2'), say: 'face' },
      ],
    },
    {
      id: 'konijn',
      ink: '#8e5bd6',
      steps: [
        { d: BUN_HEAD, say: 'head' },
        { d: both(clip(BUN_EAR, BUN_HEAD)), say: 'longEars' },
        { d: both(line([40.6, 10.1], [43.2, 24.9])), say: 'innerEars' },
        { d: clip(BUN_BODY, BUN_HEAD), say: 'body' },
        { d: both(clip(ellipse(41, 88.5, 6, 3.6), BUN_BODY)), say: 'paws' },
        { d: clip(circle(66.5, 76, 4.5), BUN_BODY), say: 'bunTail' },
        { d: eyes(42, 6, 2.2), say: 'eyes' },
        { d: join(shape([48, 48], [52, 48], [50, 50.4]), nosey(50, 50.4, 4.2, 1.4)), say: 'noseMouth' },
      ],
    },
    {
      id: 'boot',
      ink: '#3a6fe8',
      steps: [
        { d: shape([14, 66], [86, 66], [76, 80], [24, 80]), say: 'hull' },
        { d: line([50, 66], [50, 12]), say: 'mast' },
        { d: line([50, 22], [22, 60], [50, 60]), say: 'sail' },
        { d: line([50, 28], [72, 60], [50, 60]), say: 'smallSail' },
        { d: line([50, 12], [61, 15], [50, 18]), say: 'flag' },
        { d: join(circle(35, 73, 2.6), circle(50, 73, 2.6), circle(65, 73, 2.6)), say: 'portholes' },
        { d: 'M8 88Q14 84 20 88Q26 92 32 88Q38 84 44 88Q50 92 56 88Q62 84 68 88Q74 92 80 88Q86 84 92 88', say: 'waves' },
        { d: 'M70 22Q74 17 78 21Q82 17 86 22', say: 'gull' },
      ],
    },
    {
      id: 'raket',
      ink: '#e5484d',
      steps: [
        { d: ROCKET, say: 'rocketBody' },
        { d: clip('M30 28Q50 35 70 28', ROCKET, { keep: 'inside' }), say: 'noseLine' },
        { d: circle(50, 46, 6), say: 'porthole' },
        { d: both('M40 58Q30 62 27 75L27 81L40 74'), say: 'fins' },
        { d: line([44, 76], [42, 81], [58, 81], [56, 76]), say: 'nozzle' },
        { d: 'M44.5 81Q45 89 50 94Q55 89 55.5 81', say: 'flame' },
        { d: join(star(20, 22, 8, 4, 0.36), star(80, 32, 6.5, 4, 0.36)), say: 'stars' },
      ],
    },
    {
      id: 'slak',
      ink: '#ff8a3d',
      steps: [
        { d: SNAIL_SHELL, say: 'snailShell' },
        { d: spiral(42, 52, 16.5, 2.5, 1.75, 90), say: 'spiral' },
        { d: clip(SNAIL_BODY, SNAIL_SHELL), say: 'snailBody' },
        {
          d: join(clip(line([74, 58], [70.5, 38]), [SNAIL_BODY, circle(70, 35.5, 2.6)]), circle(70, 35.5, 2.6), clip(line([80, 58], [84, 38]), [SNAIL_BODY, circle(84.5, 35.5, 2.6)]), circle(84.5, 35.5, 2.6)),
          say: 'feelers',
        },
        { d: join(circle(80, 64, 1.5), 'M77.5 70Q81 72.5 84.5 69.5'), say: 'face' },
      ],
    },
    {
      id: 'uil',
      ink: '#a0643b',
      steps: [
        { d: OWL, say: 'owlBody' },
        { d: both(clip(shape([29, 32], [23, 9], [42, 20]), OWL)), say: 'tufts' },
        { d: join(circle(40, 38, 8), circle(60, 38, 8)), say: 'bigEyes' },
        { d: eyes(39, 9, 3.2), say: 'pupils' },
        { d: shape([46, 50], [54, 50], [50, 56.5]), say: 'beak' },
        { d: both(clip('M16 46Q38 60 27 90', OWL, { keep: 'inside' })), say: 'wings' },
        { d: ellipse(50, 71, 12, 11), say: 'belly' },
        { d: both(join(...[[35, 33], [40, 40], [45, 47]].map(([x0, x1]) => clip(line([x0, 82], [x1, 93]), OWL)))), say: 'toes' },
      ],
    },
    {
      id: 'lieveheersbeestje',
      ink: '#e5484d',
      steps: [
        { d: BUG, say: 'bugBody' },
        { d: clip(BUG_HEAD, BUG), say: 'bugHead' },
        { d: line([50, 30], [50, 86]), say: 'middleLine' },
        { d: join(circle(38, 47, 4), circle(62, 47, 4), circle(35, 63, 4), circle(65, 63, 4), circle(42, 76, 3.6), circle(58, 76, 3.6)), say: 'spots' },
        { d: eyes(22, 4.5, 1.6), say: 'eyes' },
        { d: both(join(clip('M47 22Q44 12 37 10', [BUG_HEAD, circle(35.5, 9.5, 2.2)]), circle(35.5, 9.5, 2.2))), say: 'feelers' },
        { d: both(join(...[[204, 12, 214], [180, 12, 181], [156, 12, 148]].map(([a, len, dir]) => clip(line(onEllipse(50, 58, 22, 24, a), onEllipse(50, 58, 26 + len, 28 + len, dir)), BUG)))), say: 'bugLegs' },
      ],
    },
    {
      id: 'olifant',
      ink: '#7c8a9e',
      steps: [
        { d: ELE_HEAD, say: 'head' },
        { d: clip(ELE_BODY, ELE_HEAD), say: 'ovalBody' },
        {
          d: join(...[16, 29.5, 43.5, 57].map((x) => clip(`M${x} 50L${x} 83Q${x} 86 ${x + 3} 86L${x + 6} 86Q${x + 9} 86 ${x + 9} 83L${x + 9} 50`, [ELE_BODY, ELE_HEAD]))),
          say: 'fourLegs',
        },
        { d: clip(ribbon([74, 44], [84, 60], [80, 77], [91, 70], 10, 6), ELE_HEAD), say: 'elephantTrunk' },
        { d: `M${onEllipse(66, 38, 16, 16, 240).join(' ')}Q80 39 ${onEllipse(66, 38, 16, 16, 120).join(' ')}`, say: 'ear' },
        { d: join(clip('M18 52Q9 58 9.5 68', ELE_BODY), line([9.5, 68], [7, 72.5]), line([9.5, 68], [11.5, 72.8])), say: 'tail' },
        { d: circle(74.5, 33.5, 2), say: 'eye' },
      ],
    },
    {
      id: 'vlinder',
      ink: '#8e5bd6',
      steps: [
        { d: FLY_BODY, say: 'butterflyBody' },
        { d: FLY_HEAD, say: 'smallHead' },
        { d: both(clip(FLY_TOP, FLY_BODY)), say: 'topWings' },
        { d: both(clip(FLY_BOTTOM, FLY_BODY)), say: 'bottomWings' },
        { d: both(join(circle(26, 36, 4.6), circle(34, 73, 3.5))), say: 'dots' },
        { d: both(join(clip('M47 23Q43 13 36 10', [FLY_HEAD, circle(34.5, 9.5, 2.2)]), circle(34.5, 9.5, 2.2))), say: 'feelers' },
        { d: join(circle(46.8, 25.5, 1.3), circle(53.2, 25.5, 1.3), arc(50, 30, 3, 2.2, 20, 160)), say: 'happyFace' },
      ],
    },
];
