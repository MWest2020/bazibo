// The paint bucket (Verfemmer): a fill is stored as an item, a point and a colour (drawing.js), and
// drawn by a raster flood fill of the page as it was under that point. Pure, tested in
// tests/tekenen.test.js; render.js draws the page on a FILL_PX canvas and asks this module which
// pixels the fill covers.
//
// Always at FILL_PX x FILL_PX, whatever the size of the canvas it is shown on, so the big page, the
// thumbnails, the home tile, a drawing that came in through Voortgang overzetten and Aankleden's
// print all fill exactly the same pixels (a gap of one pixel on a phone is a gap on a tablet too).
// FILL_PX also caps the work on a phone: one scanline pass over at most 1024 x 1024 pixels.
//
// A pixel belongs to the area when every channel is within FILL_TOLERANCE of the colour under the
// finger, so the soft, anti-aliased edge of a line stops the fill a pixel early; the area then
// grows by FILL_GROW pixels so it reaches under that edge and leaves no white halo. A line that is
// not closed lets the fill run on, at most to the edge of the page.

/** The fill raster: a square of FILL_PX pixels over the whole page (4 grid units a pixel). */
export const FILL_PX = 1024;
/** How far (0-255, per channel) a pixel may be from the colour under the finger and still fill. */
export const FILL_TOLERANCE = 32;
/** How many pixels the area grows after the flood, under the soft edge of the lines round it. */
export const FILL_GROW = 1;

/**
 * The pixels a fill covers. `rgba` is the page (w x h, 4 bytes a pixel, opaque), `seeds` are pixel
 * points [x, y]; each fills the area round it with its own colour as the target (a mirrored fill
 * has one seed per copy). Returns { mask: Uint8Array (1 = filled), count, targets: [[r, g, b]],
 * box: { x0, y0, x1, y1 } round the filled pixels, or null }. A scanline fill with a stack: every
 * pixel is looked at a few times at most, and a pixel of exactly the target colour (most of an
 * area) is one comparison.
 */
export function floodMask(rgba, w, h, seeds, tol = FILL_TOLERANCE) {
  const mask = new Uint8Array(w * h);
  const bytes = rgba.byteOffset % 4 ? rgba.slice() : rgba;
  const px = new Uint32Array(bytes.buffer, bytes.byteOffset, w * h);
  const targets = [];
  let count = 0;
  let [bx0, by0, bx1, by1] = [w, h, -1, -1];
  for (const [sx0, sy0] of seeds) {
    const sx = Math.min(w - 1, Math.max(0, Math.floor(sx0)));
    const sy = Math.min(h - 1, Math.max(0, Math.floor(sy0)));
    const at = sy * w + sx;
    const tr = bytes[at * 4];
    const tg = bytes[at * 4 + 1];
    const tb = bytes[at * 4 + 2];
    const same = px[at];
    targets.push([tr, tg, tb]);
    if (mask[at]) continue; // an earlier copy already filled this area
    const ok = (i) => {
      if (mask[i]) return false;
      if (px[i] === same) return true;
      const p = i * 4;
      return Math.abs(bytes[p] - tr) <= tol && Math.abs(bytes[p + 1] - tg) <= tol && Math.abs(bytes[p + 2] - tb) <= tol;
    };
    const stack = [sx, sy];
    while (stack.length) {
      const y = stack.pop();
      let x = stack.pop();
      const row = y * w;
      if (!ok(row + x)) continue;
      while (x > 0 && ok(row + x - 1)) x--;
      if (x < bx0) bx0 = x;
      if (y < by0) by0 = y;
      if (y > by1) by1 = y;
      let upOpen = false;
      let downOpen = false;
      for (; x < w && ok(row + x); x++) {
        mask[row + x] = 1;
        count++;
        if (y > 0) {
          const up = ok(row - w + x);
          if (up && !upOpen) stack.push(x, y - 1);
          upOpen = up;
        }
        if (y < h - 1) {
          const down = ok(row + w + x);
          if (down && !downOpen) stack.push(x, y + 1);
          downOpen = down;
        }
      }
      if (x - 1 > bx1) bx1 = x - 1;
    }
  }
  return { mask, count, targets, box: bx1 < 0 ? null : { x0: bx0, y0: by0, x1: bx1, y1: by1 } };
}

/**
 * The mask grown by r pixels in every direction (a square: across, then up and down). New array.
 * `box` (inclusive, from floodMask) limits the work to the part that can change.
 */
export function grow(mask, w, h, r = FILL_GROW, box = { x0: 0, y0: 0, x1: w - 1, y1: h - 1 }) {
  const out = new Uint8Array(w * h);
  if (r <= 0 || !box) {
    out.set(mask);
    return out;
  }
  const x0 = Math.max(0, box.x0 - r);
  const x1 = Math.min(w - 1, box.x1 + r);
  const y0 = Math.max(0, box.y0 - r);
  const y1 = Math.min(h - 1, box.y1 + r);
  const across = new Uint8Array(w * h);
  for (let y = box.y0; y <= box.y1; y++) {
    const row = y * w;
    for (let k = -r; k <= r; k++) {
      // across[x] |= mask[x + k], for every x in the box whose x + k is on the page
      const a = Math.max(x0, -k);
      const b = Math.min(x1, w - 1 - k);
      for (let x = a; x <= b; x++) across[row + x] |= mask[row + x + k];
    }
  }
  for (let y = y0; y <= y1; y++) {
    const a = Math.max(0, y - r);
    const b = Math.min(h - 1, y + r);
    const row = y * w;
    for (let k = a; k <= b; k++) {
      const src = k * w;
      for (let x = x0; x <= x1; x++) out[row + x] |= across[src + x];
    }
  }
  return out;
}

/**
 * The filled pixels in their smallest box: { x0, y0, w, h, bits } or null. `box` (inclusive) is
 * where to look; without it the whole mask is searched.
 */
export function crop(mask, w, h, box = null) {
  let [x0, y0, x1, y1] = [w, h, -1, -1];
  const [sx0, sy0, sx1, sy1] = box ? [box.x0, box.y0, box.x1, box.y1] : [0, 0, w - 1, h - 1];
  for (let y = sy0; y <= sy1; y++) {
    const row = y * w;
    for (let x = sx0; x <= sx1; x++) {
      if (!mask[row + x]) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      y1 = y;
    }
  }
  if (x1 < 0) return null;
  const cw = x1 - x0 + 1;
  const ch = y1 - y0 + 1;
  const bits = new Uint8Array(cw * ch);
  for (let y = 0; y < ch; y++) bits.set(mask.subarray((y0 + y) * w + x0, (y0 + y) * w + x0 + cw), y * cw);
  return { x0, y0, w: cw, h: ch, bits };
}

/** '#rrggbb' as [r, g, b]. */
export const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/**
 * How far (0-255, per channel) the colour under the finger may be from the fill's colour and still
 * count as "that colour already" (a tap adds nothing). Tighter than FILL_TOLERANCE, so a colour from
 * "Meer kleuren" next to a palette colour (lichtgeel on geel) still fills, while the colour itself
 * (give or take the rounding of a scaled page) is a soft tick.
 */
export const SAME_TOLERANCE = 8;

/** Would a fill in `rgb` change nothing? Every area it starts in has that colour already. */
export function changesNothing(targets, rgb, tol = SAME_TOLERANCE) {
  return targets.every((t) => t.every((v, i) => Math.abs(v - rgb[i]) <= tol));
}

/** The colour under each seed (pixel points), as [r, g, b]. */
export function seedColours(rgba, w, h, seeds) {
  return seeds.map(([x0, y0]) => {
    const x = Math.min(w - 1, Math.max(0, Math.floor(x0)));
    const y = Math.min(h - 1, Math.max(0, Math.floor(y0)));
    const p = (y * w + x) * 4;
    return [rgba[p], rgba[p + 1], rgba[p + 2]];
  });
}

/** In `bits`, the value of a pixel of the area itself; 1 is the ring it grew under the lines. */
export const CORE = 2;

/**
 * The whole fill of one item on a page raster: the seeds are the item's point and its mirror
 * copies (grid units), turned into fill pixels. Returns whether it would change nothing (looked up
 * under the seeds first, so such a tap costs no flood) and the cropped area: { x0, y0, w, h, bits }
 * in fill pixels, or null, where a bit is CORE for the area itself and 1 for the ring it grew.
 * The page shows both; the raster that later fills flood keeps only the core, so filling the same
 * area again and again never eats into the line round it.
 */
export function fillArea(rgba, w, h, gridPts, grid, rgb) {
  const k = w / grid;
  const seeds = gridPts.map(([x, y]) => [x * k, y * k]);
  if (changesNothing(seedColours(rgba, w, h, seeds), rgb)) return { area: null, noop: true };
  const { mask, box } = floodMask(rgba, w, h, seeds);
  if (!box) return { area: null, noop: true };
  const r = FILL_GROW;
  const grown = grow(mask, w, h, r, box);
  for (let y = box.y0; y <= box.y1; y++) {
    const row = y * w;
    for (let x = box.x0; x <= box.x1; x++) if (mask[row + x]) grown[row + x] = CORE;
  }
  const outer = { x0: Math.max(0, box.x0 - r), y0: Math.max(0, box.y0 - r), x1: Math.min(w - 1, box.x1 + r), y1: Math.min(h - 1, box.y1 + r) };
  return { area: crop(grown, w, h, outer), noop: false };
}
