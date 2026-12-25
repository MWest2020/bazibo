// Rusttafel › Graven en bouwen: the sand castle, an upright sticker with a face standing on its mound (Fable's direction v3,
// 24 Dec 2026: the tray is a sand box seen from above and things stand on it upright, as in Mijn tuintje). One drawing,
// as path data in a 48 x 48 box, for the canvas (`castleSprite`, Path2D, at device pixels) and for the pictures in art.js
// (`castleSvg`: the tool, the menu card, the tile). Our own art. The door is the mouth.
export const INK = '#28245c';
const SAND = '#e3ae63'; // wet sand, darker than the dry tray, so it reads as a castle of sand and not a picture on it
const DOOR = '#a8783f';
const CHEEK = '#ff8fb1';
/** The pennants' colours: one per castle in turn (shape is the same, so colour carries no meaning). */
export const FLAGS = Object.freeze(['#ef84b6', '#74b4ea', '#e9b43f', '#4cc0b4', '#f08a5e', '#a79bf2']);

// in drawing order: [path, fill or null, stroked]
const PARTS = [
  ['M24 24V6', null, true], // the pole
  ['M24 6l10 3.5-10 3.5z', 'flag', true],
  ['M14 43V24h3.5v3h3.5v-3h6v3h3.5v-3H34v19z', SAND, true], // the wall between the towers
  ['M5 43V14h3.2v3h3.6v-3H15v29z', SAND, true],
  ['M33 43V14h3.2v3h3.6v-3H43v29z', SAND, true],
  ['M20.5 43v-4.5a3.5 3.5 0 0 1 7 0V43z', DOOR, true],
];
const EYES = [[20, 32], [28, 32]];
const CHEEKS = [[16.8, 35.5], [31.2, 35.5]];
/** The castle's foot in its box (it stands there on its mound). */
export const FOOT = 43;
export const BOX = 48;

/** The castle as SVG (for a picture): inside a <g>, in the 48 box. No ids, no text. */
export function castleSvg(flag = FLAGS[0]) {
  let s = `<ellipse cx="24" cy="43.5" rx="20" ry="4" fill="${INK}" opacity="0.14"/><g stroke="${INK}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">`;
  for (const [d, fill] of PARTS) s += `<path d="${d}" fill="${fill === 'flag' ? flag : fill || 'none'}"/>`;
  s += `</g><path d="M8.2 21v13" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity="0.55"/>`;
  for (const [x, y] of EYES) s += `<circle cx="${x}" cy="${y}" r="1.9" fill="${INK}"/><circle cx="${x - 0.6}" cy="${y - 0.7}" r="0.7" fill="#fff"/>`;
  for (const [x, y] of CHEEKS) s += `<circle cx="${x}" cy="${y}" r="1.7" fill="${CHEEK}" opacity="0.7"/>`;
  return s;
}

/**
 * The castle as a sprite: a canvas `px` device pixels wide (the 48 box scaled), drawn once per flag and size. The
 * outline stays 2.5 units of the box, about 3 CSS px at 64 px wide.
 */
export function castleSprite(doc, flag, px) {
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
  ctx.ellipse(24, 43.5, 20, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  for (const [d, fill] of PARTS) {
    const p = new Path2D(d);
    if (fill) {
      ctx.fillStyle = fill === 'flag' ? flag : fill;
      ctx.fill(p);
    }
    ctx.stroke(p);
  }
  ctx.strokeStyle = '#fff';
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 2;
  ctx.stroke(new Path2D('M8.2 21v13'));
  ctx.globalAlpha = 1;
  const dot = (x, y, r, fill, a = 1) => {
    ctx.globalAlpha = a;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const [x, y] of EYES) {
    dot(x, y, 1.9, INK);
    dot(x - 0.6, y - 0.7, 0.7, '#fff');
  }
  for (const [x, y] of CHEEKS) dot(x, y, 1.7, CHEEK, 0.7);
  ctx.globalAlpha = 1;
  return c;
}

/** Draw a castle sprite with its foot at (x, y) CSS px, `d` CSS px wide, growing in (`grow`) and fading (`alpha`). */
export function drawCastle(ctx, sprite, x, y, d, alpha = 1, grow = 1) {
  if (alpha <= 0) return;
  const s = d * grow;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(sprite, x - s / 2, y - (s * FOOT) / BOX, s, s);
  ctx.restore();
}
