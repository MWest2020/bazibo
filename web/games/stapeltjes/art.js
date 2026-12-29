// Stapeltjes' drawings, all in code: the home tile (a little stack of picture tiles), the layout cards of the menu
// (each layout seen from above, the top layer lighter), the how-to picture (a row of four: the two free ones at the
// ends are the same picture) and the light bulb. The pictures on the tiles are Paartjes' (memory/art.js). No ids,
// url(#), <use> or text.
import { cardPictureSvg } from '../memory/art.js';
import { places } from './rules.js';

const INK = '#28245c';
const n = (v) => Math.round(v * 10) / 10;

/** One tile seen from the front: its edge, its white face and a picture (or none). `dim`: a tile that is not free. */
function tileAt(x, y, w, h, pic = '', { dim = false, ring = false } = {}) {
  const d = n(w * 0.1);
  let out = `<rect x="${n(x)}" y="${n(y + d)}" width="${n(w)}" height="${n(h)}" rx="${n(w * 0.16)}" fill="#c9bfa6" stroke="${INK}" stroke-width="1.6"/>`;
  out += `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(w * 0.16)}" fill="${dim ? '#cfd2db' : '#fffdf6'}" stroke="${ring ? '#c45f00' : INK}" stroke-width="${ring ? 3.4 : 1.6}"/>`;
  if (pic) {
    const s = Math.min(w, h) * 0.8;
    // Paartjes' picture keeps its own viewBox (48 or 200 units): placed by x, y, width and height
    out += cardPictureSvg(pic).replace('<svg ', `<svg x="${n(x + (w - s) / 2)}" y="${n(y + (h - s) / 2)}" width="${n(s)}" height="${n(s)}" opacity="${dim ? 0.45 : 1}" `);
  }
  return out;
}

/** The home tile: three tiles side by side, one more lying on the middle one; the two strawberries at the ends are
 *  free (a side open), the dog under the boat is not (grey), the boat on top is free. */
export function tileSvg() {
  const w = 34;
  const h = 42;
  let out = `<rect width="120" height="120" rx="18" fill="#e2f1ef"/>`;
  out += tileAt(7, 52, w, h, 'strawberry');
  out += tileAt(43, 52, w, h, 'dog', { dim: true });
  out += tileAt(79, 52, w, h, 'strawberry');
  out += tileAt(43, 22, w, h, 'boat');
  return `<svg class="st-tile-svg" viewBox="0 0 120 120" aria-hidden="true">${out}</svg>`;
}

/** A layout seen from above, for its card in the menu: every tile a little rounded box, the top layer lighter. */
export function layoutArt(layout) {
  const pl = places(layout);
  const W = Math.max(...pl.map((p) => p.x)) + 2;
  const H = Math.max(...pl.map((p) => p.y)) + 2;
  const u = 10;
  const lift = 3;
  const fills = ['#8fd0c9', '#ffd23f'];
  let out = '';
  for (const p of pl.slice().sort((a, b) => a.z - b.z)) {
    const x = (p.x / 2) * u * 2 + 2; // the layer up straight up, as on the table
    const y = (p.y / 2) * u * 2.3 - p.z * lift + 2;
    out += `<rect x="${n(x + 1.5)}" y="${n(y + 2.5)}" width="${n(u * 2 - 3)}" height="${n(u * 2.3 - 3)}" rx="3" fill="#5f8f8a"/>`;
    out += `<rect x="${n(x + 1.5)}" y="${n(y + 1)}" width="${n(u * 2 - 3)}" height="${n(u * 2.3 - 3)}" rx="3" fill="${fills[p.z] ?? fills[1]}" stroke="${INK}" stroke-width="1.2"/>`;
  }
  const vw = (W / 2) * u * 2 + 4;
  const vh = (H / 2) * u * 2.3 + 6;
  return `<svg class="st-layout-svg" viewBox="${-lift - 1} ${-lift - 1} ${n(vw + lift + 2)} ${n(vh + lift + 2)}" aria-hidden="true">${out}</svg>`;
}

/**
 * The how-to card. Flat (3-5): a row of four tiles, the two fish at the ends free (an orange ring), the middle two grey.
 * Two layers (6-7, 8-10): a row of three with a tile lying on the right two; a fish free at the left end and a fish on
 * top (both ringed), the tiles under the top one grey.
 */
export function howSvg(twoLayers = false) {
  const w = 44;
  const h = 54;
  let out = '';
  if (!twoLayers) {
    out += tileAt(6, 20, w, h, 'fish', { ring: true });
    out += tileAt(54, 20, w, h, 'car', { dim: true });
    out += tileAt(102, 20, w, h, 'banana', { dim: true });
    out += tileAt(150, 20, w, h, 'fish', { ring: true });
    out += `<path d="M28 12V6H172V12" fill="none" stroke="#c45f00" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`;
    // the open side of each free end: a little arrow pointing out
    out += `<path d="M5 47h-4m3-4-3 4 3 4M195 47h4m-3-4 3 4-3 4" fill="none" stroke="#c45f00" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
    return `<svg class="st-how-svg" viewBox="-6 0 212 86" aria-hidden="true">${out}</svg>`;
  }
  out += tileAt(30, 44, w, h, 'fish', { ring: true });
  out += tileAt(78, 44, w, h, 'car', { dim: true });
  out += tileAt(126, 44, w, h, 'banana', { dim: true });
  // the tile on top: a soft shadow on the two under it, then the tile
  out += `<rect x="99" y="25" width="${w}" height="${h}" rx="7" fill="#28245c" opacity="0.25"/>`;
  out += tileAt(102, 18, w, h, 'fish', { ring: true });
  // the pair's bracket and the free fish's open side
  out += `<path d="M52 36V10H124V14" fill="none" stroke="#c45f00" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  out += `<path d="M27 71h-4m3-4-3 4 3 4" fill="none" stroke="#c45f00" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<svg class="st-how-svg" viewBox="0 0 200 110" aria-hidden="true">${out}</svg>`;
}

export const BULB = '<path d="M12 2.8a6.6 6.6 0 0 0-4 11.9c.7.6 1.1 1.4 1.1 2.3v.6h5.8V17c0-.9.4-1.7 1.1-2.3A6.6 6.6 0 0 0 12 2.8z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M9.4 20.2h5.2M10.4 22.4h3.2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>';
