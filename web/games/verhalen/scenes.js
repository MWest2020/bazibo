// Verhalen (Stories): every page's picture as data. A scene is a background (art.js BACKGROUNDS)
// and things placed on it in order, later ones in front: [thing, x, y, scale, options], with (x, y)
// the thing's feet on a 400 x 300 page, `flip` to face left and `r` to turn it (degrees).
// Scene `<story>.<n>` belongs to page n of that story (stories.js); tests/verhalen.test.js checks
// that every page has its scene and every scene only uses things and backgrounds that exist.
export const SCENES = Object.freeze({
  // De schildpad en de haas (Aesop)
  'schildpad.1': { bg: 'meadow', items: [['tree', 70, 236, 0.85], ['bush', 330, 246, 0.9], ['hare', 210, 250, 1.3, { pose: 'proud' }]] },
  'schildpad.2': { bg: 'meadow', items: [['bush', 50, 244, 0.8], ['tortoise', 140, 250, 1.1], ['hare', 290, 250, 1.15, { flip: true }]] },
  'schildpad.3': {
    bg: 'meadow',
    items: [
      ['bird', 60, 196, 1.2, { colour: '#4f8fe0', pose: 'sing' }],
      ['frog', 372, 222, 0.85, { pose: 'sit' }],
      ['mouse', 326, 222, 0.7, { pose: 'wave' }],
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
      ['bird', 330, 170, 1, { colour: '#e5534b', pose: 'happy' }],
      ['frog', 370, 238, 0.75, { pose: 'cheer' }],
      ['finish', 250, 252, 1.15],
      ['confetti', 250, 150, 1.2],
      ['tortoise', 250, 256, 0.95, { pose: 'happy' }],
      ['hare', 90, 256, 0.9, { pose: 'run' }],
    ],
  },
  'schildpad.9': { bg: 'sunset', items: [['bush', 370, 246, 0.8], ['tortoise', 110, 258, 1, { flip: true, pose: 'happy' }], ['hare', 220, 258, 1.05, { flip: true, pose: 'laugh' }]] },

  // Anansi en de pot vol slimme ideeën (the Akan, Ghana)
  'anansi.1': { bg: 'forest', items: [['tree', 50, 240, 1.2], ['tree', 350, 240, 1.2], ['web', 200, 130, 1.3], ['spider', 200, 150, 1.25, { pose: 'wave' }]] },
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
  'anansi.3': { bg: 'forest', items: [['tree', 310, 300, 1, { kind: 'big' }], ['spider', 150, 256, 1.35, { pose: 'wave', pot: 'front' }], ['sparkles', 330, 40, 0.8]] },
  'anansi.4': { bg: 'forest', items: [['tree', 220, 300, 1, { kind: 'big' }], ['spider', 220, 200, 1.25, { pose: 'climb', pot: 'front' }]] },
  'anansi.5': { bg: 'forest', items: [['tree', 260, 300, 1, { kind: 'big' }], ['spider', 180, 258, 1.3, { pose: 'oops', pot: 'front' }], ['spider', 330, 258, 0.7, { small: true }]] },
  'anansi.6': { bg: 'forest', items: [['tree', 330, 300, 1, { kind: 'big' }], ['spider', 230, 258, 1.25, { pot: 'front' }], ['spider', 100, 258, 0.8, { pose: 'wave', small: true }], ['bulb', 96, 168, 1.1]] },
  'anansi.7': { bg: 'forest', items: [['tree', 240, 300, 1, { kind: 'big' }], ['spider', 240, 120, 1.15, { pose: 'climb', pot: 'back' }], ['spider', 100, 258, 0.8, { pose: 'wave', small: true }]] },
  'anansi.8': { bg: 'world', items: [['wind', 120, 120, 1.1], ['potOpen', 230, 220, 1.5], ['spider', 110, 262, 1.1, { pose: 'laugh' }], ['sparkles', 320, 90, 1]] },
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
  'rijstbal.2': { bg: 'slope', items: [['tree', 90, 196, 1, { kind: 'pine' }], ['person', 110, 214, 1.1, { who: 'grandpa', pose: 'sit' }], ['riceball', 280, 250, 1.1, { pose: 'roll', r: 40 }], ['speed', 250, 248, 0.6]] },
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
      ['box', 120, 214, 1],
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
      ['elephant', 260, 238, 0.8],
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
      ['mouse', 220, 268, 0.85, { pose: 'wonder' }],
      ['mouse', 320, 262, 0.8, { pose: 'wonder', fur: '#cdb8a4' }],
    ],
  },
  'olifanten.4': { bg: 'lake', items: [['elephant', 300, 256, 1.3, { flip: true }], ['mouse', 100, 262, 1, { pose: 'wave' }]] },
  'olifanten.5': { bg: 'lake', items: [['elephant', 300, 256, 1.25, { flip: true, pose: 'trunkup' }], ['mouse', 100, 262, 1, { pose: 'dance' }]] },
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
      ['mouse', 290, 266, 0.8, { pose: 'wonder' }],
      ['mouse', 330, 270, 0.7, { fur: '#cdb8a4' }],
      ['mouse', 360, 266, 0.65, { pose: 'wonder' }],
    ],
  },
  'olifanten.8': {
    bg: 'jungle',
    items: [
      ['elephant', 210, 258, 1.05, { pose: 'stuck' }],
      ['vines', 196, 250, 1, { w: 116, h: 58, cut: true }],
      ['mouse', 120, 268, 0.85, { pose: 'gnaw' }],
      ['mouse', 300, 268, 0.85, { pose: 'gnaw', fur: '#cdb8a4' }],
      ['mouse', 172, 160, 0.65, { pose: 'gnaw' }],
      ['mouse', 222, 156, 0.65, { pose: 'gnaw', fur: '#cdb8a4' }],
    ],
  },
  'olifanten.9': {
    bg: 'lake',
    items: [
      ['elephant', 120, 256, 0.95, { pose: 'trunkup' }],
      ['elephant', 290, 256, 0.95, { flip: true, pose: 'trunkup' }],
      ['mouse', 104, 182, 0.6, { pose: 'dance' }],
      ['mouse', 300, 182, 0.6, { pose: 'dance', fur: '#cdb8a4' }],
      ['mouse', 205, 270, 0.8, { pose: 'wave' }],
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
      ['parrot', 250, 110, 1, { pose: 'fly' }],
      ['toucan', 330, 150, 0.9, { pose: 'fly' }],
      ['lily', 300, 260, 0.9],
      ['toad', 140, 222, 1.5, { pose: 'hope' }],
    ],
  },
  'feest.3': { bg: 'pond', items: [['heron', 290, 216, 1.15], ['guitar', 170, 214, 1, { r: -14 }], ['toad', 130, 160, 0.9, { pose: 'jump' }]] },
  'feest.4': { bg: 'sky', items: [['heron', 190, 150, 1.4, { pose: 'fly', carry: true, peek: true }]] },
  'feest.5': {
    bg: 'party',
    items: [
      ['guitar', 360, 246, 0.7, { r: -64 }],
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
  'feest.7': { bg: 'above', items: [['heron', 250, 100, 1.2, { pose: 'fly', carry: true, tilt: 30 }], ['toad', 160, 186, 1, { pose: 'float' }]] },
  'feest.8': { bg: 'pond', items: [['lily', 290, 262, 1], ['splash', 180, 256, 1.1], ['toad', 180, 252, 1.2, { pose: 'float' }]] },
  'feest.9': {
    bg: 'pond',
    items: [
      ['heron', 320, 236, 0.85],
      ['lily', 190, 262, 1.5, { flower: false }],
      ['toad', 190, 254, 1.3, { pose: 'laugh' }],
      ['parrot', 80, 236, 1],
      ['toucan', 110, 150, 0.9, { pose: 'fly' }],
    ],
  },
});
