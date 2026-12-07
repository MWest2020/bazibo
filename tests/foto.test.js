// Kleurplaten › Van een foto (web/games/kleuren/foto*.js): the photo never kept, nothing of a face
// in the drawing, every part closed (a bucket never leaks), the puzzle, and the release flag.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { photoToPage, pageFromRegions, DETAIL, MAX_DETAIL, MAX_SIDE, STROKE } from '../web/games/kleuren/foto-lijnen.js';
import { puzzleGrid, puzzlePaths, PUZZLE_SIZES } from '../web/games/kleuren/foto-puzzel.js';
import { maskOf, rasterize, flatten } from '../web/games/kleuren/raster.js';
import { PALETTE } from '../web/games/kleuren/art.js';
import { RELEASE, released, resolveFlags } from '../web/js/release.js';
import { backAction } from '../web/js/back.js';

const KLEUREN = new URL('../web/games/kleuren/', import.meta.url);

// The browser globals foto.js touches only when used (Path2D for a PNG); the module itself loads in node.
const { captureFrame, drawingSvg, FOTO_FLAG, START_LEVEL } = await import('../web/games/kleuren/foto.js');

// ---------- test pictures, drawn in code (never a photo) ----------

function picture(w, h, paint) {
  const px = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [r, g, b] = paint(x, y);
      const i = (y * w + x) * 4;
      px[i] = r;
      px[i + 1] = g;
      px[i + 2] = b;
      px[i + 3] = 255;
    }
  }
  return px;
}

const inEllipse = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;

/**
 * A portrait: a wall, a shirt, hair with strands, a face with two dark eyes, eyebrows, a nose shadow
 * and a red mouth. `zoom` makes the face bigger (1: a head-and-shoulders picture, 1.6: a selfie).
 */
function portrait(w = 600, h = 800, zoom = 1, { side = false, glasses = false, smile = false } = {}) {
  const cx = w / 2;
  const cy = h * 0.42;
  const f = { rx: 150 * zoom, ry: 200 * zoom };
  const feat = {
    eyes: [[cx - 55 * zoom, cy - 30 * zoom], [cx + 55 * zoom, cy - 30 * zoom]],
    brows: [[cx - 55 * zoom, cy - 62 * zoom], [cx + 55 * zoom, cy - 62 * zoom]],
    nose: [cx, cy + 25 * zoom],
    mouth: [cx, cy + 100 * zoom],
    cheeks: [[cx - 90 * zoom, cy + 40 * zoom], [cx + 90 * zoom, cy + 40 * zoom]],
    forehead: [cx, cy - 120 * zoom],
  };
  const px = picture(w, h, (x, y) => {
    let c = [205, 212, 222]; // wall
    if (y > cy + f.ry * 1.15) c = [40, 110, 100]; // shirt
    if (inEllipse(x, y, cx, cy - 20 * zoom, f.rx * 1.3, f.ry * 1.25) && y < cy + f.ry * 0.9) c = (x + 2 * y) % 11 < 3 ? [110, 45, 20] : [172, 82, 40]; // hair with strands
    if (inEllipse(x, y, cx, cy, f.rx, f.ry)) c = side && x < cx ? [175, 135, 112] : [240, 200, 172]; // face (side light: a shaded half)
    for (const [ex, ey] of feat.eyes) {
      if (inEllipse(x, y, ex, ey, 24 * zoom, 11 * zoom)) c = [250, 250, 250];
      if (inEllipse(x, y, ex, ey, 10 * zoom, 10 * zoom)) c = [50, 35, 25];
    }
    for (const [bx, by] of feat.brows) if (inEllipse(x, y, bx, by, 30 * zoom, 5 * zoom)) c = [90, 40, 20];
    if (glasses) {
      // dark lenses, a bridge, and arms out to the hair at the temples
      for (const [ex, ey] of feat.eyes) if (inEllipse(x, y, ex, ey, 34 * zoom, 22 * zoom)) c = [30, 30, 36];
      if (Math.abs(y - (cy - 34 * zoom)) < 5 * zoom && Math.abs(x - cx) < f.rx * 1.1) c = [30, 30, 36];
    }
    if (inEllipse(x, y, feat.nose[0], feat.nose[1], 12 * zoom, 22 * zoom)) c = [205, 160, 132];
    const [mw, mh] = smile ? [72, 30] : [50, 15]; // a big laugh: over 3 % of a selfie
    if (inEllipse(x, y, feat.mouth[0], feat.mouth[1], mw * zoom, mh * zoom)) c = [200, 60, 72];
    if (inEllipse(x, y, feat.mouth[0], feat.mouth[1] - 3 * zoom, 38 * zoom, 6 * zoom)) c = [250, 248, 240]; // teeth
    return c;
  });
  return { px, w, h, feat };
}

/** A made-up scene: a few big shapes in random colours with noise, seeded. */
function scene(seed, w = 640, h = 480) {
  let a = seed >>> 0;
  const rand = () => {
    a = (a * 1664525 + 1013904223) >>> 0;
    return a / 4294967296;
  };
  const shapes = Array.from({ length: 4 + Math.floor(rand() * 6) }, () => ({
    x: rand() * w,
    y: rand() * h,
    rx: 30 + rand() * 200,
    ry: 30 + rand() * 160,
    c: [rand() * 255, rand() * 255, rand() * 255].map(Math.round),
  }));
  const px = picture(w, h, (x, y) => {
    let c = [230, 225, 210];
    for (const s of shapes) if (inEllipse(x, y, s.x, s.y, s.rx, s.ry)) c = s.c;
    const n = ((x * 73856093) ^ (y * 19349663) ^ seed) & 31;
    return c.map((v) => Math.max(0, Math.min(255, v + n - 16)));
  });
  return { px, w, h };
}

/** Which region of the page is at page point (x, y): from the regions as drawn (even-odd fill). */
function regionGrid(page, res = 2) {
  const size = Math.max(page.width, page.height) + 4;
  return { ...rasterize(page.regions, { x0: -2, y0: -2, size, res }), x0: -2, y0: -2, res };
}
const regionAt = (g, x, y) => g.top[Math.floor((y - g.y0) / g.res) * g.n + Math.floor((x - g.x0) / g.res)];

// ---------- the detail levels ----------

test('the detail levels are a fixed table, and the highest is still abstract', () => {
  assert.equal(MAX_DETAIL, 2);
  assert.ok(Object.isFrozen(DETAIL) && DETAIL.every(Object.isFrozen));
  for (let i = 1; i < DETAIL.length; i++) {
    assert.ok(DETAIL[i].grid >= DETAIL[i - 1].grid && DETAIL[i].k >= DETAIL[i - 1].k && DETAIL[i].minArea <= DETAIL[i - 1].minArea, `level ${i} has more detail than ${i - 1}`);
  }
  const top = DETAIL[MAX_DETAIL];
  // the bounds that keep a face out (README): a tiny grid, a few colours, no part under 2 % of the picture
  assert.ok(top.grid <= 80, `grid ${top.grid}`);
  assert.ok(top.k >= 3 && top.k <= 6, `k ${top.k}`);
  assert.ok(top.minArea >= 0.02, `minArea ${top.minArea}`);
  assert.ok(top.maxRegions <= 16, `maxRegions ${top.maxRegions}`);
  assert.ok(top.hole >= 0.05 && top.holeRel >= 0.2);
  assert.equal(MAX_SIDE, 800);
  assert.ok(START_LEVEL >= 0 && START_LEVEL <= MAX_DETAIL);
});

test('asking for more than the highest level gives the highest level', () => {
  const { px, w, h } = portrait();
  const top = photoToPage(px, w, h, MAX_DETAIL);
  for (const level of [3, 9, 1e6]) assert.deepEqual(photoToPage(px, w, h, level).regions, top.regions, `level ${level}`);
  assert.deepEqual(photoToPage(px, w, h, -4).regions, photoToPage(px, w, h, 0).regions);
});

test('the same picture always gives the same page', () => {
  const { px, w, h } = portrait();
  assert.deepEqual(photoToPage(px, w, h, 1), photoToPage(px, w, h, 1));
});

// ---------- nothing of a face ----------

for (const zoom of [1, 1.6]) {
  test(`a portrait (face ${zoom === 1 ? 'as in a head-and-shoulders photo' : 'filling the picture, a selfie'}): eyes, brows, nose and mouth are one empty part with the cheeks, at every level`, () => {
    const { px, w, h, feat } = portrait(600, 800, zoom);
    for (let level = 0; level <= MAX_DETAIL; level++) {
      const page = photoToPage(px, w, h, level);
      const s = page.width / w;
      const g = regionGrid(page);
      const at = ([x, y]) => regionAt(g, x * s, y * s);
      const face = at(feat.cheeks[0]);
      assert.ok(face >= 0, `level ${level}: no region on the cheek`);
      for (const [name, p] of [['left eye', feat.eyes[0]], ['right eye', feat.eyes[1]], ['left brow', feat.brows[0]], ['right brow', feat.brows[1]], ['nose', feat.nose], ['mouth', feat.mouth], ['other cheek', feat.cheeks[1]]]) {
        assert.equal(at(p), face, `level ${level}: the ${name} is a part of its own`);
      }
      // and no line runs through the face: the face's part has no hole
      const facePath = page.regions[face].d;
      assert.equal((facePath.match(/M/g) || []).length, 1, `level ${level}: the face's part has ${(facePath.match(/M/g) || []).length} outlines`);
      assert.ok(page.regions.length <= DETAIL[level].maxRegions);
    }
  });
}

for (const [name, opts] of [['side light (a lit and a shaded half) and a big laugh', { side: true, smile: true }], ['dark glasses joined to the hair', { glasses: true }], ['side light, glasses and a big laugh', { side: true, glasses: true, smile: true }]]) {
  for (const zoom of [1, 1.6]) {
    test(`a portrait with ${name}, face ${zoom === 1 ? 'head and shoulders' : 'as a selfie'}: no eye, glasses or mouth part at any level`, () => {
      const { px, w, h, feat } = portrait(600, 800, zoom, opts);
      for (let level = 0; level <= MAX_DETAIL; level++) {
        const page = photoToPage(px, w, h, level);
        const s = page.width / w;
        const g = regionGrid(page);
        const at = ([x, y]) => regionAt(g, x * s, y * s);
        // the face's parts: what lies at points of skin away from every feature
        const feats = [...feat.eyes, ...feat.brows, feat.nose, feat.mouth];
        const face = new Set();
        const cx = w / 2;
        const cy = h * 0.42;
        for (let dy = -0.85; dy <= 0.85; dy += 0.1) {
          for (let dx = -0.85; dx <= 0.85; dx += 0.1) {
            if (dx * dx + dy * dy > 0.7) continue;
            const p = [cx + dx * 150 * zoom, cy + dy * 200 * zoom];
            if (feats.some(([fx, fy]) => Math.hypot(p[0] - fx, p[1] - fy) < 75 * zoom)) continue;
            face.add(at(p));
          }
        }
        for (const [what, p] of [['left eye', feat.eyes[0]], ['right eye', feat.eyes[1]], ['nose', feat.nose], ['mouth', feat.mouth]]) {
          assert.ok(face.has(at(p)), `level ${level}: the ${what} is a part of its own (${at(p)}; face parts ${[...face]})`);
        }
      }
    });
  }
}

test('hair strands leave no lines: the hair is one part', () => {
  const { px, w, h } = portrait();
  for (let level = 0; level <= MAX_DETAIL; level++) {
    const page = photoToPage(px, w, h, level);
    const s = page.width / w;
    const g = regionGrid(page);
    // points spread over the hair beside the face (strands every 11 px in the picture)
    const pts = [[135, 260], [133, 330], [136, 400], [465, 260], [467, 330], [464, 400]];
    const left = new Set(pts.slice(0, 3).map(([x, y]) => regionAt(g, x * s, y * s)));
    const right = new Set(pts.slice(3, 6).map(([x, y]) => regionAt(g, x * s, y * s)));
    assert.equal(left.size, 1, `level ${level}: the hair on the left is split`);
    assert.equal(right.size, 1, `level ${level}: the hair on the right is split`);
  }
});

test('every part is at least the level’s minimum share of the picture', () => {
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const { px, w, h } = scene(seed);
    for (let level = 0; level <= MAX_DETAIL; level++) {
      const page = photoToPage(px, w, h, level);
      const min = Math.min(...page.areas);
      assert.ok(page.regions.length === 1 || min >= DETAIL[level].minArea - 1e-9, `scene ${seed}, level ${level}: a part of ${min.toFixed(4)}`);
      assert.ok(page.regions.length <= DETAIL[level].maxRegions);
    }
  }
});

test('the page holds no colour of the photo: white parts, ink lines, and the palette only', () => {
  const { px, w, h } = portrait();
  const page = photoToPage(px, w, h, MAX_DETAIL);
  const json = JSON.stringify({ regions: page.regions, viewBox: page.viewBox });
  assert.doesNotMatch(json, /#[0-9a-f]{3,8}\b|rgb|hsl/i, 'a colour in the page itself');
  const svg = drawingSvg(page, { r0: 3, r1: 11 }, { pieces: 12 });
  const allowed = new Set(['#ffffff', '#111111', '#3b3b4a', ...PALETTE.map((c) => c.toLowerCase())]);
  for (const c of svg.match(/#[0-9a-f]{3,8}\b/gi)) assert.ok(allowed.has(c.toLowerCase()), `the file has ${c}`);
  assert.doesNotMatch(svg, /<image|data:|href=/, 'no picture inside the drawing');
});

// ---------- closed parts: a tap or a bucket never leaks ----------

/** The lines of a page as pixels (res page units a pixel), each STROKE units thick. */
function inkGrid(page, res) {
  const W = Math.ceil(page.width / res) + 1;
  const H = Math.ceil(page.height / res) + 1;
  const ink = new Uint8Array(W * H);
  const r = STROKE / 2 / res;
  const dot = (cx, cy) => {
    for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(H - 1, Math.ceil(cy + r)); y++) {
      for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(W - 1, Math.ceil(cx + r)); x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) ink[y * W + x] = 1;
    }
  };
  for (const ch of page.chains) {
    for (let i = 0; i + 1 < ch.pts.length; i++) {
      const [ax, ay] = ch.pts[i];
      const [bx, by] = ch.pts[i + 1];
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / res / 0.5));
      for (let k = 0; k <= n; k++) dot((ax + ((bx - ax) * k) / n) / res, (ay + ((by - ay) * k) / n) / res);
    }
  }
  return { ink, W, H };
}

/** Flood every part from its own middle over the printed lines: it must stay in its part. */
function assertNoLeaks(page, label) {
  const res = 2;
  const { ink, W, H } = inkGrid(page, res);
  const masks = page.regions.map((r) => maskOf(r.d, { x0: 0, y0: 0, size: Math.max(W, H) * res, res }));
  const n = Math.round((Math.max(W, H) * res) / res);
  const owner = (x, y) => masks.findIndex((m) => m[y * n + x]);
  page.regions.forEach((r, idx) => {
    // the seed: the cell of this part furthest from any line
    let seed = -1;
    let best = -1;
    const dist = new Int32Array(W * H).fill(-1);
    const q = [];
    for (let i = 0; i < W * H; i++) if (ink[i]) {
      dist[i] = 0;
      q.push(i);
    }
    for (let qi = 0; qi < q.length; qi++) {
      const i = q[qi];
      const x = i % W;
      const y = (i - x) / W;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) if (j >= 0 && dist[j] < 0) {
        dist[j] = dist[i] + 1;
        q.push(j);
      }
    }
    for (let i = 0; i < W * H; i++) {
      const x = i % W;
      const y = (i - x) / W;
      if (masks[idx][y * n + x] && dist[i] > best) {
        best = dist[i];
        seed = i;
      }
    }
    assert.ok(seed >= 0, `${label}: part ${r.id} has no room inside its lines`);
    // the bucket: 4-connected over everything that is not a line, like Tekenen's
    const seen = new Uint8Array(W * H);
    const stack = [seed];
    seen[seed] = 1;
    let filled = 0;
    let wrong = 0;
    let edge = false;
    while (stack.length) {
      const i = stack.pop();
      filled++;
      const x = i % W;
      const y = (i - x) / W;
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1) edge = true;
      const o = owner(x, y);
      if (o !== idx) wrong++;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) if (j >= 0 && !seen[j] && !ink[j]) {
        seen[j] = 1;
        stack.push(j);
      }
    }
    assert.ok(!edge, `${label}: the bucket in part ${r.id} ran off the page`);
    assert.ok(wrong <= Math.max(3, filled * 0.002), `${label}: the bucket in part ${r.id} leaked into ${wrong} of ${filled} cells of other parts`);
  });
}

test('flood fill: on the printed lines, a bucket in any part stays in that part (portraits and 12 scenes, every level)', () => {
  const pics = [portrait(), portrait(600, 800, 1.6), ...Array.from({ length: 12 }, (_, i) => scene(100 + i, i % 2 ? 480 : 640, i % 2 ? 640 : 480))];
  pics.forEach((p, i) => {
    for (let level = 0; level <= MAX_DETAIL; level++) assertNoLeaks(photoToPage(p.px, p.w, p.h, level), `picture ${i}, level ${level}`);
  });
});

test('every part is one closed outline (or an outline with holes), and the parts tile the page', () => {
  for (const seed of [21, 22, 23]) {
    const { px, w, h } = scene(seed);
    const page = photoToPage(px, w, h, MAX_DETAIL);
    const ids = page.regions.map((r) => r.id);
    assert.equal(new Set(ids).size, ids.length, 'unique ids');
    for (const r of page.regions) {
      assert.match(r.d, /^(M[^MZ]+Z)+$/, `${r.id} is not made of closed outlines`);
      for (const poly of flatten(r.d)) assert.ok(poly.length >= 3);
    }
    // the parts cover the drawing: hardly a cell left over or covered twice
    const g = regionGrid(page, 4);
    const res = 4;
    let empty = 0;
    let cells = 0;
    for (let y = res; y < page.height - res; y += res) {
      for (let x = res; x < page.width - res; x += res) {
        cells++;
        if (regionAt(g, x, y) < 0) empty++;
      }
    }
    assert.ok(empty / cells < 0.01, `scene ${seed}: ${empty} of ${cells} cells in no part`);
  }
});

test('pageFromRegions: a ring inside a ring is a part with a hole and a part in it', () => {
  const gw = 12;
  const gh = 10;
  const region = new Int32Array(gw * gh);
  for (let y = 3; y < 7; y++) for (let x = 4; x < 8; x++) region[y * gw + x] = 1;
  const page = pageFromRegions(region, gw, gh, 2);
  assert.equal(page.regions.length, 2);
  assert.equal((page.regions[0].d.match(/M/g) || []).length, 2, 'the outer part: its outline and the hole');
  assert.equal((page.regions[1].d.match(/M/g) || []).length, 1);
  const g = regionGrid(page);
  assert.equal(regionAt(g, page.width / 2, page.height / 2), 1, 'the middle is the inner part, not covered by the outer');
  assert.equal(regionAt(g, 20, 20), 0);
});

// ---------- the photo is never kept ----------

function fakeCamera(vw = 1280, vh = 960) {
  const log = [];
  let data = null;
  const canvas = {
    _w: 0,
    _h: 0,
    set width(v) {
      log.push(`width=${v}`);
      this._w = v;
    },
    get width() {
      return this._w;
    },
    set height(v) {
      log.push(`height=${v}`);
      this._h = v;
    },
    get height() {
      return this._h;
    },
    getContext: () => ({
      drawImage: (v, x, y, w, h) => log.push(`draw ${w}x${h}`),
      getImageData: (x, y, w, h) => {
        log.push('read');
        data = new Uint8ClampedArray(w * h * 4);
        for (let i = 0; i < data.length; i++) data[i] = (i * 37) & 255; // a "photo"
        return { data, width: w, height: h };
      },
      clearRect: () => log.push('clear'),
    }),
  };
  const doc = {
    createElement: (tag) => {
      assert.equal(tag, 'canvas');
      return canvas;
    },
  };
  return { video: { videoWidth: vw, videoHeight: vh }, doc, canvas, log, data: () => data };
}

test('captureFrame: the camera goes off at once, the canvas is emptied, and the pixels are overwritten', () => {
  const cam = fakeCamera();
  let stops = 0;
  const seen = [];
  const pages = captureFrame(cam.video, {
    doc: cam.doc,
    stop: () => {
      stops++;
      cam.log.push('stop');
    },
    make: (px, w, h, level) => {
      seen.push([w, h, level, px[5]]);
      return { kind: 'photo', level, regions: [{ id: 'r0', d: 'M0 0L1 0L1 1Z' }], viewBox: '0 0 1 1', width: 1, height: 1, stroke: 10, chains: ['test data'], areas: [1] };
    },
  });
  assert.equal(pages.length, MAX_DETAIL + 1);
  assert.deepEqual(seen.map((s) => s.slice(0, 3)), [[800, 600, 0], [800, 600, 1], [800, 600, 2]], 'drawn at most 800 px on the long side');
  assert.ok(seen.every((s) => s[3] === ((5 * 37) & 255)), 'every level was made from the frame');
  const order = cam.log.join(' ');
  assert.ok(order.indexOf('stop') < order.indexOf('read'), `the camera is off before the pixels are read: ${order}`);
  assert.ok(order.indexOf('clear') > order.indexOf('read'));
  assert.equal(cam.canvas.width, 0);
  assert.equal(cam.canvas.height, 0);
  assert.ok(cam.data().every((v) => v === 0), 'the pixels are overwritten');
  assert.ok(stops >= 2);
  for (const p of pages) assert.deepEqual(Object.keys(p).sort(), ['deco', 'height', 'kind', 'level', 'regions', 'stroke', 'viewBox', 'width'], 'only the drawing is kept');
});

test('captureFrame: also when making the drawing fails, the pixels and the canvas are wiped', () => {
  const cam = fakeCamera(640, 480);
  assert.throws(() =>
    captureFrame(cam.video, {
      doc: cam.doc,
      make: () => {
        throw new Error('boom');
      },
    }),
  );
  assert.equal(cam.canvas.width, 0);
  assert.ok(cam.data().every((v) => v === 0));
  let stopped = 0;
  assert.equal(captureFrame({ videoWidth: 0, videoHeight: 0 }, { doc: cam.doc, stop: () => stopped++ }), null, 'no frame yet: nothing');
  assert.equal(stopped, 1);
});

test('privacy: nothing in Van een foto stores, sends, logs or reads a file; downloads are revoked', () => {
  const files = ['foto.js', 'foto-lijnen.js', 'foto-puzzel.js'];
  const banned = [
    [/storage\.js/, 'storage.js'],
    [/transfer(-ui)?\.js/, 'the transfer code'],
    [/\blocalStorage\b|\bsessionStorage\b|\bindexedDB\b|\bcaches\b|document\.cookie/, 'browser storage'],
    [/Preferences/, 'Capacitor Preferences'],
    [/\bfetch\b|['"`]fetch['"`]|XMLHttpRequest|WebSocket|sendBeacon|EventSource|RTCPeerConnection/, 'the network'],
    [/\bconsole\./, 'a log'],
    [/\bstore\./, 'the save'],
    [/\bimport\s*\(/, 'code loaded at run time'],
    [/FileReader|type=["']file|capture=|showOpenFilePicker|createImageBitmap|\bexif\b|MediaRecorder|navigator\.share|toDataURL/i, 'a file of the photo'],
    [/new\s+(Shared)?Worker\b/, 'a worker'],
    [/new\s+Image\b|Image\(\)|\.src\s*=/, 'an image request'],
  ];
  for (const f of files) {
    const src = readFileSync(new URL(f, KLEUREN), 'utf8').replace(/^\s*\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const [re, what] of banned) assert.doesNotMatch(src, re, `${f} touches ${what}`);
    for (const m of src.matchAll(/from\s+'([^']+)'/g)) {
      assert.ok(['./foto-lijnen.js', './foto-puzzel.js', './art.js', './colour-in.js', '../../js/menu.js', '../../js/store-links.js', '../../js/audio.js'].includes(m[1]), `${f} imports ${m[1]}`);
    }
    const made = (src.match(/createObjectURL\(/g) || []).length;
    assert.equal(made, (src.match(/revokeObjectURL\(/g) || []).length, `${f}: every object URL is revoked`);
  }
  const foto = readFileSync(new URL('foto.js', KLEUREN), 'utf8');
  assert.match(foto, /getUserMedia\(\{ video: [^;]*audio: false \}\)/, 'the camera only, as a live stream');
  assert.match(foto, /track\.stop\(\)/);
  assert.match(foto, /srcObject = null/);
  // the photo's canvas is never put in the page
  assert.doesNotMatch(foto, /appendChild\(canvas\)|append\(canvas\)/);
  // kleuren.js saves pages through saveArt; never a photo page
  const kleuren = readFileSync(new URL('kleuren.js', KLEUREN), 'utf8');
  assert.doesNotMatch(kleuren.replace(/^\s*\/\/.*$/gm, ''), /saveArt\([^)]*foto/);
});

// ---------- the puzzle ----------

test('the puzzle: 6, 12 or 24 pieces, the long side of the grid along the long side of the drawing', () => {
  assert.deepEqual(PUZZLE_SIZES, [6, 12, 24]);
  for (const n of PUZZLE_SIZES) {
    for (const [w, h] of [[1000, 750], [750, 1000], [1000, 1000]]) {
      const { cols, rows } = puzzleGrid(n, w, h);
      assert.equal(cols * rows, n);
      if (w > h) assert.ok(cols >= rows);
      if (h > w) assert.ok(rows >= cols);
      const p = puzzlePaths(n, w, h);
      assert.equal(p.edges, (cols - 1) * rows + (rows - 1) * cols);
      // every piece about square, every knob inside the drawing
      assert.ok(Math.abs(w / cols / (h / rows) - 1) < 0.5, `${n} on ${w}x${h}: pieces of ${w / cols} x ${h / rows}`);
      const nums = p.d.match(/-?\d+(\.\d+)?/g).map(Number);
      for (let i = 0; i < nums.length; i += 2) {
        assert.ok(nums[i] >= -1 && nums[i] <= w + 1 && nums[i + 1] >= -1 && nums[i + 1] <= h + 1, `${n}: a point ${nums[i]},${nums[i + 1]} off the drawing`);
      }
      assert.deepEqual(puzzlePaths(n, w, h), p, 'the same pieces every time');
    }
  }
  assert.throws(() => puzzleGrid(7, 10, 10));
});

// ---------- the flag ----------

test('Van een foto is on the acceptance site only (\'test\'), off for players until Mark says "live"; the Android back button knows its screen', () => {
  assert.equal(FOTO_FLAG, 'kleuren-foto');
  assert.equal(RELEASE['kleuren-foto'], 'test');
  assert.equal(released('kleuren-foto'), false, 'off for players');
  assert.equal(released('kleuren-foto', resolveFlags(RELEASE, true)), true, 'on in a test build');
  assert.equal(released('kleuren-foto', resolveFlags(RELEASE, false)), false);
  assert.equal(released('kleuren-foto', { ...RELEASE, 'kleuren-foto': true }), true, 'the smoke test can turn it on');
  assert.equal(backAction({ screen: 'kleuren-foto' }), 'kleuren-foto-back');
  assert.equal(backAction({ screen: 'kleuren-foto', overlay: 'card' }), 'close');
});
