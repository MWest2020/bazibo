// Glijhockey's pictures, our own (SVG drawn in code, after the mockups a1-a4 of docs/design/mockups-2026-12/): the
// pushers with their signs (a ring for side a, a square for side b, Bol's friendly face), the puck, the small table
// of the tile and the menu, the menu's pictures, the dots that count goals and the how-to pictures. The play table
// itself is drawn on the canvas by glijhockey.js in the same colours (COLOURS). No ids, no url(#), no text.
export const INK = '#2e2a5a';
export const COLOURS = Object.freeze({
  a: Object.freeze({ fill: '#2a8f88', dark: '#1f6f69', tint: '#d4ece9', mark: '#d4ece9' }), // teal, a ring
  b: Object.freeze({ fill: '#e07a4f', dark: '#b45a35', tint: '#fbe3d6', mark: '#fbe3d6' }), // orange, a square
  bol: Object.freeze({ fill: '#5bb0e8', dark: '#3f86d0', tint: '#dceefa', mark: '#ffffff' }), // Bol, a face
  puck: Object.freeze({ fill: '#f5c542', dark: '#c99a17' }),
  table: '#fbf8f2',
  line: '#7d7a9c',
  goal: '#46418f',
});

/** A pusher seen from above at (x, y), radius r: its colour and its sign (colour is never the only cue). */
export function pusherSvg(kind, x, y, r) {
  const c = COLOURS[kind];
  let s = `<circle cx="${x}" cy="${y + r * 0.12}" r="${r}" fill="${c.dark}" stroke="${INK}" stroke-width="${r * 0.08}"/>`;
  s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${c.fill}" stroke="${INK}" stroke-width="${r * 0.08}"/>`;
  if (kind === 'a') s += `<circle cx="${x}" cy="${y}" r="${r * 0.42}" fill="${c.mark}" stroke="${INK}" stroke-width="${r * 0.07}"/>`;
  else if (kind === 'b') s += `<rect x="${x - r * 0.4}" y="${y - r * 0.4}" width="${r * 0.8}" height="${r * 0.8}" rx="${r * 0.12}" fill="${c.mark}" stroke="${INK}" stroke-width="${r * 0.07}"/>`;
  else {
    // Bol: two eyes, a smile, pink cheeks
    s += `<circle cx="${x - r * 0.3}" cy="${y - r * 0.1}" r="${r * 0.11}" fill="${INK}"/><circle cx="${x + r * 0.3}" cy="${y - r * 0.1}" r="${r * 0.11}" fill="${INK}"/>`;
    s += `<circle cx="${x - r * 0.55}" cy="${y + r * 0.18}" r="${r * 0.12}" fill="#f2a1b5" opacity="0.8"/><circle cx="${x + r * 0.55}" cy="${y + r * 0.18}" r="${r * 0.12}" fill="#f2a1b5" opacity="0.8"/>`;
    s += `<path d="M${x - r * 0.28} ${y + r * 0.2}q${r * 0.28} ${r * 0.26} ${r * 0.56} 0" fill="none" stroke="${INK}" stroke-width="${r * 0.09}" stroke-linecap="round"/>`;
  }
  s += `<path d="M${x - r * 0.62} ${y - r * 0.3}a${r * 0.7} ${r * 0.7} 0 0 1 ${r * 0.5} -${r * 0.4}" fill="none" stroke="#ffffff" stroke-width="${r * 0.1}" stroke-linecap="round" opacity="0.55"/>`;
  return s;
}

/** The puck at (x, y), radius r. */
export function puckSvg(x, y, r) {
  const c = COLOURS.puck;
  return `<circle cx="${x}" cy="${y + r * 0.14}" r="${r}" fill="${c.dark}" stroke="${INK}" stroke-width="${r * 0.1}"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c.fill}" stroke="${INK}" stroke-width="${r * 0.1}"/><circle cx="${x}" cy="${y}" r="${r * 0.52}" fill="none" stroke="${c.dark}" stroke-width="${r * 0.12}"/>`;
}

/** A small table lying wide (side a at the left): the tile and the menu's head. `b`: 'b' or 'bol'. */
export function smallTableSvg(b = 'b', cls = 'gh-table-svg') {
  const w = 220;
  const h = 128;
  let s = `<rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="22" fill="${COLOURS.table}" stroke="${INK}" stroke-width="4"/>`;
  s += `<path d="M25 6h85v116H25a19 19 0 0 1-19-19V25a19 19 0 0 1 19-19z" fill="${COLOURS.a.tint}"/>`;
  s += `<path d="M110 6h85a19 19 0 0 1 19 19v78a19 19 0 0 1-19 19h-85z" fill="${COLOURS[b].tint}"/>`;
  s += `<rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="22" fill="none" stroke="${INK}" stroke-width="4"/>`;
  s += `<path d="M110 8v112" stroke="${COLOURS.line}" stroke-width="3" stroke-dasharray="5 6"/>`;
  s += `<circle cx="110" cy="64" r="22" fill="none" stroke="${COLOURS.line}" stroke-width="3"/>`;
  s += `<rect x="3" y="38" width="9" height="52" rx="4.5" fill="${COLOURS.goal}"/><rect x="${w - 12}" y="38" width="9" height="52" rx="4.5" fill="${COLOURS.goal}"/>`;
  s += pusherSvg('a', 56, 64, 24);
  s += pusherSvg(b, 166, 60, 24);
  s += puckSvg(118, 70, 13);
  return `<svg class="${cls}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${s}</svg>`;
}

/** The home tile. */
export const tileSvg = () => smallTableSvg('b', 'gh-tile-svg');

/** Menu: Samen (two pushers facing each other across a line) or Tegen Bol. */
export function modeArt(mode) {
  if (mode === 'bol') return `<svg viewBox="0 0 80 80" aria-hidden="true">${pusherSvg('bol', 40, 38, 30)}</svg>`;
  return `<svg viewBox="0 0 120 80" aria-hidden="true"><rect x="3" y="14" width="114" height="52" rx="14" fill="${COLOURS.table}" stroke="${INK}" stroke-width="3.5"/><path d="M60 16v48" stroke="${COLOURS.line}" stroke-width="3" stroke-dasharray="4 5"/>${pusherSvg('a', 32, 39, 17)}${pusherSvg('b', 88, 39, 17)}</svg>`;
}

/** Menu: Rustig (one slow wave) or Wat sneller (a quicker wave); Snel (the speeds by age, 'glijhockey-snel'): three
 *  quick streaks and a small puck. */
export function speedArt(speed) {
  if (speed === 'snel') return `<svg viewBox="0 0 96 80" aria-hidden="true"><path d="M8 28h48M18 40h46M8 52h48" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>${puckSvg(82, 40, 7)}</svg>`;
  const d = speed === 'fast' ? 'M8 40q8-18 16 0t16 0 16 0 16 0 16 0' : 'M8 40q18-22 36 0t36 0';
  return `<svg viewBox="0 0 96 80" aria-hidden="true"><path d="${d}" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>${puckSvg(speed === 'fast' ? 84 : 86, 40, 9)}</svg>`;
}

/** Menu: play to n, n dots in rows (the numeral is the card's title). */
export function toArt(n) {
  const rows = n === 3 ? [2, 1] : n === 5 ? [3, 2] : [4, 3];
  let s = '';
  rows.forEach((k, j) => {
    for (let i = 0; i < k; i++) s += `<circle cx="${40 + (i - (k - 1) / 2) * 17}" cy="${28 + j * 18}" r="7" fill="${COLOURS.bol.fill}" stroke="${INK}" stroke-width="2.5"/>`;
  });
  return `<svg viewBox="0 0 80 64" aria-hidden="true">${s}</svg>`;
}

/** One goal dot of `kind` (filled for a goal, a dashed outline for one still to come). */
export function dotSvg(kind, x, y, r, on) {
  const c = COLOURS[kind];
  const shape = (fill, stroke, dash) =>
    kind === 'b'
      ? `<rect x="${x - r}" y="${y - r}" width="${r * 2}" height="${r * 2}" rx="${r * 0.3}" fill="${fill}" stroke="${stroke}" stroke-width="${r * 0.28}"${dash}/>`
      : `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${r * 0.28}"${dash}/>`;
  if (!on) return shape('#ffffff', c.dark, ` stroke-dasharray="${r * 0.5} ${r * 0.4}"`);
  const inner = kind === 'b' ? `<rect x="${x - r * 0.3}" y="${y - r * 0.3}" width="${r * 0.6}" height="${r * 0.6}" fill="#ffffff"/>` : kind === 'a' ? `<circle cx="${x}" cy="${y}" r="${r * 0.35}" fill="#ffffff"/>` : '';
  return shape(c.fill, INK, '') + inner;
}

/** A row of goal dots for the end card: `n` of `to` filled. */
export function dotsRowSvg(kind, n, to) {
  let s = '';
  for (let i = 0; i < to; i++) s += dotSvg(kind, 14 + i * 28, 14, 10, i < n);
  return `<svg class="gh-dots-svg" viewBox="0 0 ${to * 28} 28" aria-hidden="true">${s}</svg>`;
}

/** The how-to picture: a finger on your pusher, the puck, the goal on the other side. */
export function howSvg(mode) {
  const b = mode === 'bol' ? 'bol' : 'b';
  const finger = (x, y) =>
    `<g transform="translate(${x} ${y})"><path d="M0 0c0-6 9-6 9 0v14c4-2 9-1 10 3v12c0 9-6 14-14 14S-8 38-8 30V18c0-4 5-5 8-3z" fill="#f3d2b5" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/></g>`;
  let s = `<rect x="4" y="4" width="252" height="112" rx="20" fill="${COLOURS.table}" stroke="${INK}" stroke-width="3.5"/>`;
  s += `<path d="M24 6h106v108H24A18 18 0 0 1 6 96V24A18 18 0 0 1 24 6z" fill="${COLOURS.a.tint}"/><path d="M130 6h106a18 18 0 0 1 18 18v72a18 18 0 0 1-18 18H130z" fill="${COLOURS[b].tint}"/>`;
  s += `<rect x="4" y="4" width="252" height="112" rx="20" fill="none" stroke="${INK}" stroke-width="3.5"/><path d="M130 8v104" stroke="${COLOURS.line}" stroke-width="3" stroke-dasharray="5 6"/>`;
  s += `<rect x="4" y="34" width="9" height="52" rx="4.5" fill="${COLOURS.goal}"/><rect x="247" y="34" width="9" height="52" rx="4.5" fill="${COLOURS.goal}"/>`;
  s += `<path d="M98 60h88" fill="none" stroke="${COLOURS.puck.dark}" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round"/><path d="M180 52l10 8-10 8" fill="none" stroke="${COLOURS.puck.dark}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
  s += pusherSvg('a', 62, 60, 24) + puckSvg(100, 60, 12) + pusherSvg(b, 208, 40, 20) + finger(60, 62);
  return `<svg class="gh-how-svg" viewBox="0 0 260 120" aria-hidden="true">${s}</svg>`;
}
