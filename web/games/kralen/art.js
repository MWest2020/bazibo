// Kralenketting's drawings, all in code and all our own: beads (round, a block, a heart, a star; big
// or small; a number on the number beads) in the colours of rules.js, each with a hole and a shine,
// the string they hang on, the empty place with its question mark, the brackets under every repeat
// once the pattern is finished, the tier pictures and the home tile. Presentation attributes only.
import { COLOURS } from './rules.js';

const INK = '#28245c';
const STRING = '#a2774f';

/** A colour a little darker (for the edge). */
function darker(hex, f = 0.32) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.round(c * (1 - f)));
  return `#${ch.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

const SHAPE_PATH = {
  rond: (r) => `<circle cx="0" cy="0" r="${r}"/>`,
  blok: (r) => `<rect x="${-r * 0.92}" y="${-r * 0.92}" width="${r * 1.84}" height="${r * 1.84}" rx="${r * 0.38}"/>`,
  hart: (r) => `<path d="M0 ${r * 0.92}C${-r * 1.25} ${r * 0.1} ${-r * 1.05} ${-r * 1.05} 0 ${-r * 0.42}C${r * 1.05} ${-r * 1.05} ${r * 1.25} ${r * 0.1} 0 ${r * 0.92}z"/>`,
  ster: (r) => {
    let d = '';
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      const rr = k % 2 ? r * 0.55 : r * 1.08;
      d += `${k ? 'L' : 'M'}${(Math.cos(a) * rr).toFixed(1)} ${(Math.sin(a) * rr + r * 0.06).toFixed(1)}`;
    }
    return `<path d="${d}z" stroke-linejoin="round"/>`;
  },
};

/** One bead centred on (x, y), `r` its radius when big. */
export function beadSvg(b, x, y, r, cls = '') {
  const rr = b.z === 'small' ? r * 0.62 : r;
  const fill = COLOURS[b.c];
  const edge = b.c === 'wit' ? '#9a917e' : darker(fill);
  // the class sits on an inner group: a CSS animation's transform would replace the translate
  let s = `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><g${cls ? ` class="${cls}"` : ''}><g fill="${fill}" stroke="${edge}" stroke-width="${Math.max(2, rr * 0.13).toFixed(1)}">${SHAPE_PATH[b.s](rr)}</g>`;
  if (b.n === null || b.n === undefined) {
    s += `<ellipse cx="${(-rr * 0.32).toFixed(1)}" cy="${(-rr * 0.36).toFixed(1)}" rx="${(rr * 0.22).toFixed(1)}" ry="${(rr * 0.13).toFixed(1)}" fill="#ffffff" opacity="0.6"/>`;
    s += `<circle cx="0" cy="0" r="${(rr * 0.13).toFixed(1)}" fill="${edge}" opacity="0.55"/>`;
  } else {
    const fs = String(b.n).length > 2 ? rr * 0.85 : rr * 1.05;
    s += `<text x="0" y="${(fs * 0.36).toFixed(1)}" text-anchor="middle" font-size="${fs.toFixed(1)}" font-weight="900" fill="${INK}" class="kr-num">${b.n}</text>`;
  }
  return `${s}</g></g>`;
}

/** The empty place: a dashed ring with a question mark. */
export function gapSvg(x, y, r) {
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" class="kr-gap"><circle r="${r}" fill="#ffffff" stroke="${INK}" stroke-width="3" stroke-dasharray="7 6"/><text y="${(r * 0.36).toFixed(1)}" text-anchor="middle" font-size="${(r * 1.05).toFixed(1)}" font-weight="900" fill="${INK}" opacity="0.55" class="kr-num">?</text></g>`;
}

/**
 * Where every bead hangs in a box of w x h px: rows of beads (as many rows as it takes to keep them
 * big), each row a string from left to right. Returns { r, pos: [[x, y]], rows, per }.
 */
export function stringLayout(n, w, h, maxR = 38) {
  // as few rows as keep the beads nearly as big as they can be (so a row is never one lone bead)
  const fits = [1, 2, 3].map((rows) => {
    const per = Math.ceil(n / rows);
    return { r: Math.min(maxR, (w - 16) / per / 2.3, h / rows / 2.9), rows, per };
  });
  const top = Math.max(...fits.map((f) => f.r));
  const best = fits.find((f) => f.r >= top * 0.85);
  const { r, rows, per } = best;
  const step = r * 2.3;
  const rowH = h / rows;
  const pos = [];
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / per);
    const k = i % per;
    const inRow = Math.min(per, n - row * per);
    const x0 = (w - (inRow - 1) * step) / 2;
    pos.push([x0 + k * step, rowH * (row + 0.5)]);
  }
  return { r, pos, rows, per, step };
}

/** The whole string: the cord, every bead, the gap (or its bead once found), the repeat brackets. */
export function stringSvg(q, w, h, { filled = false, brackets = false } = {}) {
  const n = q.seq.length;
  const L = stringLayout(n, w, h);
  let s = '';
  // the cord of every row, a little longer than its beads, ending in a knot
  for (let row = 0; row < L.rows; row++) {
    const first = row * L.per;
    const last = Math.min(n, first + L.per) - 1;
    if (first > last) continue;
    const y = L.pos[first][1];
    const x0 = L.pos[first][0] - L.r * 1.3;
    const x1 = L.pos[last][0] + L.r * 1.3;
    s += `<path d="M${x0.toFixed(1)} ${y.toFixed(1)}H${x1.toFixed(1)}" stroke="${STRING}" stroke-width="4" stroke-linecap="round"/>`;
    s += `<circle cx="${x0.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="${STRING}"/>`;
  }
  q.seq.forEach((b, i) => {
    const [x, y] = L.pos[i];
    if (i === q.gap && !filled) s += gapSvg(x, y, L.r);
    else s += beadSvg(b, x, y, L.r, i === q.gap ? 'kr-found' : 'kr-bead');
  });
  if (brackets && q.repeat) {
    for (let start = 0; start + q.repeat <= n; start += q.repeat) {
      const a = L.pos[start];
      const b = L.pos[start + q.repeat - 1];
      if (a[1] !== b[1]) continue; // a repeat that wraps to the next row gets no bracket
      const y = a[1] + L.r * 1.25;
      s += `<path d="M${(a[0] - L.r * 0.8).toFixed(1)} ${y.toFixed(1)}v6H${(b[0] + L.r * 0.8).toFixed(1)}v-6" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity="0.5" class="kr-bracket"/>`;
    }
  }
  return { svg: s, layout: L };
}

/** A bead on its own (a button in the tray). */
export function trayBeadSvg(b) {
  return `<svg class="kr-tray-svg" viewBox="-50 -50 100 100" aria-hidden="true">${beadSvg(b, 0, 0, 38)}</svg>`;
}

/** The tier pictures and the home tile: a short string of beads. */
export function miniString(beads, gapAt = -1) {
  const w = 300;
  const h = 100;
  const step = w / beads.length;
  let s = `<path d="M6 50H${w - 6}" stroke="${STRING}" stroke-width="5" stroke-linecap="round"/>`;
  beads.forEach((b, i) => {
    const x = step * (i + 0.5);
    s += i === gapAt ? gapSvg(x, 50, 26) : beadSvg(b, x, 50, 30);
  });
  return `<svg class="kr-mini-svg" viewBox="0 0 ${w} ${h}" aria-hidden="true">${s}</svg>`;
}

const B = (c, s = 'rond', z = 'big', n = null) => ({ c, s, z, n });
export function tierArt(tier) {
  if (tier === 't1') return miniString([B('rood'), B('geel'), B('rood'), B('geel'), B('rood')], 4);
  if (tier === 't2') return miniString([B('blauw', 'hart'), B('blauw', 'ster'), B('blauw', 'hart', 'small'), B('blauw', 'ster'), B('blauw', 'hart')], 2);
  return miniString([B('geel', 'rond', 'big', 2), B('geel', 'rond', 'big', 4), B('geel', 'rond', 'big', 6), B('geel', 'rond', 'big', 8)], 3);
}

export function tileSvg() {
  const beads = [B('rood'), B('geel', 'ster'), B('blauw', 'hart'), B('rood'), B('geel', 'ster'), B('blauw', 'hart')];
  let s = `<path d="M8 30C40 90 80 96 112 34" fill="none" stroke="${STRING}" stroke-width="4" stroke-linecap="round"/>`;
  const pts = [[16, 44], [30, 62], [47, 73], [65, 75], [83, 66], [99, 51]];
  beads.forEach((b, i) => {
    s += i === 5 ? gapSvg(pts[i][0], pts[i][1], 10) : beadSvg(b, pts[i][0], pts[i][1], 11);
  });
  return `<svg class="kr-tile-svg" viewBox="0 0 120 100" aria-hidden="true">${s}</svg>`;
}

/** The how-to picture: a bead travelling from the tray to the empty place. */
export function howSvg() {
  return `<svg class="kr-how-svg" viewBox="0 0 300 130" aria-hidden="true">
    <path d="M10 40H290" stroke="${STRING}" stroke-width="5" stroke-linecap="round"/>
    ${beadSvg(B('rood'), 40, 40, 22)}${beadSvg(B('geel'), 95, 40, 22)}${beadSvg(B('rood'), 150, 40, 22)}${beadSvg(B('geel'), 205, 40, 22)}${gapSvg(260, 40, 20)}
    ${beadSvg(B('rood'), 200, 108, 18)}
    <path d="M222 102c22-8 34-24 36-40" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="6 6"/>
    <path d="M250 66l8-6 6 9" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}
