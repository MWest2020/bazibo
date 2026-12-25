// Rusttafel › Zandbak: the sand shapes a tap presses (Mark, 25 Dec 2026, on the castle with a face: "Lijkt alsof het
// kasteeltje gilt of zo. Die iets meer anders of beter enkel een torentje of andere figuurtjes en een schepje"): a
// tower of wet sand with a pennant, a sand pie out of the bucket, a shell and a starfish. Things, so no faces (faces
// are for the friends, Blokje and the others). Upright stickers standing on their heaps, as in Mijn tuintje (Fable's
// direction v3). One drawing each, as path data in a 48 x 48 box, for the canvas (`shapeSprite`, Path2D, at device
// pixels) and for the pictures in art.js (`shapeSvg`: the tools, the menu card, the tile). Our own art.
export const INK = '#28245c';
const SAND = '#dba35a'; // wet sand, darker and warmer than the dry tray, so it reads as sand pressed up and not a picture on it
const SAND_LINE = '#b37a3c'; // the mould's ridges in the wet sand
const SAND_LIGHT = '#efc888'; // the lit top edge of wet sand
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
// of everything else; `lines` [path, colour] inside the body, drawn under the outline (so they never cross it); the
// shine (one soft white line, as every Bazibo picture has), dots [x, y, r, fill], its foot (where it stands in the box)
// and its size on the sand next to the others (`scale`: the tower is the tallest, the shell and the starfish lie low)
const SHAPES = {
  // one tower of wet sand out of a mould: three round merlons, two ridges, a pennant on a pole (no door, no windows)
  toren: {
    body: [
      ['M24 13V3.5', null],
      ['M24 3.5l9.5 3.5-9.5 3.5z', 'flag'],
      ['M12.5 43L14.5 20V13.2q0-1.2 1.2-1.2h1.8q1.2 0 1.2 1.2v2.3h3.2v-2.3q0-1.2 1.2-1.2h1.8q1.2 0 1.2 1.2v2.3h3.2v-2.3q0-1.2 1.2-1.2h1.8q1.2 0 1.2 1.2V20l2 23z', SAND],
    ],
    lines: [['M15.4 20.4h17.2', SAND_LIGHT], ['M15.6 26.5h16.8M14.8 34.5h18.4', SAND_LINE]],
    shine: 'M17.6 23.5v8',
    dots: [],
    foot: 43,
    scale: 1.1,
  },
  // a sand pie, the bucket turned over and lifted: a round top, the bucket's flutes down its side, a fluted foot
  taart: {
    body: [['M9.5 42L13.2 24.5C15 17.6 33 17.6 34.8 24.5L38.5 42Q36.4 44.6 34.4 42Q32.3 44.6 30.2 42Q28.1 44.6 26.1 42Q24 44.6 21.9 42Q19.9 44.6 17.8 42Q15.7 44.6 13.6 42Q11.6 44.6 9.5 42z', SAND]],
    lines: [['M15.6 21.8C19.5 19.6 28.5 19.6 32.4 21.8', SAND_LIGHT], ['M14 26.6C19 29 29 29 34 26.6M19.4 29.2L18.4 41M24 29.8V41.5M28.6 29.2L29.6 41', SAND_LINE]],
    shine: 'M15 30l-.8 6',
    dots: [],
    foot: 43.5,
    scale: 1,
  },
  // a scallop shell, its hinge at the foot, ribs fanning out
  schelp: {
    body: [
      ['M17.5 36.5h13l2.5 6h-18z', '#f3a7bd'],
      ['M24 38.5C19 38.5 9.5 30.5 8.5 23C7.5 14.5 15 8 24 8S40.5 14.5 39.5 23C38.5 30.5 29 38.5 24 38.5z', SHELL],
    ],
    lines: [['M24 36L13 19M24 36L17.4 12.6M24 36V10.6M24 36L30.6 12.6M24 36L35 19', SHELL_LINE]],
    shine: 'M12.6 17q2.3-3.6 5.6-5.2',
    dots: [],
    foot: 42.5,
    scale: 0.9,
  },
  // a starfish lying in the sand, five plump arms with light dots
  zeester: {
    body: [['M23.1 12Q24 5.9 24.9 12Q27.1 21.3 36.6 20.5Q42.6 19.4 37.1 22.2Q28.9 27.1 32.7 35.9Q35.5 41.4 31.2 37Q24 30.7 16.8 37Q12.5 41.4 15.3 35.9Q19.1 27.1 10.9 22.2Q5.4 19.4 11.4 20.5Q20.9 21.3 23.1 12z', STAR]],
    lines: [],
    shine: 'M21.4 17.5l.9-3.6',
    dots: [[24, 25.5, 1.8], [24, 16.5, 1.3], [32.6, 22.7, 1.3], [29.3, 32.8, 1.3], [18.7, 32.8, 1.3], [15.4, 22.7, 1.3]].map((d) => [...d, STAR_DOT]),
    foot: 40.5,
    scale: 0.9,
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
export function shapeSvg(kind = 'toren', flag = FLAGS[0], shadow = true) {
  const sh = SHAPES[kindOf(kind)];
  let s = shadow ? `<ellipse cx="24" cy="${sh.foot}" rx="15" ry="2.8" fill="${SHADOW}" opacity="0.2"/>` : '';
  s += '<g stroke-linejoin="round" stroke-linecap="round">';
  for (const [d, fill] of sh.body) if (fill) s += `<path d="${d}" fill="${fillOf(fill, flag)}"/>`;
  for (const [d, c] of sh.lines) s += `<path d="${d}" fill="none" stroke="${c}" stroke-width="2"/>`;
  s += `<path d="${sh.shine}" fill="none" stroke="#fff" stroke-width="2" opacity="0.4"/>`;
  for (const [x, y, r, fill] of sh.dots) s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  for (const [d] of sh.body) s += `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${OUTLINE}"/>`;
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
  ctx.fillStyle = SHADOW;
  ctx.globalAlpha = 0.2;
  ctx.beginPath();
  ctx.ellipse(24, sh.foot, 15, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  const body = sh.body.map(([d, fill]) => [new Path2D(d), fill]);
  for (const [p, fill] of body) {
    if (!fill) continue;
    ctx.fillStyle = fillOf(fill, flag);
    ctx.fill(p);
  }
  ctx.lineWidth = 2;
  for (const [d, colour] of sh.lines) {
    ctx.strokeStyle = colour;
    ctx.stroke(new Path2D(d));
  }
  ctx.strokeStyle = '#fff';
  ctx.globalAlpha = 0.4;
  ctx.stroke(new Path2D(sh.shine));
  ctx.globalAlpha = 1;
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
