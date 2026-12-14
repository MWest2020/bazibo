// The images for Google Play's promotional content (store/events/<version>/, made by tools/event_shots.py):
// each is the size its name says (…-1920x1080.png, …-1080x1080.png, …-512x512.png), a 24-bit PNG without alpha,
// at most 1 MB, and everything that is not the flat background lies inside Play's safe zone: 15% from the top,
// 20% from the bottom, 10% from each side (support.google.com/googleplay/android-developer/answer/12929944).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';

const ROOT = new URL('..', import.meta.url).pathname;
const EVENTS = join(ROOT, 'store', 'events');
const SAFE = { top: 0.15, bottom: 0.2, side: 0.1 };
const MAX_BYTES = 1024 * 1024;
// a pixel is content when a channel differs from the background by more than this (the 512 px copies are
// resampled, so their background stays flat but an edge may blend a little)
const TOLERANCE = 6;

/** A non-interlaced 8-bit PNG: { width, height, colorType, channels, transparency, pixels } (filters undone).
 *  Throws on a truncated image or an unknown filter, so a broken file never passes as background. */
function decodePng(buf) {
  assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'a PNG');
  let pos = 8;
  let width = 0, height = 0, colorType = -1, depth = 0, interlace = 0, transparency = false;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('latin1', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      depth = data[8];
      colorType = data[9];
      interlace = data[12];
    } else if (type === 'IDAT') idat.push(data);
    else if (type === 'tRNS') transparency = true;
    else if (type === 'IEND') break;
    pos += 12 + len;
  }
  assert.equal(depth, 8, '8 bits per channel');
  assert.equal(interlace, 0, 'not interlaced');
  const channels = { 0: 1, 2: 3, 4: 2, 6: 4 }[colorType];
  assert.ok(channels, `colour type ${colorType} (palette images are not decoded here)`);
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  assert.equal(raw.length, height * (stride + 1), 'the image data is complete');
  const pixels = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)];
    assert.ok(f <= 4, `row ${y}: a known PNG filter (${f})`);
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const out = pixels.subarray(y * stride, (y + 1) * stride);
    const prev = y ? pixels.subarray((y - 1) * stride, y * stride) : Buffer.alloc(stride);
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? out[x - channels] : 0;
      const b = prev[x];
      const c = x >= channels ? prev[x - channels] : 0;
      let v = line[x];
      if (f === 1) v += a;
      else if (f === 2) v += b;
      else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      out[x] = v & 255;
    }
  }
  return { width, height, colorType, channels, transparency, pixels };
}

/** The box around every pixel that differs from the top-left one (the background): [x0, y0, x1, y1]. */
export function contentBox({ width, height, channels, pixels }) {
  const bg = pixels.subarray(0, channels);
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * channels;
      let diff = false;
      for (let k = 0; k < channels; k++) if (Math.abs(pixels[i + k] - bg[k]) > TOLERANCE) diff = true;
      if (!diff) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  return [x0, y0, x1, y1];
}

const images = existsSync(EVENTS)
  ? readdirSync(EVENTS, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .flatMap((d) => readdirSync(join(EVENTS, d.name)).filter((f) => f.endsWith('.png')).map((f) => join(d.name, f)))
  : [];

test('there are event images to check', () => {
  assert.ok(images.length > 0, 'store/events/<version>/*.png');
});

for (const rel of images) {
  test(`store/events/${rel}: size, 24-bit, 1 MB, content inside Play's safe zone`, () => {
    const file = join(EVENTS, rel);
    const m = rel.match(/-(\d+)x(\d+)\.png$/);
    assert.ok(m, 'the name ends in -<width>x<height>.png');
    const img = decodePng(readFileSync(file));
    assert.deepEqual([img.width, img.height], [Number(m[1]), Number(m[2])], 'the size its name says');
    assert.equal(img.colorType, 2, 'a 24-bit RGB PNG (no alpha, no palette)');
    assert.ok(!img.transparency, 'no tRNS transparency');
    assert.ok(statSync(file).size <= MAX_BYTES, `at most 1 MB (${statSync(file).size} bytes)`);
    const [x0, y0, x1, y1] = contentBox(img);
    assert.ok(x1 >= x0 && y1 >= y0, 'something on the background');
    const zone = [img.width * SAFE.side, img.height * SAFE.top, img.width * (1 - SAFE.side), img.height * (1 - SAFE.bottom)];
    const where = `content ${x0},${y0}-${x1},${y1}; safe zone ${zone.map(Math.round).join(',')}`;
    // pixel x covers [x, x + 1): the last content pixel must end on or before the zone's edge (512 px: 460.8)
    assert.ok(x0 >= zone[0] && y0 >= zone[1] && x1 + 1 <= zone[2] && y1 + 1 <= zone[3], `inside the safe zone: ${where}`);
  });
}

// The event texts kept in an event's README as "<lang> tagline:" / "<lang> description:" followed by a ```text
// block (store/events/kerst-2026/README.md): Play's limits (tagline 80, description 500, at least 100
// recommended), one line each (no line break in a tagline; no bullets), no ellipsis, never GoFundMe.
const LIMITS = { tagline: 80, description: 500 };
const readmes = existsSync(EVENTS)
  ? readdirSync(EVENTS, { withFileTypes: true })
      .filter((d) => d.isDirectory() && existsSync(join(EVENTS, d.name, 'README.md')))
      .map((d) => join(d.name, 'README.md'))
  : [];
for (const rel of readmes) {
  const md = readFileSync(join(EVENTS, rel), 'utf8');
  const blocks = [...md.matchAll(/^(\S+) (tagline|description):\n\n```text\n([\s\S]*?)\n```/gm)];
  // a README that names a tagline or description must have them in the shape above, so none is skipped
  const named = (md.match(/^\S+ (?:tagline|description):$/gm) || []).length;
  test(`store/events/${rel}: every tagline and description is read`, () => {
    assert.equal(blocks.length, named, 'each "<lang> tagline:" / "<lang> description:" line is followed by a blank line and a ```text block');
  });
  for (const [, lang, kind, text] of blocks) {
    test(`store/events/${rel}: ${lang} ${kind} within Play's limits`, () => {
      assert.ok(text.trim().length > 0, 'not empty');
      assert.ok([...text].length <= LIMITS[kind], `${[...text].length} > ${LIMITS[kind]} characters`);
      if (kind === 'description') assert.ok([...text].length >= 100, 'at least 100 characters (Play recommends it)');
      assert.ok(!text.includes('\n'), 'one line');
      assert.ok(!/…|\.\.\./.test(text), 'no ellipsis');
      assert.ok(!/[!?]{2}/.test(text), 'no more than one ! or ? in a row');
      assert.ok(!/gofund/i.test(text), 'never GoFundMe');
    });
  }
}
