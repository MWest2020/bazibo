// Rusttafel › Zandbak: the sand shapes a tap presses (Mark, 25 Dec 2026, on the castle with a face: "Lijkt alsof het
// kasteeltje gilt of zo. Die iets meer anders of beter enkel een torentje of andere figuurtjes en een schepje"): a
// tower of wet sand with a pennant, a sand pie out of the bucket, a shell and a starfish. Things, so no faces (faces
// are for the friends, Blokje and the others). Upright stickers standing on their heaps, as in Mijn tuintje (Fable's
// direction v3). One drawing each, as path data in a 48 x 48 box, for the canvas (`shapeSprite`, Path2D, at device
// pixels) and for the pictures in art.js (`shapeSvg`: the tools, the menu card, the tile). Our own art.
export const INK = '#28245c';
const SAND = '#d79c52'; // wet sand, darker and warmer than the dry tray, so it reads as sand pressed up and not a picture on it
const SAND_LINE = '#b47a3a'; // the mould's soft rings in the wet sand
const SAND_RIB = '#c4873f'; // every other rib of the sand pie
const SAND_LIGHT = '#efc888'; // the lit top of wet sand
const SAND_SHADE = '#c3853f'; // its side away from the light
const SHELL = '#f9c3d2';
const SHELL_LINE = '#e38fab';
const STAR = '#f59a5c';
const STAR_DOT = '#ffe2bd';
const SHADOW = '#8a5a2b'; // a warm shadow on the sand
/** The pennants' colours: one per tower in turn (the shape is the same, so colour carries no meaning). */
export const FLAGS = Object.freeze(['#ef84b6', '#74b4ea', '#e9b43f', '#4cc0b4', '#f08a5e', '#a79bf2']);
export const KINDS = Object.freeze(['toren', 'taart', 'schelp', 'zeester']);
export const BOX = 48;

// per kind, in the 48 box: `body` [path, fill ('flag': the pennant's colour)] filled and then outlined in ink, on top
// of everything else; `tones` [path, fill] (a lit top, a shaded side) and `lines` [path, colour] inside the body, under
// the outline (so they never cross it); the shine (one soft white line on the shiny shell only: sand is matte), dots
// [x, y, r, fill], its foot (where it stands in the box), its shadow [y, rx, ry] and its size on the sand next to the
// others (`scale`: the tower is the tallest, the shell and the starfish lie low)
const SHAPES = {
  // one tower of wet sand out of a mould: three round merlons, two soft rings, a pennant on a pole (no door, no windows)
  toren: {
    body: [
      ['M24 10.5V2.5', null],
      ['M24 2.5l9.5 3.5-9.5 3.5z', 'flag'],
      ['M12.5 43L14.5 20V11.7q0-1.2 1.2-1.2h2.4q1.2 0 1.2 1.2v3.8h2.3v-3.8q0-1.2 1.2-1.2h2.4q1.2 0 1.2 1.2v3.8h2.3v-3.8q0-1.2 1.2-1.2h2.4q1.2 0 1.2 1.2V20l2 23z', SAND],
    ],
    tones: [['M27.8 15.5h5.7V20l2 23h-6.3z', SAND_SHADE], ['M14.7 15.8h13.1v4.4H14.7z', SAND_LIGHT]],
    lines: [['M15.8 27q2-1 4.1 0t4.1 0 4.1 0 3.6 0M15 35.5q2.2-1 4.5 0t4.5 0 4.5 0 4.4 0', SAND_LINE]],
    shine: null,
    dots: [],
    foot: 43,
    shadow: [43, 15, 2.8],
    scale: 1.1,
  },
  // a sand pie, the bucket turned over and lifted: a flat top, five ribs down its side
  taart: {
    body: [['M13.2 23.2L9.8 40.2Q9.5 42.5 11.8 42.5H36.2Q38.5 42.5 38.2 40.2L34.8 23.2A10.8 3.6 0 0 0 13.2 23.2z', SAND]],
    // five ribs from the bucket, every other one a little darker, the right one in the shade; a flat lit top
    tones: [['M17.52 23.2L15.48 42.5H21.16L21.84 23.2z', SAND_RIB], ['M26.16 23.2L26.84 42.5H32.52L30.48 23.2z', SAND_RIB], ['M30.48 23.2L32.52 42.5H38.2L34.8 23.2z', SAND_SHADE], ['M13.2 23.2A10.8 3.6 0 0 1 34.8 23.2A10.8 3.6 0 0 1 13.2 23.2z', SAND_LIGHT]],
    lines: [],
    shine: null,
    dots: [],
    foot: 42.5,
    shadow: [42.5, 15.5, 2.8],
    scale: 1,
  },
  // a scallop shell, its hinge at the foot, ribs fanning out
  schelp: {
    body: [
      ['M19 38h10l2.6 4.5H16.4z', '#f3a7bd'],
      ['M24 38.5C19 38.5 9.5 30.5 8.5 23C7.5 14.5 15 8 24 8S40.5 14.5 39.5 23C38.5 30.5 29 38.5 24 38.5z', SHELL],
    ],
    tones: [],
    lines: [['M24 36L13 19M24 36L17.4 12.6M24 36V10.6M24 36L30.6 12.6M24 36L35 19', SHELL_LINE]],
    shine: 'M12.6 17q2.3-3.6 5.6-5.2',
    dots: [],
    foot: 42.5,
    shadow: [42.5, 13, 2.6],
    scale: 0.95,
  },
  // a starfish lying in the sand, five plump arms with light dots
  zeester: {
    body: [['M21 10C21 5.8 27 5.8 27 10Q27.6 20.5 37.8 17.9C41.8 16.6 43.7 22.3 39.7 23.6Q29.9 27.4 35.5 36.3C38 39.7 33.2 43.2 30.7 39.8Q24 31.7 17.3 39.8C14.8 43.2 10 39.7 12.5 36.3Q18.1 27.4 8.3 23.6C4.3 22.3 6.2 16.6 10.2 17.9Q20.4 20.5 21 10z', STAR]],
    tones: [],
    lines: [],
    shine: null,
    dots: [[24, 25.5, 1.8], [24, 16.5, 1.3], [32.6, 22.7, 1.3], [29.3, 32.8, 1.3], [18.7, 32.8, 1.3], [15.4, 22.7, 1.3]].map((d) => [...d, STAR_DOT]),
    foot: 41.5,
    shadow: [39, 15, 3.4], // lying flat: its shadow under its middle, not under its two lower arms
    scale: 0.95,
  },
};

const fillOf = (fill, flag) => (fill === 'flag' ? flag : fill || 'none');
const kindOf = (kind) => (SHAPES[kind] ? kind : 'toren');

/** Where a shape stands in its box (its foot, y). */
export const footOf = (kind) => SHAPES[kindOf(kind)].foot;
/** A shape's size on the sand next to the others (the tower a little taller, the shell and the starfish lower). */
export const scaleOf = (kind) => SHAPES[kindOf(kind)].scale;
/** The ink outline in the box's units: 2.5 for a picture; on the sand a thinner line (shapeSprite's `outline`). */
export const OUTLINE = 2.5;

/**
 * A shape as SVG (for a picture): inside a <g>, in the 48 box. No ids, no text. `shadow`: its flat shadow on the sand
 * (the menu card and the tile; the tool buttons have none, as the other tools).
 */
export function shapeSvg(kind = 'toren', flag = FLAGS[0], shadow = true, outline = OUTLINE) {
  const sh = SHAPES[kindOf(kind)];
  const [sy, rx, ry] = sh.shadow;
  let s = shadow ? `<ellipse cx="24" cy="${sy}" rx="${rx}" ry="${ry}" fill="${SHADOW}" opacity="0.18"/>` : '';
  s += '<g stroke-linejoin="round" stroke-linecap="round">';
  for (const [d, fill] of sh.body) if (fill) s += `<path d="${d}" fill="${fillOf(fill, flag)}"/>`;
  for (const [d, fill] of sh.tones) s += `<path d="${d}" fill="${fill}"/>`;
  for (const [d, c] of sh.lines) s += `<path d="${d}" fill="none" stroke="${c}" stroke-width="2"/>`;
  if (sh.shine) s += `<path d="${sh.shine}" fill="none" stroke="#fff" stroke-width="2" opacity="0.5"/>`;
  for (const [x, y, r, fill] of sh.dots) s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  for (const [d] of sh.body) s += `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${outline}"/>`;
  return `${s}</g>`;
}

/**
 * A shape as a sprite: a canvas `px` device pixels wide (the 48 box scaled), drawn once per kind, flag and size.
 * `outline`: the ink line in box units (on the sand about 2.6 CSS px, as the things in Speelplek and Mijn tuintje).
 */
export function shapeSprite(doc, kind, flag, px, outline = OUTLINE) {
  const sh = SHAPES[kindOf(kind)];
  const c = doc.createElement('canvas');
  c.width = Math.max(1, Math.round(px));
  c.height = c.width;
  const ctx = c.getContext('2d');
  const k = c.width / BOX;
  ctx.scale(k, k);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const [sy, rx, ry] = sh.shadow;
  ctx.fillStyle = SHADOW;
  ctx.globalAlpha = 0.18;
  ctx.beginPath();
  ctx.ellipse(24, sy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  const body = sh.body.map(([d, fill]) => [new Path2D(d), fill]);
  for (const [p, fill] of body) {
    if (!fill) continue;
    ctx.fillStyle = fillOf(fill, flag);
    ctx.fill(p);
  }
  for (const [d, fill] of sh.tones) {
    ctx.fillStyle = fill;
    ctx.fill(new Path2D(d));
  }
  ctx.lineWidth = 2;
  for (const [d, colour] of sh.lines) {
    ctx.strokeStyle = colour;
    ctx.stroke(new Path2D(d));
  }
  if (sh.shine) {
    ctx.strokeStyle = '#fff';
    ctx.globalAlpha = 0.5;
    ctx.stroke(new Path2D(sh.shine));
    ctx.globalAlpha = 1;
  }
  for (const [x, y, r, fill] of sh.dots) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = outline;
  for (const [p] of body) ctx.stroke(p);
  return c;
}

/** Draw a shape's sprite with its foot at (x, y) CSS px, `d` CSS px wide, growing in (`grow`) and fading (`alpha`). */
export function drawShape(ctx, sprite, kind, x, y, d, alpha = 1, grow = 1) {
  if (alpha <= 0) return;
  const s = d * grow;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(sprite, x - s / 2, y - (s * footOf(kind)) / BOX, s, s);
  ctx.restore();
}
