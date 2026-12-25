// Flipperkast's pictures, our own (SVG drawn in code): the palettes of the three tables (the canvas of flipperkast.js
// draws the play table in the same colours), the tile, the menu pictures and the how-to picture. Three tables of our
// own: the garden (flowers), the sea (shells), space (ringed planets). No ids, no url(#), no text.
export const INK = '#2e2a5a';
export const PALETTES = Object.freeze({
  // the garden (3-5): fresh grass, rose flowers with a honey middle, a teal flipper
  tuin: Object.freeze({ frame: '#fbf7f0', field: '#dff0d4', lane: '#d2e8c4', apron: '#c4e1b3', deco: '#c5e2b3', deco2: '#f6d6e2', wall: '#ffffff', drain: '#9dc98a', sling: '#5fc2a8', slingLit: '#bdeee0', bumper: '#f2a2bd', bumperLit: '#fbd3e0', bumperMid: '#f7d98b', glow: 'rgba(245,197,66,0.30)', starBase: '#ffffff', starBaseLit: '#fff0b0', starOff: '#ebe8f3', starOffEdge: '#9893b8', starLit: '#f6b92b', laneOff: '#b8c7b3', flipper: '#2a8f88', flipperUp: '#36a69e', ball: '#a9d3f5', ballShade: '#74aee0', rowOff: '#ffffff', rowOffEdge: '#7d78a3', starRing: '#c4bfdc', fish: '#5fc2a8', holeRim: '#cbbcf3', holeMouth: '#8b6bb0', holeDot: '#f7e3a1', saver: '#2a8f88', deco3: '#f7e3a1', patch: '#e7f4de', spinA: '#f7b6cb', spinB: '#e8789f', orbit: '#2a8f88', slingBody: '#9fd8c5', slingMark: '#ffffff', petal: '#fff3b0', leaf: '#8fcf7a', petalOff: 'rgba(46,42,90,0.32)', skill: '#f6b92b', skillBand: '#ead592', water: '#bfe7f7', slideEdge: '#7fc4e6', slideMouth: '#2c4f70' }),
  // the sea (6-7): light water with waves, coral shells, a sky-blue flipper
  zee: Object.freeze({ frame: '#fbf7f0', field: '#d6ecf7', lane: '#c4e1f1', apron: '#b5d8ec', deco: '#bfe0f1', deco2: '#9fcbe6', wall: '#ffffff', drain: '#8dc1e0', sling: '#f2b84b', slingLit: '#fbe1a4', bumper: '#f6a98f', bumperLit: '#fcd9cc', bumperMid: '#dd7f60', glow: 'rgba(245,197,66,0.30)', starBase: '#ffffff', starBaseLit: '#fff0b0', starOff: '#ebe8f3', starOffEdge: '#9893b8', starLit: '#f6b92b', laneOff: '#a9c3d3', flipper: '#3f86d0', flipperUp: '#5398dc', ball: '#bca4f3', ballShade: '#9278e0', rowOff: '#ffffff', rowOffEdge: '#7d78a3', starRing: '#c4bfdc', fish: '#f08a8a', holeRim: '#f6e3f3', holeMouth: '#2c4f70', holeDot: '#d9b0df', saver: '#3f86d0', patch: '#e2f2fa', weed: '#b2e0cc', spinA: '#fde7da', spinB: '#f08a5e', orbit: '#3f86d0', slingBody: '#f8cf86', slingMark: '#ffffff', petal: '#ffffff', petalOff: 'rgba(46,42,90,0.32)', skill: '#f6b92b', skillBand: '#e6d3a1', water: '#8fd3ef', slideMouth: '#2c4f70', slideEdge: '#4f9fd0' }),
  // space (8-10): a friendly evening blue, lilac planets with honey rings, a honey flipper
  ruimte: Object.freeze({ frame: '#fbf7f0', field: '#34306e', lane: '#2b2860', apron: '#423d84', deco: '#5f59a6', deco2: '#a9a2e6', wall: '#ecebff', drain: '#211f4d', sling: '#e8789f', slingLit: '#f6b9cd', bumper: '#9b8cf0', bumperLit: '#cbc2ff', bumperMid: '#d9d3ff', glow: 'rgba(214,206,255,0.26)', starBase: '#f4f2ff', starBaseLit: '#fff0b0', starOff: '#ebe8f3', starOffEdge: '#9893b8', starLit: '#f6b92b', laneOff: '#a8a2e6', flipper: '#f2b84b', flipperUp: '#f6c868', ball: '#a6ead8', ballShade: '#62c4aa', rowOff: '#ffffff', rowOffEdge: '#7d78a3', starRing: '#c4bfdc', fish: '#f2b84b', holeRim: '#e6e3f8', holeMouth: '#15132f', holeDot: '#c4bfe8', saver: '#f2d27a', patch: '#383474', spinA: '#ecebff', spinB: '#9b8cf0', orbit: '#f2d27a', slingBody: '#7a6ccc', slingMark: '#f6b9cd', petal: '#ffffff', petalOff: 'rgba(236,235,255,0.4)', skill: '#ffd25e', skillBand: '#ecc061', laneRay: '#ffe08a', helpRing: '#ffd866', water: '#8fd3ef', slideMouth: '#15132f', slideEdge: '#4f9fd0' }),
});

const f = (v) => +v.toFixed(1);
const TABLE_OF = { a3: 'tuin', a6: 'zee', a8: 'ruimte' };

/** The path of a five-point star round (x, y), radius r. */
export function starPath(x, y, r) {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    d += `${i ? 'L' : 'M'}${f(x + Math.cos(a) * rr)} ${f(y + Math.sin(a) * rr)}`;
  }
  return `${d}Z`;
}

const shade = (x, y, r) => `<circle cx="${f(x + r * 0.1)}" cy="${f(y + r * 0.2)}" r="${f(r)}" fill="${INK}" opacity="0.2"/>`;

/** A table's bumper at (x, y), radius r: a flower, a round shell or a planet with its ring. */
function bumper(table, x, y, r) {
  const p = PALETTES[table];
  const sw = f(Math.max(1.6, r * 0.16));
  let s = shade(x, y, r);
  if (table === 'tuin') {
    s += `<g fill="${p.bumper}" stroke="${INK}" stroke-width="${sw}">`;
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3 + 0.3;
      s += `<circle cx="${f(x + Math.cos(a) * r * 0.55)}" cy="${f(y + Math.sin(a) * r * 0.55)}" r="${f(r * 0.5)}"/>`;
    }
    s += `<circle cx="${x}" cy="${y}" r="${f(r * 0.46)}" fill="${p.bumperMid}"/></g><circle cx="${f(x - r * 0.14)}" cy="${f(y - r * 0.14)}" r="${f(r * 0.11)}" fill="#fff"/>`;
  } else if (table === 'zee') {
    s += `<circle cx="${x}" cy="${y}" r="${f(r)}" fill="${p.bumper}" stroke="${INK}" stroke-width="${sw}"/>`;
    let d = '';
    for (let k = -2; k <= 2; k++) d += `M${x} ${f(y + r * 0.6)}Q${f(x + k * r * 0.42)} ${f(y - r * 0.1)} ${f(x + k * r * 0.36)} ${f(y - r * 0.68)}`;
    s += `<path d="${d}" fill="none" stroke="${p.bumperMid}" stroke-width="${f(r * 0.15)}" stroke-linecap="round"/><circle cx="${x}" cy="${f(y + r * 0.6)}" r="${f(r * 0.17)}" fill="${p.bumperMid}" stroke="${INK}" stroke-width="${f(r * 0.11)}"/>`;
  } else {
    const ring = (sweep) => {
      const d = `M${f(x - r * 1.45)} ${y}A${f(r * 1.45)} ${f(r * 0.42)} 0 0 ${sweep} ${f(x + r * 1.45)} ${y}`;
      return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${f(r * 0.36)}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${p.bumperMid}" stroke-width="${f(r * 0.19)}" stroke-linecap="round"/>`;
    };
    s = `<g transform="rotate(-20 ${x} ${y})">${ring(1)}<circle cx="${x}" cy="${y}" r="${f(r)}" fill="${p.bumper}" stroke="${INK}" stroke-width="${sw}"/>${ring(0)}</g><circle cx="${f(x - r * 0.35)}" cy="${f(y - r * 0.38)}" r="${f(r * 0.16)}" fill="#fff" opacity="0.7"/>`;
  }
  return s;
}

/** A flipper from its pivot (px, py) to its tip (qx, qy), thick r0 at the pivot and r1 at the tip. */
function flipper(table, px, py, qx, qy, r0, r1) {
  const p = PALETTES[table];
  const len = Math.hypot(qx - px, qy - py);
  const ux = (qx - px) / len;
  const uy = (qy - py) / len;
  const d = `M${f(px - uy * r0)} ${f(py + ux * r0)}A${r0} ${r0} 0 0 1 ${f(px + uy * r0)} ${f(py - ux * r0)}L${f(qx + uy * r1)} ${f(qy - ux * r1)}A${r1} ${r1} 0 0 1 ${f(qx - uy * r1)} ${f(qy + ux * r1)}Z`;
  const sw = f(Math.max(1.6, r0 * 0.42));
  return (
    `<path d="${d}" fill="${p.flipper}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"/>` +
    `<path d="M${f(px + ux * r0 + uy * r0 * 0.4)} ${f(py + uy * r0 - ux * r0 * 0.4)}L${f(qx - ux * r1 + uy * r1 * 0.3)} ${f(qy - uy * r1 - ux * r1 * 0.3)}" stroke="#fff" stroke-width="${f(r0 * 0.3)}" stroke-linecap="round" opacity="0.5"/>` +
    `<circle cx="${px}" cy="${py}" r="${f(r0 * 0.36)}" fill="#fff" stroke="${INK}" stroke-width="${f(sw * 0.6)}"/>`
  );
}

/** The ball at (x, y), radius r. */
function ball(table, x, y, r) {
  const p = PALETTES[table];
  return `${shade(x, y, r)}<circle cx="${x}" cy="${y}" r="${r}" fill="${p.ball}" stroke="${INK}" stroke-width="${f(Math.max(1.6, r * 0.32))}"/><path d="M${f(x - r * 0.5)} ${f(y - r * 0.1)}a${f(r * 0.55)} ${f(r * 0.55)} 0 0 1 ${f(r * 0.45)} -${f(r * 0.45)}" fill="none" stroke="#fff" stroke-width="${f(r * 0.24)}" stroke-linecap="round"/>`;
}

/** A star on its round base at (x, y), base radius r: shining (with its soft glow) or still waiting. */
function star(table, x, y, r, lit) {
  const p = PALETTES[table];
  const sw = f(Math.max(1.5, r * 0.2));
  let s = lit ? `<circle cx="${x}" cy="${y}" r="${f(r * 1.45)}" fill="${p.starLit}" opacity="0.3"/>` : '';
  s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${lit ? p.starBaseLit : p.starBase}" stroke="${INK}" stroke-width="${sw}"/>`;
  s += `<path d="${starPath(x, y + r * 0.04, r * 0.7)}" fill="${lit ? p.starLit : p.starOff}" stroke="${lit ? INK : p.starOffEdge}" stroke-width="${f(sw * 0.8)}" stroke-linejoin="round"/>`;
  return s;
}

/** The table's own quiet pattern at the given spots: grass, little waves or far-away dots. */
function deco(table, spots, k = 1) {
  const p = PALETTES[table];
  if (table === 'ruimte') return spots.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${f((i % 2 ? 1.1 : 1.6) * k)}" fill="${i % 3 ? p.deco : p.deco2}"/>`).join('');
  const d = spots.map(([x, y]) => (table === 'tuin' ? `M${f(x - 3 * k)} ${f(y + 3 * k)}l${f(1.5 * k)}-${f(5 * k)}M${x} ${f(y + 3 * k)}l${f(k)}-${f(7 * k)}M${f(x + 3.5 * k)} ${f(y + 3 * k)}v-${f(4.5 * k)}` : `M${f(x - 8 * k)} ${y}q${f(4 * k)}-${f(5 * k)} ${f(8 * k)} 0t${f(8 * k)} 0`)).join('');
  return `<path d="${d}" fill="none" stroke="${p.deco}" stroke-width="${f(2.2 * k)}" stroke-linecap="round"/>`;
}

/**
 * The upright table from (x0, y0) to (x1, y1): a round arch at the top, a white rail of thickness t round the field,
 * the two corners under the flippers and the drain between them; `lane` keeps that much free at the right for the
 * lane of the spring.
 */
function frame(table, x0, y0, x1, y1, t, c, lane = 0) {
  const p = PALETTES[table];
  const shape = (a, b, cc, e, r) => `M${a} ${f(b + r)}A${r} ${r} 0 0 1 ${cc} ${f(b + r)}V${f(e - r * 0.3)}a${f(r * 0.3)} ${f(r * 0.3)} 0 0 1-${f(r * 0.3)} ${f(r * 0.3)}H${f(a + r * 0.3)}a${f(r * 0.3)} ${f(r * 0.3)} 0 0 1-${f(r * 0.3)}-${f(r * 0.3)}Z`;
  const R = f((x1 - x0) / 2);
  const outer = shape(x0, y0, x1, y1, R);
  const inner = shape(x0 + t, y0 + t, x1 - t, y1 - t, f(R - t));
  const sw = f(Math.max(2.5, (x1 - x0) * 0.04));
  let s = `<path d="${outer}" fill="${p.wall}" stroke="${INK}" stroke-width="${sw}"/><path d="${inner}" fill="${p.field}" stroke="${INK}" stroke-width="${f(sw * 0.55)}"/>`;
  // the two corners (the apron) and the drain between them
  const xi = x0 + t;
  const xj = x1 - t - lane;
  const yb = y1 - t;
  const r3 = f((R - t) * 0.3);
  s += `<path d="M${xi} ${f(yb - c * 1.5)}L${f(xi + c)} ${f(yb - c * 0.75)}V${yb}H${f(xi + r3)}a${r3} ${r3} 0 0 1-${r3}-${r3}ZM${xj} ${f(yb - c * 1.5)}L${f(xj - c)} ${f(yb - c * 0.75)}V${yb}${lane ? `H${xj}` : `H${f(xj - r3)}a${r3} ${r3} 0 0 0 ${r3}-${r3}`}Z" fill="${p.apron}" stroke="${INK}" stroke-width="${f(sw * 0.55)}" stroke-linejoin="round"/>`;
  s += `<path d="M${f((xi + xj) / 2 - c * 0.7)} ${f(yb - sw * 0.9)}h${f(c * 1.4)}" stroke="${p.drain}" stroke-width="${f(sw * 0.9)}" stroke-linecap="round"/>`;
  return s;
}

/** A small table of `table` (the tile): the arch, two bumpers, a shining star, the ball, the two flippers. */
export function smallTableSvg(table = 'tuin', cls = 'fk-table-svg') {
  if (!PALETTES[table]) table = 'tuin';
  let s = frame(table, 6, 4, 94, 132, 5, 16);
  s += deco(table, [[25, 44], [76, 40], [50, 66], [79, 82], [38, 98]]);
  s += star(table, 50, 30, 10.5, true);
  s += bumper(table, 31, 62, 11.5) + bumper(table, 69, 62, 11.5);
  s += ball(table, 57, 89, 6.5);
  s += flipper(table, 27, 107, 45, 118, 5, 3.2) + flipper(table, 73, 107, 55, 118, 5, 3.2);
  return `<svg class="${cls}" viewBox="0 0 100 140" aria-hidden="true">${s}</svg>`;
}

/** The home tile: the garden table. */
export const tileSvg = () => smallTableSvg('tuin', 'fk-tile-svg');

/** Menu: the table of an age (the garden, the sea, space), each with its own bumper and colours. */
export function ageArt(age) {
  const table = TABLE_OF[age] || 'tuin';
  let s = frame(table, 16, 3, 84, 95, 4.5, 13);
  s += deco(table, table === 'zee' ? [[38, 26], [62, 62], [36, 66]] : [[30, 32], [70, 30], [72, 62], [30, 64], [50, 20]]);
  s += bumper(table, 50, 43, table === 'ruimte' ? 12.5 : 14.5);
  s += star(table, 66, 66, 7, true);
  s += ball(table, 36, 62, 5);
  s += flipper(table, 32, 76, 46, 84, 4.2, 2.8) + flipper(table, 68, 76, 54, 84, 4.2, 2.8);
  return `<svg class="fk-age-svg" viewBox="0 0 100 100" aria-hidden="true">${s}</svg>`;
}

/**
 * The how-to picture: a finger on the left half lifts the left flipper, a finger on the right half the right one; the
 * ball waits on the spring in the lane at the right and shoots up; a star shines. Each table's own thing: the garden's
 * flower in bloom, the sea's slide, space's three lanes and its second ball.
 */
export function howSvg(age) {
  const table = TABLE_OF[age] || 'tuin';
  const p = PALETTES[table];
  const mark = table === 'ruimte' ? p.wall : INK;
  const finger = (x, y, m) =>
    `<g transform="translate(${x} ${y}) rotate(${-14 * m}) scale(${1.3 * m} 1.3)"><path d="M-9-3l-4-5M4.5-8v-6M18-3l4-5" stroke="${mark}" stroke-width="2.4" stroke-linecap="round"/><path d="M0 0c0-6 9-6 9 0v14c4-2 9-1 10 3v12c0 9-6 14-14 14S-8 38-8 30V18c0-4 5-5 8-3z" fill="#f3d2b5" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/></g>`;
  let s = frame(table, 60, 4, 200, 200, 7, 20, 19);
  // the left half of the screen, a shade lighter, and the line between the halves
  s += `<path d="M130 11A63 63 0 0 0 67 74V174.1a18.9 18.9 0 0 0 18.9 18.9H130Z" fill="#fff" opacity="${table === 'ruimte' ? 0.1 : 0.3}"/><path d="M130 14V190" stroke="${mark}" stroke-width="2.2" stroke-dasharray="3 6" stroke-linecap="round" opacity="0.6"/>`;
  s += deco(table, [[90, 50], [160, 52], [112, 108], [86, 122], [150, 142]], 1.2);
  // the lane at the right: the ball on its spring, the way up
  s += `<path d="M174 92H193V174a19 19 0 0 1-19 19Z" fill="${p.lane}"/><path d="M174 92V192" stroke="${INK}" stroke-width="6.5" stroke-linecap="round"/><path d="M174 92V191" stroke="${p.wall}" stroke-width="3" stroke-linecap="round"/>`;
  s += `<path d="M178.5 176h10l-10 5 10 5-10 5" fill="none" stroke="${mark}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><rect x="177" y="170" width="13" height="5" rx="2.5" fill="${p.flipper}" stroke="${INK}" stroke-width="1.8"/>`;
  s += `<path d="M183.5 146V112" stroke="${mark}" stroke-width="3" stroke-dasharray="1 7" stroke-linecap="round"/><path d="M178 108l5.5-7 5.5 7" fill="none" stroke="${mark}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  s += ball(table, 183.5, 161, 6.5);
  if (age === 'a8') {
    // the three lanes at the top, the first one rolled through
    s += `<path d="M103 30v15M121 30v15M139 30v15M157 30v15" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M103 30v15M121 30v15M139 30v15M157 30v15" stroke="${p.wall}" stroke-width="3" stroke-linecap="round"/>`;
    // round lamps in the lanes, as on the table: the first lit
    s += `<circle cx="112" cy="37" r="4.5" fill="${p.starLit}" stroke="${INK}" stroke-width="1.6"/><circle cx="130" cy="37" r="4.5" fill="none" stroke="${p.laneOff}" stroke-width="1.6"/><circle cx="148" cy="37" r="4.5" fill="none" stroke="${p.laneOff}" stroke-width="1.6"/>`;
  }
  s += star(table, 99, 84, 13, true) + bumper(table, 147, 80, 14) + star(table, 142, 118, 9, false);
  if (age === 'a3') {
    // the flower in bloom: its petals round it
    for (const a of [-90, 30, 150]) {
      const r = (a * Math.PI) / 180;
      s += `<ellipse cx="${f(147 + Math.cos(r) * 20)}" cy="${f(80 + Math.sin(r) * 20)}" rx="4.6" ry="3" transform="rotate(${a} ${f(147 + Math.cos(r) * 20)} ${f(80 + Math.sin(r) * 20)})" fill="#fff" stroke="${INK}" stroke-width="1.4"/>`;
    }
  } else if (age === 'a6') {
    // the water slide up in the corner
    const d = 'M79 66Q81 42 99 41Q114 41 116 58';
    s += `<path d="${d}" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="6.4" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${p.water}" stroke-width="3.6" stroke-linecap="round"/>`;
  } else if (age === 'a8') {
    // the rocket ball beside the other, with its little flame
    s += `<circle cx="113" cy="111" r="4" fill="${p.starLit}" opacity="0.6"/><circle cx="109" cy="116" r="3" fill="#e8789f" opacity="0.5"/>${ball(table, 118, 105, 5.5)}`;
  }
  s += flipper(table, 87, 150, 115, 141, 6.5, 4) + flipper(table, 161, 150, 133, 141, 6.5, 4);
  s += finger(105, 178, -1) + finger(150, 178, 1);
  return `<svg class="fk-how-svg" viewBox="34 0 192 250" aria-hidden="true">${s}</svg>`;
}

/** A keepsake (what a table keeps from each win): the garden's flower, the sea's fish, space's star, in a soft gold ring. */
export function keepSvg(table = 'tuin') {
  let s = `<circle cx="32" cy="32" r="28" fill="#fff0b0" stroke="#f6b92b" stroke-width="3"/>`;
  if (table === 'zee') {
    s += `<ellipse cx="34" cy="32" rx="15" ry="10" fill="#f08a8a" stroke="${INK}" stroke-width="2.5"/><path d="M20 32l-9-7v14z" fill="#f08a8a" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="41" cy="29" r="2.5" fill="${INK}"/>`;
  } else if (table === 'ruimte') {
    s += `<path d="${starPath(32, 33, 17)}" fill="#f6b92b" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
  } else {
    for (let k = 0; k < 5; k++) {
      const a = (k * Math.PI * 2) / 5 - Math.PI / 2;
      s += `<circle cx="${(32 + Math.cos(a) * 10).toFixed(1)}" cy="${(32 + Math.sin(a) * 10).toFixed(1)}" r="8" fill="#f2a2bd" stroke="${INK}" stroke-width="2"/>`;
    }
    s += `<circle cx="32" cy="32" r="6" fill="#f2b84b" stroke="${INK}" stroke-width="2"/>`;
  }
  return `<svg class="fk-keep-svg" viewBox="0 0 64 64" aria-hidden="true">${s}</svg>`;
}
