// Verhalen (Stories): every page's picture as data. A scene is a background (art.js BACKGROUNDS)
// and things placed on it in order, later ones in front: [thing, x, y, scale, options], with (x, y)
// the thing's feet on a 400 x 300 page, `flip` to face left and `r` to turn it (degrees).
// Scene `<story>.<n>` belongs to page n of that story (stories.js); tests/verhalen.test.js checks
// that every page has its scene and every scene only uses things and backgrounds that exist.
//
// Nothing floats (Mark, 11 Dec 2026, on a sturgeon hanging in the air in front of the fishers: "dit wordt gezien
// als instant ai-slop"). Every thing stands on something, and the scene says what when it is not the obvious:
// a thing stands on the ground of its background (FLOORS) unless it is a mark (MARKS: a cloud, notes, a heart:
// no weight), or it lives on the water (AFLOAT). Anything else says so in its options, `on`:
//   'water'  in or on the water of the background (a heron wading, a frog swimming);
//   'air'    flying, jumping or falling: only with a pose for it (AIR_POSES);
//   'on'     standing or sitting on another thing of the scene, named by `by` (a bird on a bush, mice on a table);
//   'held'   held, carried or hanging, by the thing named in `by` (a fish on the fishers' pole, a mouse on a paw);
//   'perch'  on a branch the background draws (FLOORS[bg].perch);
//   'wall'   on a wall the background draws (a shelf on the kitchen wall).
// A thing on or held by another is drawn after it, in front (a rider after his horse, a bird after its post), unless it
// sits *in* it, `in: true` (fishers in a boat: drawn first, the hull's side in front of their legs), or rests behind it,
// `behind: true` (the carrying pole on the fishers' shoulders, behind their heads and hands). A window seen from
// outside is never a window on its own: it is in a wall that stands on the ground and runs out of the picture (WALLED).
// Mark, 13 Dec 2026, after this lint had passed them: "de broers zitten erin ipv erop gezadeld" and "er is een zwevend raam".
// tests/verhalen-scenes.test.js holds every scene to it, and keeps each story's characters in their colours.

/** Things without weight: they need nothing under them. */
export const MARKS = Object.freeze(['cloud', 'sparkles', 'notes', 'heart', 'love', 'zzz', 'bulb', 'confetti', 'wind', 'rumble', 'shake', 'stomp', 'speed', 'rain', 'sand', 'garland', 'dream', 'water', 'sling']);
/** Things that live on the water: their place is in the background's water. */
export const AFLOAT = Object.freeze(['boat', 'ship', 'sturgeon', 'lily', 'splash', 'ripples', 'reflection', 'sandbank', 'bridge']);
/** Things that are a piece of a building's wall with a window in it, seen from outside: the wall must stand on the
 *  ground and run out of the picture on both sides (tests/verhalen-scenes.test.js measures it). */
export const WALLED = Object.freeze(['nightWindow']);
/** Poses in which a thing may be in the air. */
export const AIR_POSES = Object.freeze(['fly', 'jump', 'float']);
/** The biggest a thing may be drawn on the far ground (perspective: far things are small). */
export const FAR_SCALE = 0.75;

// Where things can stand, per background, in the order the background paints them (the last region that holds a
// point decides what is there): ['ground' | 'far' | 'water' | 'perch' | 'wall', region], a region being the closed
// path the background fills (M, L, H, V, Q, T and their small letters) or an ellipse [cx, cy, rx, ry]. 'far' is the
// ground far off, behind the near ground: only small things (scale up to FAR_SCALE) stand there.
const grass232 = 'M0 232q120 -14 220 -4t180 -6V300H0z';
const floor236 = 'M0 236H400V300H0z';
const far232 = 'M0 192q100 -40 200 -10t200 -16V232H0z';
export const FLOORS = Object.freeze({
  meadow: [['far', far232], ['ground', grass232]],
  sunset: [['ground', grass232]],
  mountain: [['far', far232], ['ground', grass232]],
  oak: [['ground', grass232], ['perch', 'M72 110Q132 98 222 102V122Q132 116 72 132z']],
  picnic: [['ground', grass232]],
  wheatfield: [['ground', 'M0 236q120 -14 220 -4t180 -6V300H0z']],
  forest: [['ground', 'M0 230q200 -16 400 0V300H0z']],
  world: [['ground', 'M0 240q100 -30 200 0t200 -10V300H0z']],
  slope: [['ground', 'M0 180q160 10 400 80V300H0z']],
  burrow: [['ground', 'M10 260q190 -20 380 0V300H10z']],
  burrowDark: [['ground', 'M10 260q190 -20 380 0V300H10z']],
  room: [['ground', floor236]],
  kitchen: [['ground', floor236], ['wall', 'M0 0H400V236H0z']],
  warmroom: [['ground', floor236]],
  lake: [['ground', 'M0 232q140 -10 400 6V300H0z'], ['water', [270, 200, 170, 40]]],
  jungle: [['ground', 'M0 236q200 -14 400 0V300H0z']],
  party: [['ground', 'M0 230q50 -40 110 -16q50 -40 110 -6q60 -40 110 -4q40 -20 70 0V300H0z']],
  night: [['ground', 'M0 230q50 -40 110 -16q50 -40 110 -6q60 -40 110 -4q40 -20 70 0V300H0z']],
  sky: [],
  above: [['ground', 'M0 230q120 -24 220 -8t180 -10V300H0z'], ['water', [200, 262, 120, 22]]],
  pond: [['ground', 'M0 206q200 -16 400 0V300H0z'], ['water', [200, 250, 180, 40]]],
  harbour: [['water', 'M0 190h190q100 -14 210 -14V246H0z'], ['ground', 'M0 244H400V300H0z']],
  heath: [['ground', 'M0 236q140 -16 240 -4t160 -6V300H0z']],
  river: [['ground', 'M0 166h400v14H0z'], ['water', 'M0 180H400V300H0z'], ['ground', 'M0 254q200 -10 400 0V300H0z']],
  square: [['ground', 'M0 210h400V300H0z']],
  storm: [['ground', 'M0 186q200 -10 400 0v20H0z'], ['water', 'M0 204q200 -10 400 0V300H0z']],
  flood: [['ground', 'M0 150h400v30H0z'], ['water', 'M0 172q200 -6 400 0V300H0z']],
  dyke: [['ground', 'M160 186q120 -8 240 -4v14H160z'], ['water', 'M0 196q200 -10 400 0V300H0z'], ['ground', 'M0 186q80 -8 140 4l40 110H0z']],
  dykestorm: [['ground', 'M160 186q120 -8 240 -4v14H160z'], ['water', 'M0 196q200 -10 400 0V300H0z'], ['ground', 'M0 186q80 -8 140 4l40 110H0z']],
  hills: [['far', 'M0 170q70 -50 140 -10t130 -20t130 10V300H0z'], ['ground', 'M0 220q100 -40 200 -10t200 -6V300H0z']],
  dawn: [['far', 'M0 170q70 -50 140 -10t130 -20t130 10V300H0z'], ['ground', 'M0 220q100 -40 200 -10t200 -6V300H0z']],
  nighthills: [['far', 'M0 200q70 -50 140 -10t130 -20t130 10V300H0z'], ['ground', 'M0 240q100 -30 200 -6t200 -6V300H0z']],
  fields: [['ground', 'M0 230q200 -20 400 0V300H0z']],
  village: [['far', 'M0 196q200 -24 400 0V300H0z'], ['ground', 'M0 230q200 -20 400 0V300H0z']],
  ardennes: [['ground', 'M0 234q200 -20 400 0V300H0z']],
  brook: [['water', 'M0 214q200 -10 400 0V300H0z'], ['ground', 'M0 214q30 -12 64 -6V300H0z'], ['ground', 'M400 214q-30 -12 -64 -6V300H400z']],
  savanna: [['ground', 'M0 236q140 -14 400 0V300H0z']],
  frogpond: [['ground', 'M0 170q200 -20 400 0V300H0z'], ['water', [200, 236, 190, 56]]],
});

export const SCENES = Object.freeze({
  // De schildpad en de haas (Aesop)
  'schildpad.1': { bg: 'meadow', items: [['tree', 70, 236, 0.85], ['bush', 330, 246, 0.9], ['hare', 210, 250, 1.3, { pose: 'proud' }]] },
  'schildpad.2': { bg: 'meadow', items: [['bush', 50, 244, 0.8], ['tortoise', 140, 250, 1.1], ['hare', 290, 250, 1.15, { flip: true }]] },
  'schildpad.3': {
    bg: 'meadow',
    items: [
      ['bush', 64, 246, 1.1],
      ['bird', 64, 202, 1.1, { colour: '#4f8fe0', pose: 'sing', on: 'on', by: 'bush' }],
      ['frog', 372, 228, 0.85, { pose: 'sit' }],
      ['mouse', 326, 232, 0.7, { pose: 'wave' }],
      ['startLine', 170, 262, 1.3],
      ['tortoise', 120, 258, 0.95],
      ['hare', 228, 258, 0.95],
    ],
  },
  'schildpad.4': { bg: 'meadow', items: [['bush', 360, 240, 0.7], ['speed', 268, 250, 1], ['hare', 300, 252, 1.1, { pose: 'run' }], ['tortoise', 96, 256, 1]] },
  'schildpad.5': { bg: 'meadow', items: [['tree', 360, 232, 0.6], ['tortoise', 60, 236, 0.45], ['hare', 270, 256, 1.2, { flip: true }]] },
  'schildpad.6': { bg: 'meadow', items: [['tree', 110, 236, 1.1], ['hare', 112, 254, 1.05, { pose: 'sleep' }], ['zzz', 150, 196, 1.2], ['tortoise', 300, 256, 1]] },
  'schildpad.7': { bg: 'meadow', items: [['tree', 70, 230, 0.75], ['hare', 92, 252, 0.95, { pose: 'wake' }], ['finish', 336, 250, 1], ['tortoise', 290, 254, 0.8]] },
  'schildpad.8': {
    bg: 'meadow',
    items: [
      ['frog', 360, 246, 0.75, { pose: 'cheer' }],
      ['finish', 250, 252, 1.15],
      ['bird', 296, 160, 0.8, { colour: '#4f8fe0', pose: 'happy', on: 'on', by: 'finish' }],
      ['confetti', 250, 150, 1.2],
      ['tortoise', 250, 256, 0.95, { pose: 'happy' }],
      ['hare', 90, 256, 0.9, { pose: 'run' }],
    ],
  },
  'schildpad.9': { bg: 'sunset', items: [['bush', 370, 246, 0.8], ['tortoise', 110, 258, 1, { flip: true, pose: 'happy' }], ['hare', 220, 258, 1.05, { flip: true, pose: 'laugh' }]] },

  // Anansi en de pot vol slimme ideeën (the Akan, Ghana)
  'anansi.1': { bg: 'forest', items: [['tree', 50, 240, 1.2], ['tree', 350, 240, 1.2], ['web', 200, 130, 1.3, { tie: true, on: 'held', by: 'tree' }], ['spider', 200, 150, 1.25, { pose: 'wave', on: 'held', by: 'web' }]] },
  'anansi.2': {
    bg: 'forest',
    items: [
      ['sparkles', 90, 100, 1.2],
      ['sparkles', 320, 80, 1.1],
      ['bulb', 250, 150, 1],
      ['pot', 200, 254, 1.5, { open: true }],
      ['spider', 110, 254, 1.2, { pose: 'laugh' }],
    ],
  },
  'anansi.3': { bg: 'forest', items: [['tree', 310, 300, 1, { kind: 'big' }], ['spider', 150, 256, 1.35, { pose: 'wave', pot: 'front' }]] },
  'anansi.4': { bg: 'forest', items: [['tree', 220, 300, 1, { kind: 'big' }], ['spider', 220, 200, 1.25, { pose: 'climb', pot: 'front', on: 'on', by: 'tree' }]] },
  'anansi.5': { bg: 'forest', items: [['tree', 260, 300, 1, { kind: 'big' }], ['spider', 180, 258, 1.3, { pose: 'oops', pot: 'front' }], ['spider', 330, 258, 0.7, { small: true }]] },
  'anansi.6': { bg: 'forest', items: [['tree', 330, 300, 1, { kind: 'big' }], ['spider', 230, 258, 1.25, { pot: 'front' }], ['spider', 100, 258, 0.8, { pose: 'wave', small: true }], ['bulb', 96, 168, 1.1]] },
  'anansi.7': { bg: 'forest', items: [['tree', 240, 300, 1, { kind: 'big' }], ['spider', 240, 120, 1.15, { pose: 'climb', pot: 'back', on: 'on', by: 'tree' }], ['spider', 100, 258, 0.8, { pose: 'wave', small: true }]] },
  'anansi.8': { bg: 'world', items: [['wind', 120, 120, 1.1], ['potOpen', 250, 254, 1.3], ['spider', 120, 262, 1.1, { pose: 'laugh' }], ['sparkles', 320, 90, 1]] },
  'anansi.9': {
    bg: 'world',
    items: [
      ['sparkles', 90, 120, 1],
      ['sparkles', 230, 90, 1.2],
      ['sparkles', 340, 150, 0.9],
      ['spider', 160, 262, 1.1, { pose: 'wave' }],
      ['spider', 250, 262, 0.75, { pose: 'wave', small: true }],
    ],
  },

  // De rollende rijstbal (Omusubi kororin, Japan)
  'rijstbal.1': { bg: 'mountain', items: [['house', 70, 238, 1], ['person', 70, 258, 0.6, { who: 'grandma', pose: 'wave' }], ['tree', 350, 236, 0.9, { kind: 'pine' }], ['person', 240, 262, 1.25, { who: 'grandpa', pose: 'walk' }]] },
  'rijstbal.2': { bg: 'slope', items: [['tree', 56, 192, 1, { kind: 'pine' }], ['person', 118, 214, 1.1, { who: 'grandpa', pose: 'sit' }], ['riceball', 280, 250, 1.1, { pose: 'roll', r: 40 }], ['speed', 250, 248, 0.6]] },
  'rijstbal.3': { bg: 'mountain', items: [['bush', 60, 244, 0.9], ['hole', 250, 258, 1.4], ['riceball', 196, 256, 1, { pose: 'roll', r: 25 }], ['notes', 270, 220, 1.3]] },
  'rijstbal.4': { bg: 'mountain', items: [['person', 130, 262, 1.2, { who: 'grandpa', pose: 'give' }], ['riceball', 210, 256, 0.9, { pose: 'roll', r: 20 }], ['hole', 280, 258, 1.3], ['notes', 300, 220, 1.2]] },
  'rijstbal.5': { bg: 'mountain', items: [['hole', 210, 252, 1.6], ['person', 210, 262, 1.15, { who: 'grandpa', pose: 'slide' }], ['hole', 210, 252, 1.6, { front: true }], ['notes', 310, 200, 1]] },
  'rijstbal.6': {
    bg: 'burrow',
    items: [
      ['person', 200, 268, 1.05, { who: 'grandpa', pose: 'stand' }],
      ['mouse', 80, 270, 1, { pose: 'wave' }],
      ['mouse', 130, 274, 0.75, { pose: 'stand', fur: '#cdb8a4' }],
      ['mouse', 280, 272, 0.95, { pose: 'wave', fur: '#cdb8a4' }],
      ['mouse', 330, 276, 0.7, { pose: 'stand' }],
      ['riceball', 160, 282, 0.7],
    ],
  },
  'rijstbal.7': {
    bg: 'burrow',
    items: [
      ['mortar', 170, 270, 1.3],
      ['mouse', 110, 272, 1, { pose: 'pound' }],
      ['mouse', 236, 272, 0.9, { pose: 'dance', fur: '#cdb8a4' }],
      ['person', 316, 270, 1, { who: 'grandpa', pose: 'dance' }],
      ['notes', 200, 140, 1.2],
    ],
  },
  'rijstbal.8': {
    bg: 'burrow',
    items: [
      ['mouse', 120, 272, 1.05, { pose: 'hold' }],
      ['box', 120, 214, 1, { on: 'held', by: 'mouse' }],
      ['mouse', 60, 276, 0.75, { pose: 'wave', fur: '#cdb8a4' }],
      ['person', 260, 270, 1.05, { who: 'grandpa', pose: 'give' }],
      ['mouse', 340, 276, 0.75, { pose: 'wave' }],
    ],
  },
  'rijstbal.9': {
    bg: 'room',
    items: [
      ['table', 150, 268, 1.2],
      ['box', 120, 242, 0.9, { open: true }],
      ['cakes', 190, 242, 0.9],
      ['person', 60, 282, 0.95, { who: 'grandpa', pose: 'give' }],
      ['person', 240, 282, 0.95, { who: 'grandma', pose: 'give' }],
      ['person', 340, 282, 0.8, { who: 'neighbour', pose: 'wave' }],
    ],
  },

  // De rollende rijstbal, deel 2: the neighbour (Omusubi kororin's second half, in a gentle telling; flag verhalen-omusubi2)
  'rijstbal2.1': {
    bg: 'mountain',
    items: [
      ['house', 70, 238, 1],
      ['person', 140, 262, 1, { who: 'grandpa', pose: 'hold' }],
      ['box', 140, 240, 0.75, { open: true }],
      ['person', 205, 262, 0.95, { who: 'grandma', pose: 'wave' }],
      ['bush', 286, 254, 0.9],
      ['person', 334, 266, 1.1, { who: 'neighbour', pose: 'lean', flip: true }],
    ],
  },
  'rijstbal2.2': { bg: 'mountain', items: [['tree', 350, 236, 0.9, { kind: 'pine' }], ['person', 120, 262, 1.2, { who: 'neighbour', pose: 'give' }], ['riceball', 196, 256, 0.9, { pose: 'roll', r: 25 }], ['hole', 260, 258, 1.3], ['notes', 290, 216, 1.2]] },
  'rijstbal2.3': { bg: 'mountain', items: [['hole', 210, 252, 1.6], ['person', 210, 262, 1.15, { who: 'neighbour', pose: 'slide' }], ['hole', 210, 252, 1.6, { front: true }]] },
  'rijstbal2.4': {
    bg: 'burrow',
    items: [
      ['mouse', 80, 272, 0.95, { pose: 'dance' }],
      ['mouse', 140, 276, 0.75, { pose: 'dance', fur: '#cdb8a4' }],
      ['person', 220, 268, 1.05, { who: 'neighbour', pose: 'stand' }],
      ['mouse', 300, 272, 0.95, { pose: 'dance', fur: '#cdb8a4' }],
      ['mouse', 350, 276, 0.7, { pose: 'dance' }],
      ['notes', 200, 130, 1.2],
    ],
  },
  'rijstbal2.5': {
    bg: 'burrow',
    items: [
      ['box', 270, 270, 0.9],
      ['box', 320, 270, 0.9],
      ['box', 295, 245, 0.9, { on: 'on', by: 'box' }],
      ['person', 170, 268, 1.05, { who: 'neighbour', pose: 'lean' }],
      ['mouse', 70, 274, 0.8, { pose: 'dance' }],
    ],
  },
  'rijstbal2.6': {
    bg: 'burrow',
    items: [
      ['person', 200, 268, 1.1, { who: 'neighbour', pose: 'meow' }],
      ['mouse', 80, 274, 0.9, { pose: 'wonder' }],
      ['mouse', 320, 274, 0.85, { pose: 'wonder', fur: '#cdb8a4' }],
      ['box', 360, 272, 0.7],
    ],
  },
  'rijstbal2.7': {
    bg: 'burrowDark',
    items: [
      ['person', 200, 270, 1.05, { who: 'neighbour', pose: 'lost' }],
      ['box', 330, 274, 0.8],
      ['mouse', 330, 250, 0.7, { pose: 'hide', fur: '#cdb8a4' }],
      ['mouse', 70, 276, 0.7, { pose: 'hide' }],
    ],
  },
  'rijstbal2.8': { bg: 'mountain', items: [['bush', 340, 246, 0.9], ['hole', 140, 258, 1.3], ['person', 230, 264, 1.2, { who: 'neighbour', pose: 'sorry' }], ['sand', 230, 166, 1]] },
  'rijstbal2.9': {
    bg: 'room',
    items: [
      ['table', 190, 268, 1.2],
      ['cakes', 190, 242, 0.9],
      ['person', 90, 282, 0.95, { who: 'grandpa', pose: 'give' }],
      ['person', 300, 282, 0.95, { who: 'neighbour', pose: 'stand' }],
    ],
  },
  'rijstbal2.10': {
    bg: 'mountain',
    items: [
      ['person', 110, 262, 1.15, { who: 'neighbour', pose: 'give' }],
      ['riceball', 175, 254, 0.8],
      ['hole', 250, 258, 1.4],
      ['mouse', 250, 262, 0.75, { pose: 'wave' }],
      ['hole', 250, 258, 1.4, { front: true }],
      ['notes', 300, 200, 1.2],
    ],
  },

  // De olifanten en de muizen (the Panchatantra, India)
  'olifanten.1': {
    bg: 'lake',
    items: [
      ['hole', 80, 262, 0.8],
      ['hole', 200, 272, 0.8],
      ['hole', 330, 264, 0.8],
      ['mouse', 70, 262, 0.8, { pose: 'wave' }],
      ['mouse', 130, 272, 0.65, { fur: '#cdb8a4' }],
      ['mouse', 210, 272, 0.75],
      ['mouse', 320, 264, 0.7, { pose: 'wave', fur: '#cdb8a4' }],
    ],
  },
  'olifanten.2': {
    bg: 'lake',
    items: [
      ['elephant', 262, 246, 0.8],
      ['elephant', 120, 256, 1.05],
      ['stomp', 90, 258, 1],
      ['stomp', 150, 258, 1],
      ['mouse', 350, 270, 0.55, { pose: 'wonder' }],
    ],
  },
  'olifanten.3': {
    bg: 'lake',
    items: [
      ['elephant', 20, 260, 1.1],
      ['shake', 200, 274, 1.2],
      ['hole', 210, 270, 0.9],
      ['hole', 330, 262, 0.9],
      ['mouse', 220, 268, 0.65, { pose: 'wonder' }],
      ['mouse', 320, 262, 0.6, { pose: 'wonder', fur: '#cdb8a4' }],
    ],
  },
  'olifanten.4': { bg: 'lake', items: [['elephant', 290, 256, 1.3, { flip: true }], ['mouse', 130, 264, 0.6, { pose: 'wave' }]] },
  'olifanten.5': { bg: 'lake', items: [['elephant', 290, 256, 1.25, { flip: true, pose: 'trunkup' }], ['mouse', 130, 264, 0.6, { pose: 'dance' }]] },
  'olifanten.6': {
    bg: 'jungle',
    items: [
      ['elephant', 130, 262, 0.95, { pose: 'stuck' }],
      ['elephant', 290, 262, 0.95, { flip: true, pose: 'stuck' }],
      ['vines', 112, 254, 1, { w: 104, h: 56 }],
      ['vines', 308, 254, 1, { w: 104, h: 56 }],
    ],
  },
  'olifanten.7': {
    bg: 'lake',
    items: [
      ['elephant', 120, 256, 0.95, { pose: 'run' }],
      ['mouse', 290, 266, 0.6, { pose: 'wonder' }],
      ['mouse', 325, 270, 0.55, { fur: '#cdb8a4' }],
      ['mouse', 356, 266, 0.55, { pose: 'wonder' }],
    ],
  },
  'olifanten.8': {
    bg: 'jungle',
    items: [
      ['elephant', 210, 258, 1.05, { pose: 'stuck' }],
      ['vines', 196, 250, 1, { w: 116, h: 58, cut: true }],
      ['mouse', 140, 268, 0.65, { pose: 'gnaw' }],
      ['mouse', 282, 268, 0.65, { pose: 'gnaw', fur: '#cdb8a4' }],
      ['mouse', 172, 160, 0.65, { pose: 'gnaw', on: 'on', by: 'elephant' }],
      ['mouse', 222, 156, 0.65, { pose: 'gnaw', fur: '#cdb8a4', on: 'on', by: 'elephant' }],
    ],
  },
  'olifanten.9': {
    bg: 'lake',
    items: [
      ['elephant', 120, 256, 0.95, { pose: 'trunkup' }],
      ['elephant', 290, 256, 0.95, { flip: true, pose: 'trunkup' }],
      ['mouse', 104, 182, 0.6, { pose: 'dance', on: 'on', by: 'elephant' }],
      ['mouse', 300, 182, 0.6, { pose: 'dance', fur: '#cdb8a4', on: 'on', by: 'elephant' }],
      ['mouse', 205, 270, 0.6, { pose: 'wave' }],
      ['heart', 205, 150, 1.2],
    ],
  },

  // Het feest in de wolken (Festa no céu, Brazil)
  'feest.1': {
    bg: 'party',
    items: [
      ['parrot', 90, 236, 1.3, { pose: 'dance' }],
      ['toucan', 200, 236, 1.3, { pose: 'dance' }],
      ['heron', 310, 238, 0.95, { pose: 'dance' }],
      ['notes', 160, 110, 1],
    ],
  },
  'feest.2': {
    bg: 'pond',
    items: [
      ['parrot', 250, 110, 1, { pose: 'fly', on: 'air' }],
      ['toucan', 330, 150, 0.9, { pose: 'fly', on: 'air' }],
      ['lily', 300, 260, 0.9],
      ['toad', 120, 204, 1.5, { pose: 'hope' }],
    ],
  },
  'feest.3': { bg: 'pond', items: [['heron', 290, 216, 1.15, { on: 'water' }], ['guitar', 176, 202, 1, { r: -14 }], ['toad', 130, 160, 0.9, { pose: 'jump', on: 'air' }]] },
  'feest.4': { bg: 'sky', items: [['heron', 190, 150, 1.4, { pose: 'fly', carry: true, peek: true, on: 'air' }]] },
  'feest.5': {
    bg: 'party',
    items: [
      ['guitar', 346, 222, 0.7, { r: -90 }],
      ['parrot', 300, 232, 1.2, { pose: 'wow' }],
      ['toucan', 80, 232, 1.1, { pose: 'wow' }],
      ['confetti', 200, 120, 1.3],
      ['toad', 200, 228, 1.5, { pose: 'jump' }],
    ],
  },
  'feest.6': {
    bg: 'night',
    items: [
      ['parrot', 80, 236, 1.1, { pose: 'dance' }],
      ['heron', 320, 238, 0.85, { pose: 'dance' }],
      ['toad', 200, 232, 1.5, { pose: 'dance' }],
      ['notes', 140, 150, 1.1],
      ['notes', 270, 140, 1],
    ],
  },
  'feest.7': { bg: 'above', items: [['heron', 250, 100, 1.2, { pose: 'fly', carry: true, tilt: 30, on: 'air' }], ['toad', 160, 186, 1, { pose: 'float', on: 'air' }]] },
  'feest.8': { bg: 'pond', items: [['lily', 290, 262, 1], ['splash', 180, 256, 1.1], ['toad', 180, 252, 1.2, { pose: 'float', on: 'water' }]] },
  'feest.9': {
    bg: 'pond',
    items: [
      ['heron', 320, 236, 0.85, { on: 'water' }],
      ['lily', 190, 262, 1.5, { flower: false }],
      ['toad', 190, 254, 1.3, { pose: 'laugh', on: 'on', by: 'lily' }],
      ['parrot', 92, 210, 1],
      ['toucan', 160, 116, 0.9, { pose: 'fly', on: 'air' }],
    ],
  },

  // ---- Uit de Lage Landen (flag verhalen-lage-landen; the things and backgrounds in art-ll.js) ----

  // Het vrouwtje van Stavoren (Friesland)
  'stavoren.1': { bg: 'harbour', items: [['ship', 300, 236, 0.75], ['sparkles', 170, 150, 1], ['folk', 110, 284, 1.15, { who: 'lady', pose: 'wave' }]] },
  'stavoren.2': { bg: 'harbour', items: [['ship', 310, 236, 0.75], ['folk', 90, 284, 1.1, { who: 'lady', pose: 'point' }], ['folk', 190, 286, 1.05, { who: 'captain' }]] },
  'stavoren.3': { bg: 'harbour', items: [['ship', 310, 236, 0.75, { load: true }], ['sack', 40, 286, 0.9], ['sack', 74, 290, 0.9, { open: true }], ['sack', 236, 288, 0.9], ['folk', 150, 288, 1.05, { who: 'captain', pose: 'think' }]] },
  'stavoren.4': { bg: 'harbour', items: [['ship', 320, 236, 0.75, { load: true }], ['folk', 100, 284, 1.15, { who: 'lady', pose: 'point', face: 'oh' }], ['folk', 220, 288, 1, { who: 'captain', face: 'oh' }]] },
  'stavoren.5': { bg: 'harbour', items: [['ship', 330, 236, 0.7, { load: true }], ['folk', 60, 284, 1.05, { who: 'lady', face: 'quiet' }], ['folk', 170, 288, 1.05, { who: 'captain', pose: 'share' }], ['bread', 250, 290, 0.9]] },
  'stavoren.6': {
    bg: 'harbour',
    items: [
      ['ship', 270, 236, 0.8, { load: true }],
      ['sack', 358, 230, 0.5, { r: 30, on: 'water' }],
      ['splash', 360, 232, 0.6],
      ['folk', 60, 286, 0.95, { who: 'townA', face: 'quiet' }],
      ['folk', 130, 288, 0.95, { who: 'townB', face: 'quiet' }],
      ['folk', 196, 286, 0.95, { who: 'townC', face: 'quiet' }],
    ],
  },
  'stavoren.7': { bg: 'harbour', items: [['sandbank', 290, 236, 1.2, { sprouts: true }], ['folk', 90, 286, 1.05, { who: 'townC', pose: 'point', face: 'oh' }], ['folk', 170, 288, 0.95, { who: 'townA', face: 'oh' }]] },
  'stavoren.8': { bg: 'harbour', items: [['ship', 356, 206, 0.4], ['sandbank', 280, 236, 1.3, { sprouts: true }], ['folk', 100, 286, 1.15, { who: 'lady', face: 'quiet' }]] },
  'stavoren.9': {
    bg: 'harbour',
    items: [
      ['sandbank', 310, 236, 1, { sprouts: true }],
      ['folk', 90, 284, 1.1, { who: 'lady', pose: 'share', face: 'happy' }],
      ['bread', 160, 288, 0.9],
      ['folk', 236, 288, 0.95, { who: 'townA', pose: 'wave', face: 'happy' }],
      ['folk', 300, 290, 0.95, { who: 'kidA', pose: 'up', face: 'happy' }],
      ['folk', 352, 288, 0.95, { who: 'townB', face: 'happy' }],
    ],
  },

  // De Kamper steur (Overijssel)
  'steur.1': { bg: 'river', items: [['folk', 108, 214, 0.75, { who: 'fisherA', pose: 'wave', on: 'on', by: 'boat', in: true }], ['folk', 146, 214, 0.75, { who: 'fisherB', on: 'on', by: 'boat', in: true }], ['boat', 180, 236, 1.4]] },
  // the catch lies across the boat, on its side (Mark, 11 Dec 2026: "de vis zweeft voor de mensen... niets houdt hem vast")
  'steur.2': {
    bg: 'river',
    items: [
      ['folk', 112, 214, 0.75, { who: 'fisherA', pose: 'up', face: 'oh', on: 'on', by: 'boat', in: true }], // both inside the hull, none of a foot under it
      ['folk', 146, 214, 0.75, { who: 'fisherB', pose: 'up', face: 'oh', on: 'on', by: 'boat', in: true }],
      ['boat', 180, 236, 1.5, { sail: false }],
      ['sturgeon', 220, 191, 1, { pose: 'held', on: 'on', by: 'boat' }],
    ],
  },
  // carried to town on a pole over the fishers' shoulders, the fish in two rope loops
  'steur.3': {
    bg: 'river',
    items: [
      ['folk', 84, 290, 1.05, { who: 'mayor', pose: 'point' }],
      ['yoke', 275, 238, 1, { w: 150, h: 8, on: 'held', by: 'folk', behind: true }],
      ['folk', 200, 292, 0.9, { who: 'fisherA', pose: 'point' }],
      ['folk', 350, 292, 0.9, { who: 'fisherB', pose: 'point', flip: true }],
      ['sturgeon', 275, 283, 0.8, { pose: 'held', on: 'held', by: 'yoke' }],
      ['sling', 275, 238, 1, { h: 8, fh: 36 }],
    ],
  },
  'steur.4': { bg: 'river', items: [['sturgeon', 300, 236, 0.75], ['water', 300, 222, 1, { w: 140 }], ['folk', 90, 290, 1.05, { who: 'mayor', pose: 'point' }], ['folk', 190, 292, 0.9, { who: 'townC', face: 'oh' }]] },
  'steur.5': { bg: 'river', items: [['folk', 110, 290, 1.05, { who: 'mayor', pose: 'think' }], ['bulb', 150, 186, 1.4], ['folk', 230, 292, 0.9, { who: 'fisherA', pose: 'think' }], ['folk', 310, 292, 0.9, { who: 'fisherB' }]] },
  // the bell round its neck while the fishers still carry it on the pole; the mayor is pleased
  'steur.6': {
    bg: 'river',
    items: [
      ['folk', 70, 290, 1.05, { who: 'mayor', pose: 'up', face: 'happy' }],
      ['yoke', 255, 238, 1, { w: 150, h: 8, on: 'held', by: 'folk', behind: true }],
      ['folk', 180, 292, 0.9, { who: 'fisherA', pose: 'point', face: 'happy' }],
      ['folk', 330, 292, 0.9, { who: 'fisherB', pose: 'point', face: 'happy', flip: true }],
      ['sturgeon', 255, 283, 0.8, { bell: true, pose: 'held', on: 'held', by: 'yoke' }],
      ['sling', 255, 238, 1, { h: 8, fh: 36 }],
    ],
  },
  'steur.7': { bg: 'river', items: [['sturgeon', 320, 236, 0.7, { bell: true }], ['water', 320, 224, 1, { w: 130 }], ['splash', 250, 232, 0.6], ['folk', 80, 292, 0.95, { who: 'fisherA' }], ['folk', 150, 290, 1, { who: 'mayor', pose: 'wave' }]] },
  'steur.8': {
    bg: 'river',
    items: [
      ['folk', 70, 292, 0.95, { who: 'fisherA', face: 'happy' }],
      ['folk', 160, 290, 1.05, { who: 'mayor', pose: 'up', face: 'happy' }],
      ['folk', 250, 292, 0.95, { who: 'fisherB', face: 'happy' }],
      ['folk', 330, 292, 0.9, { who: 'kidB', pose: 'up', face: 'happy' }],
    ],
  },
  'steur.9': {
    bg: 'square',
    items: [
      ['folk', 70, 286, 1.05, { who: 'mayor', pose: 'up', face: 'happy' }],
      ['table', 206, 288, 1.1], // the pancakes on a table, a plate of them as big as a plate
      ['pancakes', 206, 260, 1, { on: 'on', by: 'table' }],
      ['folk', 300, 286, 0.95, { who: 'fisherB', pose: 'wave', face: 'happy' }],
      ['folk', 360, 290, 0.9, { who: 'kidA', pose: 'up', face: 'happy' }],
      ['folk', 140, 290, 0.9, { who: 'kidB', face: 'happy' }],
    ],
  },

  // De reuzen en de hunebedden (Drenthe)
  'hunebed.1': { bg: 'heath', items: [['icon', 200, 270, 2.1, { id: 'DR' }]] },
  'hunebed.2': { bg: 'heath', items: [['icon', 270, 262, 1.6, { id: 'DR' }], ['folk', 70, 276, 1, { who: 'grandpa' }], ['folk', 136, 280, 1.05, { who: 'fenna', pose: 'point' }], ['folk', 176, 282, 1.05, { who: 'jelle' }]] },
  'hunebed.3': { bg: 'heath', items: [['icon', 310, 256, 1.2, { id: 'DR' }], ['folk', 100, 276, 1.05, { who: 'grandpa', pose: 'up' }], ['folk', 186, 282, 1.05, { who: 'fenna', face: 'oh' }], ['folk', 228, 282, 1.05, { who: 'jelle', face: 'oh' }]] },
  'hunebed.4': { bg: 'heath', items: [['icon', 336, 262, 0.9, { id: 'DR' }], ['giant', 210, 280, 0.86, { pose: 'lift' }], ['folk', 70, 284, 1, { who: 'jelle', face: 'happy' }]] },
  'hunebed.5': { bg: 'heath', items: [['icon', 296, 258, 1.15, { id: 'DR' }], ['folk', 100, 276, 1.05, { who: 'grandpa', pose: 'point' }], ['folk', 176, 282, 1.05, { who: 'fenna' }], ['folk', 216, 282, 1.05, { who: 'jelle' }]] },
  'hunebed.6': { bg: 'heath', items: [['stones', 270, 270, 1.6], ['dream', 190, 110, 1.3], ['elephant', 196, 120, 0.32, { on: 'held', by: 'dream' }], ['folk', 90, 282, 1.1, { who: 'fenna', pose: 'up', face: 'oh' }]] },
  'hunebed.7': {
    bg: 'heath',
    items: [
      ['log', 280, 280, 0.9],
      ['stones', 280, 262, 1],
      ['folk', 70, 284, 0.95, { who: 'townA', pose: 'pull' }],
      ['folk', 130, 284, 0.95, { who: 'townB', pose: 'pull' }],
      ['folk', 190, 284, 0.95, { who: 'townC', pose: 'pull' }],
      ['rope', 40, 232, 1, { len: 210, on: 'held', by: 'folk' }],
    ],
  },
  'hunebed.8': { bg: 'heath', items: [['pebble', 200, 274, 1.7], ['folk', 150, 284, 1.15, { who: 'fenna', pose: 'point', face: 'happy' }], ['folk', 250, 284, 1.15, { who: 'jelle', pose: 'point', face: 'happy', flip: true }]] },
  'hunebed.9': { bg: 'heath', items: [['icon', 310, 256, 1.15, { id: 'DR' }], ['folk', 90, 276, 1.05, { who: 'grandpa', face: 'happy' }], ['folk', 160, 282, 1.05, { who: 'jelle', pose: 'up', face: 'happy' }], ['folk', 206, 282, 1.05, { who: 'fenna', pose: 'wave', face: 'happy' }]] },

  // Het kindje en de kat (Kinderdijk, Zuid-Holland)
  'kinderdijk.1': { bg: 'storm', items: [['icon', 90, 194, 0.7, { id: 'ZH' }], ['icon', 320, 193, 0.6, { id: 'ZH' }], ['rain', 200, 210, 1]] },
  'kinderdijk.2': {
    bg: 'dykestorm',
    items: [
      ['cow', 36, 200, 0.55], // its head shows: the people stand beside it, not in front of it
      ['folk', 88, 214, 0.75, { who: 'townA' }],
      ['folk', 122, 218, 0.7, { who: 'kidB' }],
      ['folk', 150, 230, 0.75, { who: 'townB', pose: 'wave' }],
      ['hen', 112, 244, 0.6],
    ],
  },
  'kinderdijk.3': { bg: 'dyke', items: [['cradle', 300, 250, 0.55, { float: true }], ['folk', 60, 214, 0.8, { who: 'townC', pose: 'point', face: 'oh' }], ['folk', 120, 222, 0.75, { who: 'townA', face: 'oh' }]] },
  'kinderdijk.4': { bg: 'flood', items: [['cradle', 200, 252, 1.3, { float: true }]] },
  'kinderdijk.5': { bg: 'flood', items: [['cradle', 200, 252, 1.3, { float: true, r: -6 }], ['cat', 236, 210, 1, { on: 'on', by: 'cradle' }]] },
  'kinderdijk.6': { bg: 'flood', items: [['cradle', 200, 252, 1.3, { float: true, r: 6 }], ['cat', 160, 206, 1, { pose: 'jump', flip: true, on: 'air' }]] },
  'kinderdijk.7': { bg: 'dyke', items: [['folk', 70, 214, 0.85, { who: 'townA', pose: 'point' }], ['pole', 110, 166, 1, { dx: 112, dy: 34, on: 'held', by: 'folk' }], ['cradle', 260, 252, 0.9, { float: true }], ['cat', 284, 222, 0.7, { on: 'on', by: 'cradle' }]] },
  // the cradle pulled up onto the dyke, the cat on its foot end
  'kinderdijk.8': { bg: 'dyke', items: [['folk', 40, 214, 0.75, { who: 'townB', pose: 'hold', face: 'happy' }], ['folk', 96, 218, 0.72, { who: 'townA', pose: 'wave', face: 'happy' }], ['cradle', 92, 284, 1.1, { baby: true }], ['cat', 132, 246, 0.85, { pose: 'nuzzle', on: 'on', by: 'cradle' }]] },
  'kinderdijk.9': { bg: 'warmroom', items: [['stove', 330, 266, 1.1], ['cradle', 120, 268, 1, { baby: true }], ['milk', 214, 270, 1.1], ['cat', 260, 270, 1, { pose: 'nuzzle' }], ['love', 262, 196, 1]] },

  // De aardmannetjes die potten leenden (Limburg)
  'aardmannetjes.1': {
    bg: 'hills',
    items: [
      ['icon', 350, 176, 0.55, { id: 'LI' }],
      ['farmhouse', 200, 240, 1.2],
      ['folk', 80, 282, 0.95, { who: 'mum' }],
      ['folk', 320, 282, 0.95, { who: 'dad' }],
      ['folk', 140, 286, 1.05, { who: 'lotte', pose: 'wave' }],
    ],
  },
  'aardmannetjes.2': { bg: 'kitchen', items: [['shelf', 140, 160, 1.2, { empty: true, on: 'wall' }], ['folk', 280, 282, 1.25, { who: 'lotte', pose: 'up', face: 'oh' }]] },
  'aardmannetjes.3': { bg: 'kitchen', items: [['shelf', 140, 160, 1.2, { on: 'wall' }], ['sparkles', 150, 96, 1], ['folk', 280, 282, 1.25, { who: 'lotte', face: 'happy' }]] },
  // Lotte at the window of the farmhouse, seen from outside: the window in the house's wall, which stands on the ground (Mark, 13 Dec 2026:
  // "er is een zwevend raam"); she stands inside, the sill and the wall under it in front of her
  'aardmannetjes.4': { bg: 'nighthills', items: [['nightWindow', 200, 300, 0.9], ['folk', 200, 300, 1.3, { who: 'lotte', face: 'oh', on: 'on', by: 'nightWindow' }], ['nightWindow', 200, 300, 0.9, { sill: true }]] },
  'aardmannetjes.5': {
    bg: 'nighthills',
    items: [
      ['earthling', 100, 272, 1.8, { carry: 'pan' }],
      ['earthling', 200, 276, 1.7, { coat: '#6a7a4a', carry: 'pan' }],
      ['earthling', 300, 272, 1.8, { coat: '#9a5a3a', pose: 'wave' }],
    ],
  },
  'aardmannetjes.6': {
    bg: 'nighthills',
    items: [
      ['hillDoor', 280, 262, 1.1],
      ['earthling', 170, 272, 1.05, { carry: 'pan' }],
      ['earthling', 224, 268, 1, { coat: '#6a7a4a', carry: 'pan' }],
    ],
  },
  'aardmannetjes.7': {
    bg: 'dawn',
    items: [
      ['farmhouse', 320, 196, 0.5],
      ['earthling', 110, 272, 1.5, { pose: 'polish', carry: 'pan' }],
      ['earthling', 200, 276, 1.4, { coat: '#9a5a3a', pose: 'polish', carry: 'pan' }],
    ],
  },
  'aardmannetjes.8': { bg: 'dawn', items: [['farmhouse', 260, 240, 1.1], ['folk', 100, 284, 1.15, { who: 'lotte', pose: 'share', face: 'happy' }], ['bowl', 176, 282, 1.2]] },
  'aardmannetjes.9': { bg: 'hills', items: [['farmhouse', 270, 238, 1.1], ['bowl', 160, 280, 1.4, { empty: true, note: true }], ['folk', 80, 284, 1.15, { who: 'lotte', pose: 'up', face: 'happy' }]] },

  // Het Ros Beiaard (Dendermonde, Flanders)
  'beiaard.1': {
    bg: 'fields',
    items: [
      ['folk', 80, 280, 1, { who: 'reinout', pose: 'wave', face: 'happy' }],
      ['folk', 160, 282, 1, { who: 'adelaert' }],
      ['folk', 240, 282, 1, { who: 'writsaert', pose: 'wave' }],
      ['folk', 320, 280, 1, { who: 'ritsaert', face: 'happy' }],
    ],
  },
  'beiaard.2': { bg: 'ardennes', items: [['horse', 250, 276, 0.85], ['folk', 90, 282, 1.05, { who: 'reinout', pose: 'point', face: 'oh' }]] },
  // the horse over the stream, in mid-leap: the stream runs under its legs (it ran in front of the horse, which jumped on the grass behind it)
  'beiaard.3': { bg: 'fields', items: [['stream', 200, 258, 1], ['horse', 196, 262, 0.85, { riders: 1, pose: 'jump', on: 'air' }]] },
  'beiaard.4': { bg: 'fields', items: [['horse', 260, 270, 0.85, { riders: 1 }], ['folk', 50, 282, 0.9, { who: 'adelaert', pose: 'point' }], ['folk', 100, 284, 0.9, { who: 'writsaert', face: 'oh' }], ['folk', 150, 282, 0.9, { who: 'ritsaert' }]] },
  'beiaard.5': { bg: 'fields', items: [['horse', 250, 270, 0.75, { riders: 2 }], ['sparkles', 230, 100, 1], ['folk', 56, 284, 0.9, { who: 'writsaert', pose: 'up', face: 'happy' }], ['folk', 110, 284, 0.9, { who: 'ritsaert', pose: 'wave', face: 'happy' }]] },
  'beiaard.6': { bg: 'fields', items: [['horse', 186, 272, 0.66, { riders: 4 }]] },
  'beiaard.7': { bg: 'fields', items: [['horse', 210, 262, 0.6, { riders: 4, pose: 'run' }], ['folk', 50, 286, 0.75, { who: 'kidA', pose: 'wave', face: 'happy' }], ['folk', 366, 286, 0.75, { who: 'kidB', pose: 'wave', face: 'happy' }]] },
  'beiaard.8': {
    bg: 'ardennes',
    items: [
      ['horse', 300, 274, 0.7],
      ['folk', 70, 284, 0.85, { who: 'reinout', pose: 'hold', face: 'happy' }],
      ['folk', 120, 286, 0.85, { who: 'adelaert', pose: 'wave' }],
      ['folk', 170, 286, 0.85, { who: 'writsaert', pose: 'hold' }],
      ['folk', 228, 284, 0.85, { who: 'ritsaert', pose: 'point', face: 'happy' }],
    ],
  },
  'beiaard.9': { bg: 'ardennes', items: [['horse', 250, 262, 0.6, { pose: 'run' }], ['tree', 380, 270, 0.8, { kind: 'pine' }]] },
  // Esopet (flag verhalen-esopet): fables of the Middle Dutch fable book (about 1250), in our own words
  // De hond en het bot (Esopet V)
  'hond.1': { bg: 'meadow', items: [['bush', 60, 244, 0.9], ['tree', 340, 236, 0.8], ['dog', 180, 256, 1.3, { bone: true }]] },
  'hond.2': { bg: 'brook', items: [['bridge', 200, 214, 1.2], ['dog', 170, 202, 1, { bone: true, on: 'on', by: 'bridge' }]] },
  'hond.3': { bg: 'brook', items: [['bridge', 200, 214, 1.2], ['reflection', 190, 228, 1], ['dog', 190, 202, 1, { pose: 'look', bone: true, on: 'on', by: 'bridge' }]] },
  'hond.4': { bg: 'brook', items: [['bridge', 200, 214, 1.2], ['ripples', 262, 252, 1], ['bone', 262, 240, 0.6, { r: 40, on: 'water' }], ['dog', 180, 202, 1, { pose: 'oops', on: 'on', by: 'bridge' }]] },
  'hond.5': { bg: 'sunset', items: [['bush', 60, 244, 0.8], ['tree', 350, 236, 0.7], ['dog', 200, 256, 1.3, { pose: 'sad' }]] },

  // De vos en de raaf (Esopet XV)
  'vosraaf.1': { bg: 'oak', items: [['raven', 180, 112, 1.5, { cheese: true, flip: true, on: 'perch' }], ['bird', 320, 180, 0.8, { colour: '#e5534b', pose: 'fly', on: 'air' }]] },
  'vosraaf.2': { bg: 'oak', items: [['raven', 180, 112, 1.5, { cheese: true, flip: true, on: 'perch' }], ['fox', 300, 256, 1.15, { pose: 'sniff', flip: true }]] },
  'vosraaf.3': { bg: 'oak', items: [['raven', 180, 112, 1.5, { cheese: true, flip: true, on: 'perch' }], ['fox', 270, 256, 1.15, { pose: 'talk', flip: true }]] },
  'vosraaf.4': { bg: 'oak', items: [['raven', 180, 112, 1.5, { pose: 'sing', flip: true, on: 'perch' }], ['fox', 270, 256, 1.15, { pose: 'sniff', flip: true }], ['cheese', 200, 258, 0.6]] },
  'vosraaf.5': { bg: 'oak', items: [['raven', 180, 112, 1.5, { pose: 'sad', flip: true, on: 'perch' }], ['fox', 306, 256, 1.1, { pose: 'stand', cheese: true }]] },

  // De leeuw en de muis (Esopet XVIII)
  'leeuwmuis.1': { bg: 'savanna', items: [['lion', 180, 252, 1.3, { pose: 'sleep' }], ['zzz', 270, 150, 1.2], ['mouse', 240, 184, 0.45, { pose: 'dance', on: 'on', by: 'lion' }]] },
  // held: the mouse on the lion's big front paw
  'leeuwmuis.2': { bg: 'savanna', items: [['lion', 140, 256, 1.15, { pose: 'hold' }], ['mouse', 246, 245, 0.6, { pose: 'wonder', on: 'held', by: 'lion' }]] },
  'leeuwmuis.3': { bg: 'savanna', items: [['lion', 150, 256, 1.15, { pose: 'laugh' }], ['mouse', 320, 256, 0.55, { pose: 'dance' }]] },
  // the net lies over the lion (placed where the lion is, at its size) and hangs down to the ground: a net, not a cage
  'leeuwmuis.4': { bg: 'savanna', items: [['lion', 190, 252, 1.2, { pose: 'caught' }], ['net', 190, 252, 1.2, { on: 'on', by: 'lion' }]] },
  'leeuwmuis.5': { bg: 'savanna', items: [['netOpen', 190, 262, 1.2], ['lion', 160, 256, 1.15, { pose: 'happy' }], ['mouse', 280, 256, 0.6, { pose: 'wave' }], ['heart', 236, 150, 1]] },

  // De stadsmuis en de veldmuis (Esopet XII)
  'stadsmuis.1': { bg: 'wheatfield', items: [['mousehole', 90, 244, 1], ['mouse', 160, 256, 0.9, { pose: 'wave' }], ['mouse', 250, 256, 0.9, { pose: 'wave', fur: '#cdb8a4' }]] },
  'stadsmuis.2': { bg: 'burrow', items: [['table', 200, 270, 1.2], ['acorn', 196, 244, 1.2, { on: 'on', by: 'table' }], ['mouse', 100, 274, 0.9, { pose: 'hold' }], ['mouse', 310, 274, 0.9, { pose: 'wonder', fur: '#cdb8a4' }]] },
  'stadsmuis.3': { bg: 'meadow', items: [['house', 340, 214, 0.7], ['house', 380, 220, 0.6], ['mouse', 150, 256, 0.85, { pose: 'dance', fur: '#cdb8a4' }], ['mouse', 210, 256, 0.85, { pose: 'dance' }]] },
  'stadsmuis.4': {
    bg: 'room',
    items: [
      ['table', 170, 268, 1.4],
      ['cake', 140, 240, 1],
      ['cakes', 210, 240, 0.8],
      ['mouse', 105, 240, 0.5, { pose: 'wonder' }],
      ['mouse', 246, 240, 0.5, { pose: 'wonder', fur: '#cdb8a4' }],
      ['cat', 340, 284, 1],
    ],
  },
  'stadsmuis.5': {
    bg: 'room',
    items: [
      ['mouse', 370, 284, 0.75, { pose: 'wonder' }],
      ['mouse', 290, 284, 0.7, { pose: 'wonder', fur: '#cdb8a4' }],
      ['cupboard', 330, 284, 1],
      ['table', 130, 268, 1.2],
      ['cat', 200, 284, 0.95, { pose: 'sit' }],
    ],
  },
  'stadsmuis.6': { bg: 'wheatfield', items: [['mousehole', 90, 244, 1], ['mouse', 150, 256, 0.9, { pose: 'wave' }], ['mouse', 300, 256, 0.8, { pose: 'wave', fur: '#cdb8a4' }]] },

  // De kikkers die een koning wilden (Esopet XXV; gentle: a bossy heron, no serpent)
  'kikkers.1': {
    bg: 'frogpond',
    items: [
      ['lily', 110, 246, 1],
      ['frog', 110, 240, 0.9, { pose: 'cheer', on: 'on', by: 'lily' }],
      ['lily', 230, 236, 0.9],
      ['frog', 230, 230, 0.8, { on: 'on', by: 'lily' }],
      ['lily', 320, 256, 0.9],
      ['frog', 320, 250, 0.8, { pose: 'cheer', on: 'on', by: 'lily' }],
    ],
  },
  'kikkers.2': { bg: 'frogpond', items: [['log', 210, 246, 1, { r: -8, on: 'water' }], ['splash', 210, 240, 1.2], ['frog', 80, 250, 0.8, { pose: 'cheer', on: 'water' }], ['frog', 340, 250, 0.8, { pose: 'cheer', on: 'water' }]] },
  'kikkers.3': { bg: 'frogpond', items: [['log', 200, 246, 1.3, { on: 'water' }], ['frog', 170, 222, 0.7, { on: 'on', by: 'log' }], ['frog', 236, 222, 0.7, { on: 'on', by: 'log' }], ['lily', 330, 256, 0.9], ['frog', 330, 250, 0.75, { on: 'on', by: 'lily' }]] },
  'kikkers.4': { bg: 'frogpond', items: [['heron', 270, 252, 1.3, { on: 'water' }], ['frog', 80, 244, 0.55, { on: 'water' }], ['frog', 120, 248, 0.55, { on: 'water' }], ['frog', 160, 252, 0.55, { on: 'water' }]] },
  'kikkers.5': { bg: 'frogpond', items: [['heron', 300, 252, 1.2, { on: 'water' }], ['frog', 90, 246, 0.6, { on: 'water' }], ['lily', 92, 252, 1.2], ['frog', 190, 250, 0.6, { on: 'water' }], ['lily', 192, 256, 1.2]] },
  'kikkers.6': { bg: 'frogpond', items: [['heron', 310, 90, 0.9, { pose: 'fly', on: 'air' }], ['frog', 110, 244, 0.85, { pose: 'cheer', on: 'water' }], ['frog', 200, 250, 0.85, { pose: 'cheer', on: 'water' }], ['frog', 290, 244, 0.85, { pose: 'cheer', on: 'water' }], ['notes', 200, 170, 1]] },

  // De vos en de ooievaar (Esopet XXXVII)
  'ooievaar.1': { bg: 'picnic', items: [['dish', 200, 268, 1], ['fox', 100, 270, 1.05, { pose: 'talk' }], ['stork', 320, 270, 0.95, { flip: true }]] },
  'ooievaar.2': { bg: 'picnic', items: [['dish', 210, 270, 1, { empty: true }], ['stork', 150, 272, 0.95, { pose: 'peck' }], ['fox', 310, 270, 1.05, { pose: 'sit', flip: true }]] },
  'ooievaar.3': { bg: 'picnic', items: [['jar', 200, 270, 0.8], ['stork', 110, 270, 0.95, { pose: 'happy' }], ['fox', 310, 270, 1.05, { pose: 'sit', flip: true }]] },
  'ooievaar.4': { bg: 'picnic', items: [['jar', 200, 270, 0.7], ['stork', 150, 272, 0.95, { pose: 'drink' }], ['fox', 300, 270, 1.05, { pose: 'sad', flip: true }]] },
  'ooievaar.5': { bg: 'picnic', items: [['jar', 170, 268, 0.6], ['dish', 240, 270, 0.8], ['stork', 100, 272, 0.95, { pose: 'happy' }], ['fox', 320, 270, 1.05, { pose: 'laugh', flip: true }], ['heart', 205, 150, 1]] },

  // De berg en het muisje (Esopet XXIX)
  'berg.1': { bg: 'mountain', items: [['rumble', 190, 110, 1.4], ['shake', 190, 210, 1.4], ['tree', 340, 236, 0.8, { kind: 'pine' }]] },
  'berg.2': { bg: 'mountain', items: [['bird', 70, 190, 1, { colour: '#4f8fe0', pose: 'fly', on: 'air' }], ['tortoise', 110, 262, 0.9], ['hare', 230, 262, 1, { flip: true }], ['frog', 330, 262, 0.9]] },
  'berg.3': { bg: 'mountain', items: [['rumble', 190, 110, 1.6], ['stomp', 120, 262, 1.4], ['stomp', 280, 262, 1.4], ['tortoise', 90, 262, 0.85], ['hare', 250, 262, 0.95, { pose: 'wake', flip: true }], ['frog', 340, 262, 0.85]] },
  'berg.4': { bg: 'mountain', items: [['door', 200, 238, 1.1], ['mouse', 200, 238, 0.42, { pose: 'wave' }], ['tortoise', 80, 266, 0.8], ['hare', 300, 266, 0.9, { pose: 'wake', flip: true }]] },
  'berg.5': { bg: 'mountain', items: [['door', 200, 238, 1.1], ['mouse', 200, 262, 0.7, { pose: 'wave' }], ['tortoise', 90, 266, 0.85, { pose: 'happy' }], ['hare', 300, 266, 0.95, { pose: 'laugh', flip: true }], ['frog', 360, 266, 0.8, { pose: 'cheer' }], ['bird', 120, 170, 0.9, { colour: '#4f8fe0', pose: 'fly', on: 'air' }]] },
});

// 'verhalen-kunst' (Mark's visual check of 22 Dec 2026): these pages drawn again so a place keeps its things from page to
// page; while the flag is on they replace the scenes above (art.js sceneBody), off every page is exactly as before.
// tests/verhalen-scenes.test.js holds them to the same rules as SCENES.
export const KUNST_SCENES = Object.freeze({
  // De stadsmuis: one room on both pages: the table with the cake and the treats, the cupboard by the wall (Mark: "Waar is de
  // taart heen gegaan en waar kwam de kast vandaan?"); the cat comes in past the cupboard, then sits by the table
  'stadsmuis.4': {
    bg: 'room',
    items: [
      ['cupboard', 330, 284, 1],
      ['table', 150, 268, 1.4],
      ['cake', 120, 240, 1],
      ['cakes', 190, 240, 0.8],
      ['mouse', 85, 240, 0.5, { pose: 'wonder', on: 'on', by: 'table' }],
      ['mouse', 222, 240, 0.5, { pose: 'wonder', fur: '#cdb8a4', on: 'on', by: 'table' }],
      ['cat', 282, 284, 1],
    ],
  },
  'stadsmuis.5': {
    bg: 'room',
    items: [
      ['mouse', 372, 284, 0.7, { pose: 'wonder' }],
      ['mouse', 288, 284, 0.7, { pose: 'wonder', fur: '#cdb8a4' }],
      ['cupboard', 330, 284, 1],
      ['table', 150, 268, 1.4],
      ['cake', 120, 240, 1],
      ['cakes', 190, 240, 0.8],
      ['cat', 236, 284, 0.95, { pose: 'sit' }],
    ],
  },
  // De berg en het muisje: the little door is in the mountain from the first page (it opens on page 4)
  'berg.1': { bg: 'mountain', items: [['door', 200, 238, 1.1, { open: false }], ['rumble', 190, 110, 1.4], ['shake', 200, 150, 1.4], ['tree', 340, 236, 0.8, { kind: 'pine' }]] },
  'berg.2': { bg: 'mountain', items: [['door', 200, 238, 1.1, { open: false }], ['bird', 70, 190, 1, { colour: '#4f8fe0', pose: 'fly', on: 'air' }], ['tortoise', 90, 262, 0.9], ['hare', 290, 266, 1, { flip: true }], ['frog', 360, 266, 0.9]] },
  'berg.3': { bg: 'mountain', items: [['door', 200, 238, 1.1, { open: false }], ['rumble', 190, 110, 1.6], ['stomp', 120, 262, 1.4], ['stomp', 280, 262, 1.4], ['tortoise', 80, 266, 0.85], ['hare', 300, 266, 0.95, { pose: 'wake', flip: true }], ['frog', 360, 266, 0.85]] },
  // Het feest in de wolken: Toad jumps out of the guitar, so the guitar lies under Toad (it stood by the parrot)
  'feest.5': {
    bg: 'party',
    items: [
      ['parrot', 310, 232, 1.2, { pose: 'wow' }],
      ['toucan', 80, 232, 1.1, { pose: 'wow' }],
      ['confetti', 200, 120, 1.3],
      ['guitar', 214, 226, 0.75, { r: -90 }],
      ['toad', 200, 214, 1.5, { pose: 'jump', on: 'air' }],
    ],
  },
  // De rollende rijstbal, deel 2: the three boxes the neighbour looks at stay where they are while he plays the cat
  'rijstbal2.6': {
    bg: 'burrow',
    items: [
      ['box', 290, 272, 0.8],
      ['box', 336, 272, 0.8],
      ['box', 313, 250, 0.8, { on: 'on', by: 'box' }],
      ['person', 180, 268, 1.1, { who: 'neighbour', pose: 'meow' }],
      ['mouse', 70, 274, 0.9, { pose: 'wonder' }],
      ['mouse', 378, 276, 0.75, { pose: 'wonder', fur: '#cdb8a4' }],
    ],
  },
  'rijstbal2.7': {
    bg: 'burrowDark',
    items: [
      ['box', 290, 274, 0.8],
      ['box', 336, 274, 0.8],
      ['box', 313, 252, 0.8, { on: 'on', by: 'box' }],
      ['mouse', 336, 252, 0.6, { pose: 'hide', fur: '#cdb8a4', on: 'on', by: 'box' }],
      ['person', 180, 270, 1.05, { who: 'neighbour', pose: 'lost' }],
      ['mouse', 70, 276, 0.7, { pose: 'hide' }],
    ],
  },
  // De Kamper steur: the fishers keep carrying the sturgeon on the pole until it goes into the river on page 7 (it swam in
  // the river on page 4 and was gone on page 5)
  'steur.4': {
    bg: 'river',
    items: [
      ['folk', 70, 290, 1.05, { who: 'mayor', pose: 'point' }],
      ['yoke', 255, 238, 1, { w: 150, h: 8, on: 'held', by: 'folk', behind: true }],
      ['folk', 180, 292, 0.9, { who: 'fisherA', pose: 'point', face: 'oh' }],
      ['folk', 330, 292, 0.9, { who: 'fisherB', pose: 'point', face: 'oh', flip: true }],
      ['sturgeon', 255, 283, 0.8, { pose: 'held', on: 'held', by: 'yoke' }],
      ['sling', 255, 238, 1, { h: 8, fh: 36 }],
    ],
  },
  'steur.5': {
    bg: 'river',
    items: [
      ['folk', 70, 290, 1.05, { who: 'mayor', pose: 'think' }],
      ['bulb', 106, 186, 1.4],
      ['yoke', 255, 238, 1, { w: 150, h: 8, on: 'held', by: 'folk', behind: true }],
      ['folk', 180, 292, 0.9, { who: 'fisherA', pose: 'point' }],
      ['folk', 330, 292, 0.9, { who: 'fisherB', pose: 'point', flip: true }],
      ['sturgeon', 255, 283, 0.8, { pose: 'held', on: 'held', by: 'yoke' }],
      ['sling', 255, 238, 1, { h: 8, fh: 36 }],
    ],
  },
});

// 'verhalen-kunst-2' (23 Dec 2026): the pages that the check of 22 Dec 2026 left as they were ("noted for Mark"), drawn again
// on a second look (Mark, 22 Dec 2026: "als we ze ontdekken, dan aanpakken? bij twijfel mij preview sturen"). While the flag
// is on they replace the scenes above and those of 'verhalen-kunst' (art.js sceneBody); they hold that flag's fixes too
// (De berg's door). Off, every page is exactly as before. tests/verhalen-scenes.test.js holds them to the same rules.
const LILIES = [['lily', 100, 250, 1], ['lily', 210, 276, 0.8], ['lily', 320, 256, 0.9]];
const LOG = ['log', 205, 232, 1.2, { on: 'water' }];
const PINE = ['tree', 36, 236, 0.8, { kind: 'pine' }];
const BIG_TREE = ['tree', 300, 300, 1, { kind: 'big' }];
const NTIKUMA = (pose) => ['spider', 70, 258, 0.8, { small: true, ...(pose ? { pose } : {}) }];
const DOOR = ['door', 200, 238, 1.1, { open: false }];
export const KUNST2_SCENES = Object.freeze({
  // De kikkers: one pond: the three lily pads stay where they are, the log stays in the water once it fell in (page 2)
  'kikkers.1': {
    bg: 'frogpond',
    items: [
      LILIES[0], ['frog', 100, 244, 0.9, { pose: 'cheer', on: 'on', by: 'lily' }],
      LILIES[2], ['frog', 320, 250, 0.8, { pose: 'cheer', on: 'on', by: 'lily' }],
      LILIES[1], ['frog', 210, 270, 0.75, { on: 'on', by: 'lily' }],
    ],
  },
  'kikkers.2': {
    bg: 'frogpond',
    items: [
      ['log', 205, 232, 1.2, { r: -8, on: 'water' }], ['splash', 205, 226, 1.3],
      LILIES[0], ['frog', 100, 244, 0.8, { pose: 'cheer', on: 'on', by: 'lily' }],
      LILIES[2], ['frog', 320, 250, 0.8, { pose: 'cheer', on: 'on', by: 'lily' }],
      LILIES[1],
    ],
  },
  'kikkers.3': {
    bg: 'frogpond',
    items: [
      LOG, ['frog', 172, 210, 0.7, { on: 'on', by: 'log' }], ['frog', 238, 210, 0.7, { on: 'on', by: 'log' }],
      LILIES[0], LILIES[2], ['frog', 320, 250, 0.75, { on: 'on', by: 'lily' }], LILIES[1],
    ],
  },
  'kikkers.4': {
    bg: 'frogpond',
    items: [
      LOG, ...LILIES,
      ['heron', 290, 262, 1.3, { on: 'water' }],
      ['frog', 70, 262, 0.55, { on: 'water' }], ['frog', 108, 266, 0.55, { on: 'water' }], ['frog', 146, 270, 0.55, { on: 'water' }],
    ],
  },
  // the frogs hide under the leaves: each under a pad, only their eyes over its edge
  'kikkers.5': {
    bg: 'frogpond',
    items: [
      LOG,
      ['frog', 100, 246, 0.6, { on: 'water' }], LILIES[0],
      ['frog', 210, 272, 0.55, { on: 'water' }], LILIES[1],
      ['frog', 320, 252, 0.55, { on: 'water' }], LILIES[2],
      ['heron', 300, 262, 1.2, { on: 'water' }],
    ],
  },
  'kikkers.6': {
    bg: 'frogpond',
    items: [
      ['heron', 320, 80, 0.9, { pose: 'fly', on: 'air' }],
      LOG, ['frog', 205, 210, 0.75, { pose: 'cheer', on: 'on', by: 'log' }],
      LILIES[0], ['frog', 100, 244, 0.85, { pose: 'cheer', on: 'on', by: 'lily' }],
      LILIES[2], ['frog', 320, 250, 0.8, { pose: 'cheer', on: 'on', by: 'lily' }],
      LILIES[1],
      ['notes', 200, 160, 1],
    ],
  },
  // Het kindje en de kat: the cat is on the cradle from the first sight of it (it appeared on page 5)
  'kinderdijk.3': { bg: 'dyke', items: [['cradle', 300, 250, 0.55, { float: true }], ['cat', 318, 232, 0.4, { on: 'on', by: 'cradle' }], ['folk', 60, 214, 0.8, { who: 'townC', pose: 'point', face: 'oh' }], ['folk', 120, 222, 0.75, { who: 'townA', face: 'oh' }]] },
  'kinderdijk.4': { bg: 'flood', items: [['cradle', 200, 252, 1.3, { float: true }], ['cat', 236, 210, 1, { on: 'on', by: 'cradle' }]] },
  // De berg en het muisje: the pine, the bird and the frog stay with the others on every page (the bird on the pine while
  // the mountain rumbles); the door from the first page, as with 'verhalen-kunst'
  'berg.1': { bg: 'mountain', items: [PINE, DOOR, ['rumble', 190, 110, 1.4], ['shake', 200, 150, 1.4]] },
  'berg.2': { bg: 'mountain', items: [PINE, DOOR, ['bird', 120, 150, 1, { colour: '#4f8fe0', pose: 'fly', on: 'air' }], ['tortoise', 100, 262, 0.9], ['hare', 290, 266, 1, { flip: true }], ['frog', 360, 266, 0.9]] },
  'berg.3': { bg: 'mountain', items: [PINE, DOOR, ['bird', 40, 154, 0.8, { colour: '#4f8fe0', on: 'on', by: 'tree' }], ['rumble', 190, 110, 1.6], ['stomp', 130, 262, 1.4], ['stomp', 280, 262, 1.4], ['tortoise', 100, 266, 0.85], ['hare', 300, 266, 0.95, { pose: 'wake', flip: true }], ['frog', 360, 266, 0.85]] },
  'berg.4': { bg: 'mountain', items: [PINE, ['door', 200, 238, 1.1], ['bird', 40, 154, 0.8, { colour: '#4f8fe0', on: 'on', by: 'tree' }], ['mouse', 200, 238, 0.42, { pose: 'wave' }], ['tortoise', 100, 266, 0.8], ['hare', 300, 266, 0.9, { pose: 'wake', flip: true }], ['frog', 360, 266, 0.85]] },
  'berg.5': { bg: 'mountain', items: [PINE, ['door', 200, 238, 1.1], ['mouse', 200, 262, 0.7, { pose: 'wave' }], ['tortoise', 100, 266, 0.85, { pose: 'happy' }], ['hare', 300, 266, 0.95, { pose: 'laugh', flip: true }], ['frog', 360, 266, 0.8, { pose: 'cheer' }], ['bird', 130, 160, 0.9, { colour: '#4f8fe0', pose: 'fly', on: 'air' }]] },
  // Anansi: the tallest tree stands in one place from page 3 to 8; Ntikuma stays at the left; on page 8 Anansi is still up
  // the tree when the pot on his back cracks open, and on page 9 the empty pot lies by them
  'anansi.3': { bg: 'forest', items: [BIG_TREE, ['spider', 150, 256, 1.35, { pose: 'wave', pot: 'front' }]] },
  'anansi.4': { bg: 'forest', items: [BIG_TREE, ['spider', 300, 200, 1.25, { pose: 'climb', pot: 'front', on: 'on', by: 'tree' }]] },
  'anansi.5': { bg: 'forest', items: [BIG_TREE, ['spider', 180, 258, 1.3, { pose: 'oops', pot: 'front' }], NTIKUMA()] },
  'anansi.6': { bg: 'forest', items: [BIG_TREE, ['spider', 190, 258, 1.25, { pot: 'front' }], NTIKUMA('wave'), ['bulb', 66, 168, 1.1]] },
  'anansi.7': { bg: 'forest', items: [BIG_TREE, ['spider', 300, 120, 1.15, { pose: 'climb', pot: 'back', on: 'on', by: 'tree' }], NTIKUMA('wave')] },
  'anansi.8': { bg: 'forest', items: [BIG_TREE, ['spider', 300, 150, 1.15, { pose: 'laugh', pot: 'cracked', on: 'on', by: 'tree' }], ['wind', 150, 90, 1.1], ['sparkles', 200, 60, 1], NTIKUMA()] },
  'anansi.9': {
    bg: 'world',
    items: [
      ['sparkles', 90, 120, 1],
      ['sparkles', 230, 90, 1.2],
      ['sparkles', 340, 150, 0.9],
      ['potOpen', 320, 262, 0.8],
      ['spider', 150, 262, 1.1, { pose: 'wave' }],
      ['spider', 240, 262, 0.75, { pose: 'wave', small: true }],
    ],
  },
  // Stavoren: the captain's bread is in a thought bubble (a basket stood by him on page 5 only); the sandbank shows on page 9
  'stavoren.5': { bg: 'harbour', items: [['ship', 330, 236, 0.7, { load: true }], ['folk', 60, 284, 1.05, { who: 'lady', face: 'quiet' }], ['folk', 170, 288, 1.05, { who: 'captain', pose: 'share' }], ['dream', 250, 136, 0.9], ['bread', 252, 146, 0.75, { on: 'held', by: 'dream' }]] },
  'stavoren.9': {
    bg: 'harbour',
    items: [
      ['sandbank', 320, 236, 1.1, { sprouts: true }],
      ['folk', 46, 284, 1.1, { who: 'lady', pose: 'share', face: 'happy' }],
      ['bread', 104, 288, 0.9],
      ['folk', 150, 288, 0.95, { who: 'townA', pose: 'wave', face: 'happy' }],
      ['folk', 192, 290, 0.9, { who: 'kidA', pose: 'up', face: 'happy' }],
      ['folk', 234, 288, 0.95, { who: 'townB', face: 'happy' }],
    ],
  },
  // De aardmannetjes: the bowl stands on the doorstep ("op de stoep"), on page 9 too
  'aardmannetjes.8': { bg: 'dawn', items: [['farmhouse', 260, 256, 1.4, { step: true }], ['bowl', 260, 250, 0.85, { on: 'on', by: 'farmhouse' }], ['folk', 130, 286, 1.15, { who: 'lotte', pose: 'share', face: 'happy' }]] },
  'aardmannetjes.9': { bg: 'hills', items: [['farmhouse', 270, 256, 1.4, { step: true }], ['bowl', 264, 250, 0.85, { empty: true, note: true, on: 'on', by: 'farmhouse' }], ['folk', 130, 286, 1.15, { who: 'lotte', pose: 'up', face: 'happy' }]] },
  // Het Ros Beiaard 7: "over velden en door dorpen": a village on the far field
  'beiaard.7': { bg: 'village', items: [['horse', 210, 262, 0.6, { riders: 4, pose: 'run' }], ['folk', 50, 286, 0.75, { who: 'kidA', pose: 'wave', face: 'happy' }], ['folk', 366, 286, 0.75, { who: 'kidB', pose: 'wave', face: 'happy' }]] },
  // De rollende rijstbal: the old man's red bundle (he carries it on page 1) lies open by him; the bush stays
  'rijstbal.2': { bg: 'slope', items: [['tree', 56, 192, 1, { kind: 'pine' }], ['person', 118, 214, 1.1, { who: 'grandpa', pose: 'sit' }], ['bundle', 182, 210, 1.4, { open: true }], ['riceball', 280, 250, 1.1, { pose: 'roll', r: 40 }], ['speed', 250, 248, 0.6]] },
  'rijstbal.4': { bg: 'mountain', items: [['bush', 60, 244, 0.9], ['bundle', 62, 268, 1.4, { open: true }], ['person', 130, 262, 1.2, { who: 'grandpa', pose: 'give' }], ['riceball', 210, 256, 0.9, { pose: 'roll', r: 20 }], ['hole', 280, 258, 1.3], ['notes', 300, 220, 1.2]] },
  'rijstbal.5': { bg: 'mountain', items: [['bush', 60, 244, 0.9], ['bundle', 62, 268, 1.4, { open: true }], ['hole', 210, 252, 1.6], ['person', 210, 262, 1.15, { who: 'grandpa', pose: 'slide' }], ['hole', 210, 252, 1.6, { front: true }], ['notes', 310, 200, 1]] },
  // De rollende rijstbal, deel 2: the pine stays when the neighbour slides in (page 3)
  'rijstbal2.3': { bg: 'mountain', items: [['tree', 350, 236, 0.9, { kind: 'pine' }], ['hole', 210, 252, 1.6], ['person', 210, 262, 1.15, { who: 'neighbour', pose: 'slide' }], ['hole', 210, 252, 1.6, { front: true }]] },
});
