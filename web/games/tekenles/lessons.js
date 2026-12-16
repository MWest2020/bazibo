// Leren tekenen: the twenty drawings, each a lesson of 4 to 8 steps. All our own, in Bazibo's round and
// friendly style (no drawing app's or book's lessons, art or words copied; Mark, 2 Dec 2026: concepts only).
//
// A lesson is data: { id, ink, steps: [{ d, say }] }.
//   - id: never changes meaning (stars are kept under it, storage.js recordStars); a new drawing goes at the end.
//   - ink: the colour its picture in the menu is drawn in (the drawings differ by shape and by colour).
//   - d: the step's new line(s), SVG path data in a page of 100 x 100 (paths.js reads only M L H V C Q Z).
//   - say: the step's words, `tekenles.do.<say>` in strings.js (several drawings share "Teken twee oogjes.").
// Steps go from big to small: first the big shape ("een rondje: het hoofd"), then the parts on it, then the
// details, the way a child learns to see a drawing as shapes. Tested in tests/tekenles.test.js: 4 to 8 steps,
// every path read and inside the page, a word for every step in every language.
import { circle, ellipse, arc, line, shape, rbox, spiral, join } from './paths.js';

const eyes = (y, dx = 6, r = 2, cx = 50) => join(circle(cx - dx, y, r), circle(cx + dx, y, r));

export const LESSONS = Object.freeze(
  [
    {
      id: 'zon',
      ink: '#e08a00',
      steps: [
        { d: circle(50, 50, 18), say: 'sunCircle' },
        {
          d: join(
            ...[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
              const r = (a * Math.PI) / 180;
              return line([50 + 25 * Math.cos(r), 50 + 25 * Math.sin(r)], [50 + 35 * Math.cos(r), 50 + 35 * Math.sin(r)]);
            }),
          ),
          say: 'rays',
        },
        { d: eyes(46, 6, 2), say: 'eyes' },
        { d: arc(50, 52, 8, 6, 20, 160), say: 'smile' },
      ],
    },
    {
      id: 'mannetje',
      ink: '#3a6fe8',
      steps: [
        { d: circle(50, 22, 12), say: 'head' },
        { d: rbox(38, 36, 24, 28, 6), say: 'bodyBox' },
        { d: join(line([38, 42], [24, 56]), line([62, 42], [76, 56])), say: 'arms' },
        { d: join(line([44, 64], [40, 86]), line([56, 64], [60, 86])), say: 'legs' },
        { d: eyes(20, 4.5, 1.6), say: 'eyes' },
        { d: arc(50, 24, 5.5, 4, 25, 155), say: 'smile' },
      ],
    },
    {
      id: 'huis',
      ink: '#e5484d',
      steps: [
        { d: shape([24, 50], [24, 86], [76, 86], [76, 50]), say: 'walls' },
        { d: line([18, 52], [50, 22], [82, 52]), say: 'roof' },
        { d: line([44, 86], [44, 66], [56, 66], [56, 86]), say: 'door' },
        { d: join(shape([29, 58], [39, 58], [39, 68], [29, 68]), shape([61, 58], [71, 58], [71, 68], [61, 68])), say: 'windows' },
        { d: line([63, 39], [63, 25], [70, 25], [70, 33]), say: 'chimney' },
      ],
    },
    {
      id: 'vis',
      ink: '#2ec4b6',
      steps: [
        { d: ellipse(45, 50, 26, 17), say: 'fishBody' },
        { d: shape([70, 50], [86, 36], [86, 64]), say: 'tail' },
        { d: circle(31, 46, 3.5), say: 'eye' },
        { d: line([40, 34], [50, 25], [58, 35]), say: 'fin' },
        { d: join(circle(13, 36, 3), circle(9, 25, 2.2)), say: 'bubbles' },
      ],
    },
    {
      id: 'kat',
      ink: '#ff8a3d',
      steps: [
        { d: circle(50, 52, 24), say: 'head' },
        { d: join(line([32, 37], [30, 16], [45, 29]), line([55, 29], [70, 16], [68, 37])), say: 'catEars' },
        { d: join(ellipse(41, 47, 3, 4), ellipse(59, 47, 3, 4)), say: 'eyes' },
        { d: join(shape([47, 56], [53, 56], [50, 59.5]), 'M50 59.5Q47 64 43 61', 'M50 59.5Q53 64 57 61'), say: 'noseMouth' },
        { d: join(line([30, 57], [42, 59]), line([30, 64], [42, 62]), line([70, 57], [58, 59]), line([70, 64], [58, 62])), say: 'whiskers' },
      ],
    },
    {
      id: 'panda',
      ink: '#3b3b4a',
      steps: [
        { d: ellipse(50, 55, 28, 25), say: 'head' },
        { d: join(circle(28, 33, 8), circle(72, 33, 8)), say: 'roundEars' },
        { d: join(ellipse(39, 52, 7, 9), ellipse(61, 52, 7, 9)), say: 'patches' },
        { d: eyes(51, 10, 2.2), say: 'eyes' },
        { d: ellipse(50, 63, 4, 3), say: 'nose' },
        { d: join('M50 66Q46 71 42 68', 'M50 66Q54 71 58 68'), say: 'mouth' },
      ],
    },
    {
      id: 'auto',
      ink: '#e5484d',
      steps: [
        { d: rbox(12, 50, 76, 20, 5), say: 'carBody' },
        { d: line([26, 50], [34, 32], [66, 32], [76, 50]), say: 'cabin' },
        { d: join(shape([33, 47], [38, 36], [48, 36], [48, 47]), shape([52, 47], [52, 36], [63, 36], [68.5, 47])), say: 'windows' },
        { d: join(circle(30, 72, 9), circle(70, 72, 9)), say: 'wheels' },
        { d: join(circle(30, 72, 3), circle(70, 72, 3), ellipse(84, 57, 2.5, 2)), say: 'hubsLight' },
      ],
    },
    {
      id: 'bloem',
      ink: '#ff8fc7',
      steps: [
        { d: circle(50, 34, 8), say: 'centre' },
        {
          d: join(
            ...[270, 330, 30, 90, 150, 210].map((a) => {
              const r = (a * Math.PI) / 180;
              return circle(50 + 14.5 * Math.cos(r), 34 + 14.5 * Math.sin(r), 7);
            }),
          ),
          say: 'petals',
        },
        { d: 'M50 55.5Q46 70 50 88', say: 'stem' },
        { d: join('M48.5 72Q36 62 29 69Q37 78 48.5 72Z', 'M49.5 80Q62 70 70 76Q62 85 49.5 80Z'), say: 'leaves' },
        { d: line([28, 88], [72, 88]), say: 'ground' },
      ],
    },
    {
      id: 'boom',
      ink: '#2fae5b',
      steps: [
        { d: join(line([44, 88], [46, 61]), line([56, 88], [54, 61])), say: 'trunk' },
        { d: 'M46 61C26 64 16 46 29 39C26 24 43 16 52 24C61 14 79 22 74 37C88 44 81 63 54 61', say: 'crown' },
        { d: join(circle(38, 42, 3.5), circle(57, 33, 3.5), circle(64, 49, 3.5)), say: 'apples' },
        { d: line([22, 88], [78, 88]), say: 'ground' },
      ],
    },
    {
      id: 'hond',
      ink: '#a0643b',
      steps: [
        { d: ellipse(50, 50, 24, 28), say: 'head' },
        { d: join('M31 34Q12 35 15 66Q25 71 29 53', 'M69 34Q88 35 85 66Q75 71 71 53'), say: 'dogEars' },
        { d: eyes(45, 9, 3), say: 'eyes' },
        { d: ellipse(50, 58, 6, 4.5), say: 'nose' },
        { d: join(line([50, 62.5], [50, 67]), 'M50 67Q44 73 39 68', 'M50 67Q56 73 61 68'), say: 'mouth' },
        { d: 'M46 70.5Q50 81 54 70.5', say: 'tongue' },
      ],
    },
    {
      id: 'vogel',
      ink: '#3a6fe8',
      steps: [
        { d: circle(50, 52, 22), say: 'birdBody' },
        { d: shape([71, 46], [83, 50], [71.5, 55]), say: 'beak' },
        { d: circle(60, 44, 2.5), say: 'eye' },
        { d: 'M36 52Q48 45 57 56Q46 66 36 52Z', say: 'wing' },
        { d: line([29, 46], [15, 40], [20, 52], [15, 64], [30, 58]), say: 'tail' },
        { d: join(line([45, 73.5], [43, 86]), line([55, 73.5], [57, 86]), line([38, 86], [48, 86]), line([52, 86], [62, 86])), say: 'birdLegs' },
      ],
    },
    {
      id: 'schildpad',
      ink: '#2fae5b',
      steps: [
        { d: 'M20 62C20 30 80 30 80 62Z', say: 'shell' },
        { d: shape([43, 42], [57, 42], [62, 51], [57, 59], [43, 59], [38, 51]), say: 'pattern' },
        { d: circle(86, 54, 7), say: 'turtleHead' },
        { d: join('M28 62L28 72Q28 74 30 74L36 74Q38 74 38 72L38 62', 'M62 62L62 72Q62 74 64 74L70 74Q72 74 72 72L72 62'), say: 'feet' },
        { d: shape([20, 57], [11, 61], [20, 62]), say: 'smallTail' },
        { d: join(circle(88, 52, 1.4), 'M83.5 57Q87 59.5 90.5 56.5'), say: 'face' },
      ],
    },
    {
      id: 'konijn',
      ink: '#8e5bd6',
      steps: [
        { d: circle(50, 60, 20), say: 'head' },
        { d: join(ellipse(42, 27, 6, 15), ellipse(58, 27, 6, 15)), say: 'longEars' },
        { d: join(ellipse(42, 27, 2.5, 10), ellipse(58, 27, 2.5, 10)), say: 'innerEars' },
        { d: eyes(56, 7, 2.5), say: 'eyes' },
        { d: join(shape([47, 63], [53, 63], [50, 66]), 'M50 66Q46 71 43 68', 'M50 66Q54 71 57 68'), say: 'noseMouth' },
        { d: join(line([31, 62], [42, 64]), line([31, 68], [42, 67]), line([69, 62], [58, 64]), line([69, 68], [58, 67])), say: 'whiskers' },
      ],
    },
    {
      id: 'boot',
      ink: '#3a6fe8',
      steps: [
        { d: shape([16, 62], [84, 62], [72, 78], [28, 78]), say: 'hull' },
        { d: line([50, 62], [50, 16]), say: 'mast' },
        { d: shape([53, 20], [53, 58], [78, 58]), say: 'sail' },
        { d: shape([50, 16], [38, 20], [50, 24]), say: 'flag' },
        { d: 'M8 85Q16 79 24 85Q32 91 40 85Q48 79 56 85Q64 91 72 85Q80 79 88 85', say: 'waves' },
      ],
    },
    {
      id: 'raket',
      ink: '#e5484d',
      steps: [
        { d: 'M40 72L40 38C40 26 46 18 50 13C54 18 60 26 60 38L60 72Z', say: 'rocketBody' },
        { d: circle(50, 40, 6), say: 'porthole' },
        { d: join(shape([40, 56], [28, 75], [40, 72]), shape([60, 56], [72, 75], [60, 72])), say: 'fins' },
        { d: 'M44 72Q45 83 50 90Q55 83 56 72', say: 'flame' },
        { d: join(line([18, 20], [18, 28]), line([14, 24], [22, 24]), line([80, 30], [80, 38]), line([76, 34], [84, 34])), say: 'stars' },
      ],
    },
    {
      id: 'slak',
      ink: '#ff8a3d',
      steps: [
        { d: spiral(54, 46, 22, 3, 2.25, 90), say: 'snailShell' },
        { d: 'M84 70L26 70C14 70 12 55 23 53C30 52 32 56 32 61', say: 'snailBody' },
        { d: join(line([21, 54], [16, 41]), line([27, 53], [29, 40]), circle(16, 39, 2), circle(29, 38, 2)), say: 'feelers' },
        { d: join(circle(21, 60, 1.6), 'M18 64.5Q21 66.5 24 64.5'), say: 'face' },
      ],
    },
    {
      id: 'uil',
      ink: '#a0643b',
      steps: [
        { d: 'M30 80C24 50 30 26 50 26C70 26 76 50 70 80Z', say: 'owlBody' },
        { d: join(line([34, 33], [30, 18], [42, 27.5]), line([58, 27.5], [70, 18], [66, 33])), say: 'tufts' },
        { d: join(circle(41, 42, 8), circle(59, 42, 8)), say: 'bigEyes' },
        { d: eyes(42, 9, 3), say: 'pupils' },
        { d: shape([47, 51], [53, 51], [50, 57]), say: 'beak' },
        { d: join('M31 52Q41 62 35 76', 'M69 52Q59 62 65 76'), say: 'wings' },
        { d: join(line([43, 80], [42, 86]), line([47, 80], [47, 86]), line([53, 80], [53, 86]), line([57, 80], [58, 86])), say: 'toes' },
      ],
    },
    {
      id: 'lieveheersbeestje',
      ink: '#e5484d',
      steps: [
        { d: circle(50, 56, 24), say: 'bugBody' },
        { d: 'M40 34.2C40 21 60 21 60 34.2', say: 'bugHead' },
        { d: line([50, 32], [50, 80]), say: 'middleLine' },
        { d: join(circle(40, 49, 4), circle(60, 49, 4), circle(39, 65, 4), circle(61, 65, 4)), say: 'spots' },
        { d: join('M45 25Q42 17 36 15', 'M55 25Q58 17 64 15'), say: 'feelers' },
        { d: join(line([27, 48], [19, 44]), line([26, 59], [18, 59]), line([28, 70], [20, 74]), line([73, 48], [81, 44]), line([74, 59], [82, 59]), line([72, 70], [80, 74])), say: 'bugLegs' },
      ],
    },
    {
      id: 'olifant',
      ink: '#7c8a9e',
      steps: [
        { d: circle(50, 44, 20), say: 'head' },
        { d: join('M34 32C14 20 6 58 34 56', 'M66 32C86 20 94 58 66 56'), say: 'bigEars' },
        { d: 'M50 62C48 76 52 86 62 84', say: 'elephantTrunk' },
        { d: eyes(40, 8, 2.5), say: 'eyes' },
        { d: 'M45 24.5Q47 18 50 24Q53 18 55 24.5', say: 'hair' },
      ],
    },
    {
      id: 'vlinder',
      ink: '#8e5bd6',
      steps: [
        { d: ellipse(50, 52, 4, 20), say: 'butterflyBody' },
        { d: circle(50, 28, 4), say: 'smallHead' },
        { d: join('M46 44C30 18 10 24 16 42C20 54 36 54 46 48', 'M54 44C70 18 90 24 84 42C80 54 64 54 54 48'), say: 'topWings' },
        { d: join('M46 54C30 56 22 76 34 80C42 82 46 70 47 62', 'M54 54C70 56 78 76 66 80C58 82 54 70 53 62'), say: 'bottomWings' },
        { d: join('M48 24.5Q45 16 39 13', 'M52 24.5Q55 16 61 13'), say: 'feelers' },
        { d: join(circle(28, 38, 4), circle(72, 38, 4), circle(36, 70, 3), circle(64, 70, 3)), say: 'dots' },
      ],
    },
  ].map((l) => Object.freeze({ ...l, steps: Object.freeze(l.steps.map((s) => Object.freeze({ ...s }))) })),
);

/** The ids in order. */
export const LESSON_IDS = Object.freeze(LESSONS.map((l) => l.id));
/** The free part: the first six drawings (Mark's default, 15 Dec 2026: "gratis deel 6 tekeningen"). */
export const FREE_LESSONS = 6;
/** Every step's words: `tekenles.do.<say>`. */
export const SAYS = Object.freeze([...new Set(LESSONS.flatMap((l) => l.steps.map((s) => s.say)))]);
export const lessonById = (id) => LESSONS.find((l) => l.id === id) || null;
/** Is drawing `id` free? */
export const isFree = (id) => LESSON_IDS.indexOf(id) >= 0 && LESSON_IDS.indexOf(id) < FREE_LESSONS;
