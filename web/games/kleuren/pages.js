// Every colouring page has a key, which is also its key in the save:
//   p:<picture id>        a picture for the youngest (pictures.js)
//   f:<tier>:<seed>       one of the free mandalas (FREE_MANDALAS)
//   m:<tier>:<seed>       a new mandala made in the full version (endless; the save keeps the last 30)
// pageFor(key) turns a key into what the screen draws.
// Two release flags change what it draws (web/js/release.js); with both off it is exactly as before:
//   'kleuren-achtergrond'  every page gets a background part `bg` under everything (the white around
//                          and behind the drawing, and every white gap between its parts), coloured
//                          like any other part; drawn without an outline, so blank it looks the same
//   'kleuren-meer'         the pictures of pictures-meer.js after PICTURES
import { PICTURES, FREE_PICTURES } from './pictures.js';
import { MORE_PICTURES, FREE_MORE } from './pictures-meer.js';
import { makeMandala, groupOf, MANDALA_TIERS, FREE_MANDALAS } from './mandala.js';
import { isOn } from '../../js/release.js';

export const BG_FLAG = 'kleuren-achtergrond';
export const MORE_FLAG = 'kleuren-meer';
/** The id of the background part (never a picture's or a mandala's own region id). */
export const BG = 'bg';

/** The pictures in the list, in their order: PICTURES, then (flag on) MORE_PICTURES. */
export const pictureList = () => (isOn(MORE_FLAG) ? [...PICTURES, ...MORE_PICTURES] : PICTURES);
/** Whether the picture at `index` of pictureList() is in the free version. */
export const freePicture = (index) => index < FREE_PICTURES || (index >= PICTURES.length && index < PICTURES.length + FREE_MORE);
/** How many pictures are free now. */
export const freePictureCount = () => pictureList().filter((_, i) => freePicture(i)).length;

/** The background part of a page with this viewBox: one closed rectangle over all of it, no outline. */
export function bgRegion(viewBox) {
  const [x, y, w, h] = viewBox.split(' ').map(Number);
  return { id: BG, d: `M${x} ${y}H${x + w}V${y + h}H${x}Z`, line: false };
}
const withBg = (regions, viewBox) => (isOn(BG_FLAG) ? [bgRegion(viewBox), ...regions] : regions);

export const pictureKey = (id) => `p:${id}`;
export const mandalaKey = (tier, seed, free = false) => `${free ? 'f' : 'm'}:${tier}:${seed}`;
export const FREE_MANDALA_KEYS = FREE_MANDALAS.map((m) => mandalaKey(m.tier, m.seed, true));

const cache = new Map(); // mandalas are made once per session

/** Parse a key; null when it is not one of ours. */
export function parseKey(key) {
  const m = /^(p):([a-z]+)$|^([fm]):(m[12]):(\d{1,10})$/.exec(String(key));
  if (!m) return null;
  if (m[1]) {
    const index = pictureList().findIndex((p) => p.id === m[2]);
    return index < 0 ? null : { kind: 'picture', id: m[2], index };
  }
  const seed = Number(m[5]);
  if (!Number.isSafeInteger(seed)) return null;
  const free = m[3] === 'f';
  if (free && !FREE_MANDALAS.some((x) => x.tier === m[4] && x.seed === seed)) return null;
  return { kind: 'mandala', tier: m[4], seed, free };
}

/** What the screen draws for `key`: { key, kind, regions, deco, viewBox, stroke, ... }, or null. */
export function pageFor(key) {
  const k = parseKey(key);
  if (!k) return null;
  if (k.kind === 'picture') {
    const p = pictureList()[k.index];
    return { key, kind: 'picture', id: p.id, name: p.name, index: k.index, free: freePicture(k.index), regions: withBg(p.regions, '0 0 200 200'), deco: p.deco, viewBox: '0 0 200 200', stroke: 3 };
  }
  const id = `${k.tier}:${k.seed}`;
  if (!cache.has(id)) cache.set(id, makeMandala(k.tier, k.seed));
  const m = cache.get(id);
  return { key, kind: 'mandala', tier: k.tier, seed: k.seed, free: k.free, random: !k.free, mandala: m, regions: withBg(m.regions, '-100 -100 200 200'), deco: '', viewBox: '-100 -100 200 200', stroke: k.tier === 'm1' ? 1.5 : 1.15, symmetry: MANDALA_TIERS[k.tier].symmetry };
}

/** The region ids a tap on `id` colours: just `id`, or all its copies when `mirror` is on (mandalas). */
export function targets(page, id, mirror) {
  if (!page.regions.some((r) => r.id === id)) return [];
  if (id === BG) return [id]; // the background is one part, also when mirroring
  return page.kind === 'mandala' && mirror ? groupOf(page.mandala, id) : [id];
}

/** Every page key in the list order now: the pictures, then the free mandalas. */
export const listKeys = () => [...pictureList().map((p) => pictureKey(p.id)), ...FREE_MANDALA_KEYS];
/** The same with 'kleuren-meer' off. */
export const LIST_KEYS = [...PICTURES.map((p) => pictureKey(p.id)), ...FREE_MANDALA_KEYS];
