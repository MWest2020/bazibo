// Rusttafel › Zandbak: the sand shapes a tap presses (Mark, 25 Dec 2026, on the castle with a face: "Lijkt alsof het
// kasteeltje gilt of zo. Die iets meer anders of beter enkel een torentje of andere figuurtjes en een schepje"): a
// tower of wet sand with a pennant, a sand pie out of the bucket, a shell and a starfish. Things, so no faces (faces
// are for the friends, Blokje and the others). Upright stickers standing on their heaps, as in Mijn tuintje (Fable's
// direction v3). One drawing each, as path data in a 48 x 48 box, for the canvas (`shapeSprite`, Path2D, at device
// pixels) and for the pictures in art.js (`shapeSvg`: the tools, the menu card, the tile). Our own art.
export const INK = '#28245c';
const SAND = '#e3ae63'; // wet sand, darker than the dry tray, so it reads as sand pressed up and not a picture on it
const SAND_LINE = '#b98243';
const SAND_TOP = '#f0c684'; // the sand pie's flat top, in the light // the mould's ridges in the wet sand
const SHELL = '#f9c3d2';
const SHELL_LINE = '#e08aa6';
const STAR = '#f59a5c';
const STAR_DOT = '#ffe2bd';
/** The pennants' colours: one per tower in turn (the shape is the same, so colour carries no meaning). */
export const FLAGS = Object.freeze(['#ef84b6', '#74b4ea', '#e9b43f', '#4cc0b4', '#f08a5e', '#a79bf2']);
export const KINDS = Object.freeze(['toren', 'taart', 'schelp', 'zeester']);
export const BOX = 48;

// per kind: its parts in drawing order [path, fill ('flag': the pennant's colour; null: none), stroke (null: none), width], the
// shine (one white line, as every Bazibo picture has), dots [x, y, r, fill], and its foot (where it stands in the box)
const OUT = 2.5; // the ink outline, about 3 CSS px at 64 px wide
const SHAPES = {
  // one tower of wet sand out of a mould: three merlons, two ridges, a pennant on a pole (no door, no windows)
  toren: {
    parts: [
      ['M24 12V3.5', null, INK, OUT],
      ['M24 3.5l9 3.3-9 3.3z', 'flag', INK, OUT],
      ['M12.5 43L14.5 20V12h4.2v3.5h3.2V12h4.2v3.5h3.2V12h4.2v8l2 23z', SAND, INK, OUT],
      ['M15.6 24.5h16.8M14.8 33.5h18.4', null, SAND_LINE, 2],
    ],
    shine: 'M17.4 22.5v13',
    dots: [],
    foot: 43,
  },
  // a sand pie, the bucket turned over and lifted: a flat top, the bucket's flutes down its side
  taart: {
    parts: [
      ['M9.5 43L13 23.5C17 20.3 31 20.3 35 23.5L38.5 43z', SAND, INK, OUT],
      ['M13.9 23.6C17.8 21.2 30.2 21.2 34.1 23.6C30.2 26 17.8 26 13.9 23.6z', SAND_TOP, null, 0],
      ['M13.6 24.2C17.6 26.9 30.4 26.9 34.4 24.2M19 28.2L17.8 41M24 28.8V41.5M29 28.2L30.2 41', null, SAND_LINE, 2],
    ],
    shine: 'M14.4 29l-1.2 9',
    dots: [],
    foot: 43,
  },
  // a scallop shell, its hinge at the foot, ribs fanning out
  schelp: {
    parts: [
      ['M17.5 36.5h13l2.5 6h-18z', '#f3a7bd', INK, OUT],
      ['M24 38.5C19 38.5 9.5 30.5 8.5 23C7.5 14.5 15 8 24 8S40.5 14.5 39.5 23C38.5 30.5 29 38.5 24 38.5z', SHELL, INK, OUT],
      ['M24 36L12 18.5M24 36L16.8 11.5M24 36V9.6M24 36L31.2 11.5M24 36L36 18.5', null, SHELL_LINE, 2],
    ],
    shine: 'M12.2 16.5q2.5-4 6.3-5.8',
    dots: [],
    foot: 42.5,
  },
  // a starfish lying in the sand, five round arms with light dots
  zeester: {
    parts: [
      ['M22.9 9.4Q24 5.6 25.1 9.4Q27.4 19.4 37.8 18.9Q41.7 18.8 38.5 21Q30.1 26.6 33.9 36.4Q35.2 40.1 32.1 37.7Q24 31.2 15.9 37.7Q12.8 40.1 14.1 36.4Q17.9 26.6 9.5 21Q6.3 18.8 10.2 18.9Q20.6 19.4 22.9 9.4z', STAR, INK, OUT],
    ],
    shine: 'M22.6 14.5l-.9 4',
    dots: [[24, 25, 1.7], [24, 18, 1.3], [30.7, 22.8, 1.3], [28.1, 30.7, 1.3], [19.9, 30.7, 1.3], [17.3, 22.8, 1.3]].map((d) => [...d, STAR_DOT]),
    foot: 41,
  },
};

const fillOf = (fill, flag) => (fill === 'flag' ? flag : fill || 'none');
const kindOf = (kind) => (SHAPES[kind] ? kind : 'toren');

/** Where a shape stands in its box (its foot, y). */
export const footOf = (kind) => SHAPES[kindOf(kind)].foot;

/** A shape as SVG (for a picture): inside a <g>, in the 48 box. No ids, no text. */
export function shapeSvg(kind = 'toren', flag = FLAGS[0]) {
  const sh = SHAPES[kindOf(kind)];
  let s = `<ellipse cx="24" cy="${sh.foot + 0.5}" rx="18" ry="3.6" fill="${INK}" opacity="0.14"/><g stroke-linejoin="round" stroke-linecap="round">`;
  for (const [d, fill, stroke, w] of sh.parts) s += `<path d="${d}" fill="${fillOf(fill, flag)}"${stroke ? ` stroke="${stroke}" stroke-width="${w}"` : ''}/>`;
  s += `</g><path d="${sh.shine}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity="0.6"/>`;
  for (const [x, y, r, fill] of sh.dots) s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  return s;
}

/** A shape as a sprite: a canvas `px` device pixels wide (the 48 box scaled), drawn once per kind, flag and size. */
export function shapeSprite(doc, kind, flag, px) {
  const sh = SHAPES[kindOf(kind)];
  const c = doc.createElement('canvas');
  c.width = Math.max(1, Math.round(px));
  c.height = c.width;
  const ctx = c.getContext('2d');
  const k = c.width / BOX;
  ctx.scale(k, k);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.fillStyle = INK;
  ctx.globalAlpha = 0.14;
  ctx.beginPath();
  ctx.ellipse(24, sh.foot + 0.5, 18, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  for (const [d, fill, stroke, w] of sh.parts) {
    const p = new Path2D(d);
    if (fill) {
      ctx.fillStyle = fillOf(fill, flag);
      ctx.fill(p);
    }
    if (!stroke) continue;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = w;
    ctx.stroke(p);
  }
  ctx.strokeStyle = '#fff';
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 2;
  ctx.stroke(new Path2D(sh.shine));
  ctx.globalAlpha = 1;
  for (const [x, y, r, fill] of sh.dots) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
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
