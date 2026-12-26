// Rusttafel's three scenes drawn with Canvas 2D: Vijver (a pond from above: rings, rocking lily pads, round fish that
// drift towards a finger and turn away again), Lichtjes (an evening sky: warm lights gather round a held finger and
// drift apart when it lifts) and Kleurenwind (a swipe leaves a broad ribbon that fades; where ribbons cross their
// colours mix as paint does). Every touch answers at once, anywhere; many fingers at once; nothing to win or to
// finish. The models (`*Step`) are pure and tested (tests/rusttafel.test.js); the drawing takes a 2D context.
//
// Soft: slow fades (a second or more), nothing faster than 3 changes a second, a cap on rings, lights and voices.
// Reduced motion: nothing travels; a ring appears and fades where it is, the fish and the lights stay where they are
// and only glow, a ribbon still follows the finger (that is the child's own motion) and fades in place.
import { WIND_COLOURS } from './art.js';
import * as A from './scene-art.js';

export const MAX_RINGS = 10;
export const RING_LIFE = 2.6; // s
export const RING_SPEED = 90; // px a second (CSS px)
export const FISH = 7;
export const LIGHTS = 40; // few enough that a gathered bunch stays separate little lamps
export const MAX_RIBBONS = 10;
export const RIBBON_POINTS = 90;
export const RIBBON_FADE = 3.2; // s after the finger lifts
export const NOTE_GAP = 0.34; // s between two notes of one finger: never more than 3 a second

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** A small seeded random (the scenes start the same every time; tests). */
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

// ---------- Vijver ----------

/** A new pond of w x h (CSS px): lily pads, fish, no rings. */
export function createPond(w, h, seed = 7) {
  const rand = rng(seed);
  const m = Math.min(w, h);
  const pads = [];
  const big = clamp(Math.sqrt(w * h) / 460, 0.85, 1.3); // the pads: 64-104 px across on a phone, 1.3 times that on a tablet
  [[0.16, 0.5, true], [0.25, 0.62, false], [0.54, 0.17, false], [0.62, 0.84, true], [0.3, 0.9, false], [0.92, 0.52, false]].forEach(([fx, fy, flower], i) => {
    pads.push({ x: fx * w, y: fy * h, r: (A.PAD_SIZES[i] / 2) * big, rot: rand() * TAU, flower, rock: 0, rv: 0 });
  });
  const fish = [];
  const colours = A.FISH_COLOURS;
  for (let k = 0; k < FISH; k++) {
    const x = (0.2 + rand() * 0.6) * w;
    const y = (0.2 + rand() * 0.6) * h;
    fish.push({ x, y, home: { x, y }, a: rand() * TAU, v: 0, c: colours[k][0], c2: colours[k][1], s: Math.max(0.42, (0.5 + rand() * 0.16) * (m / 560)), shy: 0, wob: rand() * TAU, mark: k, wig: 0 });
  }
  return { w, h, rings: [], pads, fish, splash: [], t: 0 };
}

/** How far round a touch the fish notice it (CSS px): most of a phone's pond. */
export const NOTICE_R = 260;
export const LURE_TIME = 2.2; // s a gentle tap keeps a fish coming
export const FLEE_TIME = 1.1; // s a fast touch keeps it darting away

/**
 * A touch on the pond: a set of rings at (x, y), and the fish round it answer at once. A gentle touch (`fast` false)
 * calls them: each turns and swims to it quickly, then nibbles round it. A fast one (a quick swipe or a second tap
 * right after the first) scatters them: each darts away and slows down again. Returns the note (0-9) its place gives.
 */
export function pondTouch(p, x, y, fast = false) {
  p.rings.push({ x, y, age: 0, id: (p.ringId = (p.ringId || 0) + 1) });
  while (p.rings.length > MAX_RINGS) p.rings.shift();
  const R = Math.max(NOTICE_R, Math.min(p.w, p.h) * 0.6);
  for (const f of p.fish) {
    const d = Math.hypot(f.x - x, f.y - y);
    if (d > R) continue;
    const nose = [f.x + Math.cos(f.a) * fishLength(f) * 0.42, f.y + Math.sin(f.a) * fishLength(f) * 0.42];
    if (fast) {
      f.flee = FLEE_TIME * (1 - (d / R) * 0.4);
      f.lure = 0;
      f.goal = { x, y };
      f.v = Math.max(f.v, 150);
      f.wake = 0;
    } else if (!(f.flee > 0)) {
      f.lure = LURE_TIME;
      f.shy = 0;
      f.goal = { x, y };
      f.nibbled = false;
      for (let b = 0; b < 3; b++) splash(p, 'bubble', nose[0] + (b - 1) * 4, nose[1], 0, b * 0.15);
    }
    f.startle = 0.35; // a little wiggle: it has seen it
  }
  if (!fast) {
    // each called fish gets its own place on a ring round the touch (in the order they lie round it), so they come
    // as a flower, noses in, and never as one knot
    const called = p.fish.filter((f) => f.lure > 0 && f.goal && f.goal.x === x && f.goal.y === y);
    const bearing = (f) => Math.atan2(f.y - y, f.x - x);
    called.sort((a, b) => bearing(a) - bearing(b));
    const n = called.length;
    // turned so the places lie as near the fish as evenly spaced places can
    let off = 0;
    called.forEach((f, i) => (off += ((((bearing(f) - (i * TAU) / n + Math.PI) % TAU) + TAU) % TAU) - Math.PI));
    called.forEach((f, i) => (f.slot = (i * TAU) / n + off / n));
  }
  return Math.round(clamp(1 - y / p.h, 0, 1) * 6 + clamp(x / p.w, 0, 1) * 3);
}

/** One step of the pond (dt s; fingers: [{x, y}]; reduced: nothing travels). */
export function pondStep(p, dt, fingers, reduced = false) {
  p.t += dt;
  for (const r of p.rings) r.age += dt;
  p.rings = p.rings.filter((r) => r.age < RING_LIFE);
  // a lily pad rocks a little as a ring's front passes under it
  for (const pad of p.pads) {
    if (!reduced) {
      for (const r of p.rings) {
        const front = r.age * RING_SPEED;
        const d = Math.hypot(pad.x - r.x, pad.y - r.y);
        if (Math.abs(d - front) < 10) pad.rv += 0.6 * dt * (1 - r.age / RING_LIFE);
      }
      pad.rv -= pad.rock * 3 * dt;
      pad.rv *= 1 - 1.6 * dt;
      pad.rock += pad.rv * dt * 6;
      pad.rock = clamp(pad.rock, -0.25, 0.25);
    } else {
      pad.rock = 0;
      pad.rv = 0;
    }
  }
  pondSplashes(p, dt);
  if (reduced) {
    // nothing travels: a fish only turns where it is, to face a touch
    for (const f of p.fish) {
      f.v = 0;
      f.lure = Math.max(0, (f.lure || 0) - dt);
      f.flee = Math.max(0, (f.flee || 0) - dt);
      f.startle = Math.max(0, (f.startle || 0) - dt);
      if ((f.lure > 0 || f.flee > 0) && f.goal) {
        const want = Math.atan2(f.goal.y - f.y, f.goal.x - f.x) + (f.flee > 0 ? Math.PI : 0);
        const da = ((((want - f.a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
        f.a += clamp(da, -2 * dt, 2 * dt);
      }
    }
    return;
  }
  const margin = 40;
  for (const f of p.fish) {
    f.lure = Math.max(0, (f.lure || 0) - dt);
    f.flee = Math.max(0, (f.flee || 0) - dt);
    f.startle = Math.max(0, (f.startle || 0) - dt);
    f.wig = Math.max(0, (f.wig || 0) - dt);
    f.shy = Math.max(0, f.shy - dt);
    f.wob += dt * (0.5 + Math.min(f.v, 90) / 40); // the tail: never faster than about 3 wags a second
    // a ring's front passing under a fish: a flick of its tail and a little push away from the ring's middle
    for (const r of p.rings) {
      if (f.ring === r.id) continue;
      const d = Math.hypot(f.x - r.x, f.y - r.y);
      if (Math.abs(d - r.age * RING_SPEED) < 14 && r.age > 0.15) {
        f.ring = r.id;
        f.wig = 0.4;
        if (!(f.lure > 0)) {
          f.v = Math.max(f.v, 70);
          f.a += clamp((((Math.atan2(f.y - r.y, f.x - r.x) - f.a + Math.PI) % TAU) + TAU) % TAU - Math.PI, -0.6, 0.6);
        }
      }
    }
    // the nearest finger, if any
    let target = null;
    let best = Infinity;
    for (const q of fingers) {
      const d = Math.hypot(q.x - f.x, q.y - f.y);
      if (d < best) {
        best = d;
        target = q;
      }
    }
    // a finger still held where it called them: they stay and nibble round it
    if (target && f.goal && f.lure > 0 && Math.hypot(target.x - f.goal.x, target.y - f.goal.y) < 40) {
      f.goal = { x: target.x, y: target.y };
      f.lure = Math.max(f.lure, 0.5);
    }
    let want;
    let speed;
    let turn = 1.4;
    if (f.flee > 0 && f.goal) {
      // scattered: away from the touch, fast at first, slowing down
      want = Math.atan2(f.y - f.goal.y, f.x - f.goal.x) + Math.sin(f.wob) * 0.3;
      speed = 40 + 140 * (f.flee / FLEE_TIME);
      turn = 7;
      // a small V behind its tail, now and then while it darts
      f.wake = (f.wake || 0) - dt;
      if (f.wake <= 0 && f.flee > FLEE_TIME * 0.3) {
        f.wake = 0.22;
        splash(p, 'wake', f.x - Math.cos(f.a) * 40 * f.s, f.y - Math.sin(f.a) * 40 * f.s, f.a);
      }
    } else if (f.lure > 0 && f.goal) {
      // called: quickly to its own place on a ring round the touch; there it stays, its nose to the touch
      const len = fishLength(f);
      const slot = f.slot ?? Math.atan2(f.y - f.goal.y, f.x - f.goal.x);
      const tx = f.goal.x + Math.cos(slot) * len * 0.95;
      const ty = f.goal.y + Math.sin(slot) * len * 0.95;
      const d = Math.hypot(tx - f.x, ty - f.y);
      const there = d < 9;
      want = there ? Math.atan2(f.goal.y - f.y, f.goal.x - f.x) : Math.atan2(ty - f.y, tx - f.x);
      speed = there ? 0 : clamp(d * 2.2, 22, 130);
      turn = 5;
      if (there && !f.nibbled) {
        f.nibbled = true;
        splash(p, 'nibble', f.x + Math.cos(f.a) * len * 0.42, f.y + Math.sin(f.a) * len * 0.42);
      }
      if (f.lure <= dt) f.shy = 1.6; // done: it turns away for a while
    } else if (target && f.shy <= 0 && best > 70) {
      want = Math.atan2(target.y - f.y, target.x - f.x);
      speed = 60;
      turn = 2.4;
    } else if (target && best <= 70) {
      if (f.shy <= 0) f.shy = 2.4;
      want = Math.atan2(f.y - target.y, f.x - target.x);
      speed = 46;
      turn = 2.4;
    } else {
      // wander round its home
      want = Math.atan2(f.home.y - f.y, f.home.x - f.x) + Math.sin(f.wob * 0.5) * 1.2;
      speed = 18;
    }
    // near the bank: turn back in
    if (f.x < margin + 20 || f.x > p.w - margin - 20 || f.y < margin + 20 || f.y > p.h - margin - 20) {
      if (f.flee > 0) want = Math.atan2(p.h / 2 - f.y, p.w / 2 - f.x) * 0.5 + want * 0.5;
    }
    const da = ((((want - f.a + Math.PI) % TAU) + TAU) % TAU) - Math.PI; // the turn the short way round
    f.a += clamp(da, -turn * dt, turn * dt);
    f.v += (speed - f.v) * clamp(dt * (f.flee > 0 || f.lure > 0 ? 4 : 1.2), 0, 1);
    f.x = clamp(f.x + Math.cos(f.a) * f.v * dt, margin, p.w - margin);
    f.y = clamp(f.y + Math.sin(f.a) * f.v * dt, margin, p.h - margin);
  }
  // room for each other: two fish closer than most of a body's length are gently pushed apart (never a jump)
  for (let i = 0; i < p.fish.length; i++) {
    for (let j = i + 1; j < p.fish.length; j++) {
      const a = p.fish[i];
      const b = p.fish[j];
      const min = (fishLength(a) + fishLength(b)) * 0.4;
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d >= min) continue;
      if (d < 0.01) [dx, dy] = [Math.cos(i * 2.4 + j), Math.sin(i * 2.4 + j)];
      const push = Math.min((min - d) * 3, 40) * dt * 0.5; // px this step, each
      const k = push / Math.max(d, 0.01);
      a.x = clamp(a.x - dx * k, margin, p.w - margin);
      a.y = clamp(a.y - dy * k, margin, p.h - margin);
      b.x = clamp(b.x + dx * k, margin, p.w - margin);
      b.y = clamp(b.y + dy * k, margin, p.h - margin);
    }
  }
}

export const MAX_SPLASH = 36; // bubbles, wakes and nibbles alive at once

/** A small calm mark on the water: bubbles from a fish's mouth, a wake behind it, a nibble ring at its nose. */
function splash(p, kind, x, y, a = 0, delay = 0) {
  p.splash.push({ kind, x, y, a, age: -delay, life: kind === 'bubble' ? 0.9 : kind === 'wake' ? 0.6 : 0.7, r: 2 + (p.splash.length % 3) });
  while (p.splash.length > MAX_SPLASH) p.splash.shift();
}

/** The marks of the fish's answers (pondTouch and pondStep call it; drawn by drawPond). */
export function pondSplashes(p, dt) {
  for (const q of p.splash) q.age += dt;
  p.splash = p.splash.filter((q) => q.age < q.life);
}

/** A soft closed blob round (cx, cy) onto the context's path: a still place of deeper water. */
function blob(ctx, cx, cy, rx, ry, rand, n = 9) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const k = 0.84 + rand() * 0.3;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  ctx.beginPath();
  ctx.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
  for (let i = 0; i < n; i++) {
    const q = pts[(i + 1) % n];
    ctx.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + q[0]) / 2, (pts[i][1] + q[1]) / 2);
  }
  ctx.closePath();
}

/** Two tufts of grass at (x, y), Mijn tuintje's, `s` times as large. */
function tuft(ctx, x, y, s = 1) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 3 * s, y - 7 * s);
  ctx.lineTo(x + 6 * s, y);
  ctx.moveTo(x + 8 * s, y);
  ctx.lineTo(x + 10 * s, y - 5 * s);
  ctx.lineTo(x + 12 * s, y);
  ctx.stroke();
}

/** How much larger the pond's things are on a big screen: 1 on a phone, 1.3 on a tablet. */
const pondScale = (w, h) => clamp(Math.sqrt(w * h) / 460, 0.85, 1.3);

/**
 * The pond's still parts, drawn once per size into the bottom canvas: Mijn tuintje's pond, large. Light water with
 * still places of deeper water and a few white shines, two lawn banks with a sand lip and tufts (no outline: a
 * backdrop), and stones (things: ink round them).
 */
export function drawPondBase(ctx, w, h) {
  const C = A.POND;
  const m = Math.min(w, h);
  const u = pondScale(w, h);
  ctx.globalAlpha = 1;
  ctx.fillStyle = C.water;
  ctx.fillRect(0, 0, w, h);
  const rand = rng(23);
  ctx.fillStyle = C.deep;
  for (const [fx, fy, fr, sq] of [[0.54, 0.5, 0.4, 0.82], [0.84, 0.2, 0.24, 1.1], [0.16, 0.8, 0.26, 0.9]]) {
    blob(ctx, fx * w, fy * h, fr * m, fr * m * sq, rand);
    ctx.fill();
  }
  // white shines, still
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#ffffff';
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (const [fx, fy, len] of [[0.4, 0.37, 20], [0.76, 0.33, 16], [0.6, 0.55, 22], [0.14, 0.4, 16], [0.82, 0.68, 18], [0.42, 0.74, 20], [0.26, 0.26, 16], [0.56, 0.93, 18]]) {
    const x = fx * w;
    const y = fy * h;
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (len * u) / 2, y - 2.5 * u, x + len * u, y);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
  // the banks, top left and bottom right: a sand lip where the lawn meets the water
  const bank = (flip) => {
    const g = flip ? 1.28 : 1; // the bottom right bank is larger: Punt sits on it
    const X = (v) => (flip ? w - v * g : v);
    const Y = (v) => (flip ? h - v * g : v);
    ctx.beginPath();
    ctx.moveTo(X(-8), Y(-8));
    ctx.lineTo(X(m * 0.44), Y(-8));
    ctx.bezierCurveTo(X(m * 0.38), Y(m * 0.09), X(m * 0.25), Y(m * 0.09), X(m * 0.2), Y(m * 0.16));
    ctx.bezierCurveTo(X(m * 0.15), Y(m * 0.23), X(m * 0.09), Y(m * 0.25), X(-8), Y(m * 0.29));
    ctx.closePath();
  };
  for (const flip of [false, true]) {
    bank(flip);
    ctx.strokeStyle = C.lip;
    ctx.lineWidth = 12 * u;
    ctx.stroke();
    ctx.fillStyle = C.lawn;
    ctx.fill();
    ctx.strokeStyle = C.grass;
    ctx.lineWidth = 2.2 * u;
    for (const [bx, by] of flip ? [[0.3, 0.04], [0.33, 0.13], [0.03, 0.31]] : [[0.05, 0.075], [0.19, 0.05], [0.035, 0.2]]) {
      const x = flip ? w - bx * m - 12 * u : bx * m;
      const y = flip ? h - by * m + 7 * u : by * m;
      tuft(ctx, x, y, 1.25 * u);
    }
  }
  // stones on the lips
  const sr = clamp(m * 0.05, 14, 21);
  for (const [x, y, k] of [[m * 0.3, m * 0.065, 1], [m * 0.125, m * 0.2, 0.78], [w - m * 0.39, h - m * 0.075, 0.85], [w - m * 0.045, h - m * 0.345, 1]]) {
    const rx = sr * k;
    const ry = rx * 0.74;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, -0.15, 0, TAU);
    ctx.fillStyle = C.stone;
    ctx.fill();
    ctx.strokeStyle = A.INK;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(x, y, rx * 0.62, ry * 0.58, -0.15, Math.PI * 1.08, Math.PI * 1.5);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // the lily pads, still (the same pond as createPond makes for this size)
  for (const pad of createPond(w, h).pads) {
    ctx.save();
    ctx.translate(pad.x, pad.y);
    ctx.rotate(pad.rot);
    paintPad(ctx, pad);
    ctx.restore();
  }
  // a friend: Punt sits on the bank and watches the fish (rusttafel.js shows it over this picture: friendPlace)
}

/** A friend's picture box (CSS px) when it is `tall` CSS px high with the middle of its foot on (x, y). */
function footPlace(kind, x, y, tall) {
  const { box } = A.friendArt(kind);
  const k = tall / (box[3] - box[1]);
  return { kind, x: x - ((box[2] - box[0]) / 2) * k, y: y - tall, w: (box[2] - box[0]) * k, h: tall };
}

/**
 * Where a scene's friend is (CSS px, for a scene w x h): its picture's box { kind, x, y, w, h } and, at Strooien's
 * window, the glass it is seen through (`clip`: { x, y, w, h, r }). rusttafel.js shows the friend as a picture of its
 * own over the scene (so it can answer a finger: Mark, 25 Dec 2026, "Sterren tof als Bol lacht of zo als je over haar
 * heen beweegt. In elk geval iets van visuele feedback."); the scene's still picture leaves its place empty.
 * Kleurenwind has no friend (null).
 */
export function friendPlace(act, w, h) {
  if (act === 'strooien') {
    // Bol outside the window, peeking over the sill (its head and hands; the sill hides the rest)
    const { gx, gy, gw, gh, u } = sandWindow(w, h);
    const bol = A.friendArt('bol');
    const bk = (gh * 0.6) / 56; // its head and hands 60% of the glass's height (its box reaches lower: the sill hides that)
    const X = gx + gw * 0.56 - 50 * bk;
    const Y = gy + gh - 77 * bk;
    const [x0, y0, x1, y1] = bol.box;
    return { kind: 'bol', x: X + x0 * bk, y: Y + y0 * bk, w: (x1 - x0) * bk, h: (y1 - y0) * bk, clip: { x: gx, y: gy, w: gw, h: gh, r: 6 * u } };
  }
  if (act === 'vijver') {
    const m = Math.min(w, h);
    return footPlace('punt', w - m * 0.17, h - m * 0.03, 100 * pondScale(w, h));
  }
  if (act === 'lichtjes') {
    const { x, y, d } = sleepPlace(w, h);
    return footPlace('bol-slaap', x, y, (d * 92) / 68); // its body `d` across
  }
  if (act === 'graven') {
    // Blokje with its toy spade, standing in the corner of the sand box (larger on a tablet)
    const { box } = A.friendArt('blokje');
    const bw = Math.round(Math.max(72, Math.min(160, Math.max(h * 0.14, Math.min(w, h) * 0.28))));
    const bh = (bw * (box[3] - box[1])) / (box[2] - box[0]);
    return { kind: 'blokje', x: w - bw - 14, y: h - 12 - bh, w: bw, h: bh };
  }
  return null;
}

/**
 * A friend's picture as a canvas `px` pixels wide (its foot at the bottom): 'blokje' standing with a red toy spade,
 * 'punt' sitting, 'bol' peeking (head and hands), 'bol-slaap' asleep. `mood` 'blij': laughing (scene-art.js
 * friendArt), in the same box. Its `ratio` is its height over its width.
 */
export function friendSprite(doc, kind, px, mood = '') {
  const { box, svg } = A.friendArt(kind, mood);
  const k = px / (box[2] - box[0]);
  const c = doc.createElement('canvas');
  c.width = Math.max(1, Math.round(px));
  c.height = Math.max(1, Math.round((box[3] - box[1]) * k));
  c.ratio = (box[3] - box[1]) / (box[2] - box[0]);
  const x = c.getContext('2d');
  x.scale(k, k);
  x.translate(-box[0], -box[1]);
  A.paintSvg(x, svg);
  return c;
}

/**
 * Strooien's window (CSS px): on the right, clear of the middle where a bottle's neck stands (the window never shows
 * through the glass); its frame and the glass inside it.
 */
function sandWindow(w, h) {
  const u = clamp(Math.sqrt(w * h) / 460, 0.9, 1.3);
  const ww = clamp(w * 0.27, 96, 230);
  const wh = Math.min(ww * 0.82, h * 0.34);
  const wx = w - ww - Math.max(16, w * 0.05);
  const wy = Math.max(14, h * 0.07);
  const f = 8 * u; // the frame's width
  return { u, ww, wh, wx, wy, f, gx: wx + f, gy: wy + f, gw: ww - f * 2, gh: wh - f * 2 };
}

/**
 * Strooien's still back wall, behind the sand (CSS px): a pale wall with soft dots, and in its upper part a window
 * (a thing: ink round its frame) with the sky, a cloud and the sun, and Bol peeking over the sill from outside; a
 * little shelf with a plant beside it. The lowest third and more stays plain: the sand lands there.
 */
export function drawSandBackdrop(ctx, w, h) {
  const R = A.ROOM;
  const u = clamp(Math.sqrt(w * h) / 460, 0.9, 1.3);
  ctx.globalAlpha = 1;
  ctx.fillStyle = R.wall;
  ctx.fillRect(0, 0, w, h);
  // wallpaper: soft dots, a shade lighter, over the upper part only
  ctx.fillStyle = R.dot;
  const step = 34 * u;
  for (let row = 0, y = step * 0.6; y < h * 0.6; row++, y += step) {
    for (let x = (row % 2 ? step : step / 2); x < w; x += step) {
      ctx.beginPath();
      ctx.arc(x, y, 3.2 * u, 0, TAU);
      ctx.fill();
    }
  }
  const round = (x, y, ww, hh, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + ww, y, x + ww, y + hh, r);
    ctx.arcTo(x + ww, y + hh, x, y + hh, r);
    ctx.arcTo(x, y + hh, x, y, r);
    ctx.arcTo(x, y, x + ww, y, r);
    ctx.closePath();
  };
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // the window
  const { ww, wh, wx, wy, f } = sandWindow(w, h);
  round(wx, wy, ww, wh, 12 * u);
  ctx.fillStyle = R.frame;
  ctx.fill();
  ctx.strokeStyle = A.INK;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  const { gx, gy, gw, gh } = sandWindow(w, h);
  ctx.save();
  round(gx, gy, gw, gh, 6 * u);
  ctx.clip();
  ctx.fillStyle = R.sky;
  ctx.fillRect(gx, gy, gw, gh);
  ctx.fillStyle = R.lawn;
  ctx.beginPath();
  ctx.moveTo(gx, gy + gh * 0.8);
  ctx.quadraticCurveTo(gx + gw * 0.45, gy + gh * 0.62, gx + gw, gy + gh * 0.78);
  ctx.lineTo(gx + gw, gy + gh);
  ctx.lineTo(gx, gy + gh);
  ctx.fill();
  // Tuintje's cloud and sun
  const [cd, cx0, cy0, cw] = A.CLOUDS[0];
  const cs = (gw * 0.34) / cw;
  ctx.save();
  ctx.translate(gx + gw * 0.08, gy + gh * 0.12);
  ctx.scale(cs, cs);
  ctx.translate(-cx0, -cy0);
  ctx.fillStyle = '#ffffff';
  ctx.fill(new Path2D(cd));
  ctx.restore();
  const sr = gh * 0.13;
  ctx.fillStyle = R.sun;
  ctx.strokeStyle = R.sunRim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(gx + gw - sr * 2, gy + sr * 1.9, sr, 0, TAU);
  ctx.fill();
  ctx.stroke();
  // Bol outside, peeking over the sill: rusttafel.js shows it over this picture (friendPlace)
  ctx.restore();
  // the glass's edge and the sill
  round(gx, gy, gw, gh, 6 * u);
  ctx.strokeStyle = A.INK;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  round(wx - 8 * u, wy + wh - 3 * u, ww + 16 * u, 11 * u, 5 * u);
  ctx.fillStyle = R.frame;
  ctx.fill();
  ctx.stroke();
  // a little shelf with a plant, beside the window
  const sw = clamp(w * 0.26, 0, 96 * u);
  if (sw > 50 * u) {
    const sx = Math.max(16, w * 0.06);
    const sy = wy + wh * 0.62;
    round(sx, sy, sw, 8 * u, 4 * u);
    ctx.fillStyle = R.shelf;
    ctx.fill();
    ctx.stroke();
    const px = sx + sw / 2;
    ctx.fillStyle = R.leaf;
    for (const sd of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(px, sy - 16 * u);
      ctx.quadraticCurveTo(px + sd * 20 * u, sy - 30 * u, px + sd * 13 * u, sy - 44 * u);
      ctx.quadraticCurveTo(px - sd * 2 * u, sy - 34 * u, px, sy - 16 * u);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(px - 13 * u, sy - 20 * u);
    ctx.lineTo(px + 13 * u, sy - 20 * u);
    ctx.lineTo(px + 10 * u, sy);
    ctx.lineTo(px - 10 * u, sy);
    ctx.closePath();
    ctx.fillStyle = R.pot;
    ctx.fill();
    ctx.stroke();
  }
}

/** A canvas of w x h CSS px at `res` pixels per CSS px, its context scaled to CSS px. */
function spriteCanvas(doc, w, h, res) {
  const c = doc.createElement('canvas');
  c.width = Math.ceil(w * res);
  c.height = Math.ceil(h * res);
  const x = c.getContext('2d');
  x.scale(res, res);
  c.cssW = w;
  c.cssH = h;
  return [c, x];
}

/**
 * A lily pad with a flat shade under it, painted round (0, 0) of a context already turned by `pad.rot`. The pads lie
 * still in the bottom canvas (drawPondBase): stamping six large turned pictures every frame cost a cheap tablet its
 * frames (24 Dec 2026). What rocks as a ring passes is what sits on a pad: its flower, and the frog.
 */
function paintPad(x, pad) {
  const C = A.POND;
  const r = pad.r;
  const leaf = () => {
    x.beginPath();
    x.moveTo(r * 0.1, 0);
    x.arc(0, 0, r, 0.24, TAU - 0.24); // the notch of a lily pad
    x.closePath();
  };
  // the shade: the same shape in deeper water, down and to the right on the screen whatever way the pad is turned
  const cs = Math.cos(-pad.rot);
  const sn = Math.sin(-pad.rot);
  x.save();
  x.translate(3 * cs - 4 * sn, 3 * sn + 4 * cs);
  leaf();
  x.fillStyle = C.padShade;
  x.fill();
  x.restore();
  leaf();
  x.fillStyle = C.pad;
  x.fill();
  x.lineJoin = 'round';
  x.lineCap = 'round';
  x.strokeStyle = C.vein;
  x.lineWidth = 2;
  x.beginPath();
  for (const a of [1.05, 2.1, 3.14, 4.19, 5.24]) {
    x.moveTo(r * 0.16 * Math.cos(a), r * 0.16 * Math.sin(a));
    x.lineTo(Math.cos(a) * r * 0.68, Math.sin(a) * r * 0.68);
  }
  x.stroke();
  leaf();
  x.lineWidth = 2.5;
  x.strokeStyle = A.INK;
  x.stroke();
  // one shine along the rim, up and to the left on the screen (never across the notch)
  let mid = (((Math.PI * 1.25 - pad.rot) % TAU) + TAU) % TAU;
  if (mid < 0.75) mid = 0.75;
  else if (mid > TAU - 0.75) mid = TAU - 0.75;
  x.strokeStyle = '#ffffff';
  x.globalAlpha = 0.55;
  x.lineWidth = 3;
  x.beginPath();
  x.arc(0, 0, r - 6.5, mid - 0.36, mid + 0.36);
  x.stroke();
  x.globalAlpha = 1;
}

/** A pad's flower, drawn once at `res` (then stamped every frame; it rocks as a ring passes under its pad). */
function flowerSprite(doc, pad, res) {
  if (pad.sprite && pad.res === res) return pad.sprite;
  const C = A.POND;
  const fr = clamp(pad.r * 0.42, 15, 21); // the flower's radius
  const S = Math.ceil(fr * 2 + 6);
  const [c, x] = spriteCanvas(doc, S, S, res);
  x.translate(S / 2, S / 2);
  x.lineJoin = 'round';
  x.lineWidth = 2;
  x.strokeStyle = A.INK;
  for (const odd of [1, 0]) {
    for (let k = odd; k < 6; k += 2) {
      x.save();
      x.rotate((k * TAU) / 6);
      x.beginPath();
      x.ellipse(0, -fr * 0.56, fr * 0.3, fr * 0.44, 0, 0, TAU);
      x.fillStyle = odd ? C.petal2 : C.petal;
      x.fill();
      x.stroke();
      x.restore();
    }
  }
  x.beginPath();
  x.arc(0, 0, fr * 0.3, 0, TAU);
  x.fillStyle = C.heart;
  x.fill();
  x.stroke();
  // where it lies on its pad
  const cs = Math.cos(pad.rot);
  const sn = Math.sin(pad.rot);
  c.dx = -pad.r * 0.3 * cs + pad.r * 0.08 * sn;
  c.dy = -pad.r * 0.3 * sn - pad.r * 0.08 * cs;
  pad.sprite = c;
  pad.res = res;
  return c;
}

/** A sprite at (x, y), turned by `turn`: straight onto whole pixels while it lies still (the cheap way). */
function stamp(ctx, sp, x, y, turn, res, ox = sp.cssW / 2, oy = sp.cssH / 2) {
  if (Math.abs(turn) < 0.012) {
    ctx.drawImage(sp, Math.round((x - ox) * res) / res, Math.round((y - oy) * res) / res, sp.cssW, sp.cssH);
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.drawImage(sp, -ox, -oy, sp.cssW, sp.cssH);
  ctx.restore();
}

function drawFlower(ctx, pad, res) {
  const sp = flowerSprite(ctx.canvas.ownerDocument, pad, res);
  stamp(ctx, sp, pad.x + sp.dx, pad.y + sp.dy, pad.rock * 2, res);
}

/** Mijn tuintje's frog, `wide` CSS px across, drawn once at `res`; it sits on the largest pad and rocks with it. */
function frogSprite(doc, p, wide, res) {
  if (p.frog && p.frog.res === res) return p.frog;
  const B = A.FROG_BOX;
  const k = wide / (B.x1 - B.x0);
  const W = wide + 8;
  const H = (B.y1 - B.y0) * k + 8;
  const [c, x] = spriteCanvas(doc, W, H, res);
  x.translate(4 - B.x0 * k, 4 - B.y0 * k);
  x.scale(k, k);
  A.paintSvg(x, A.FROG, Math.min(1, 2.4 / (2 * k))); // its outline 2.4 CSS px at most
  c.res = res;
  c.ox = 4 - B.x0 * k; // where it sits, in the sprite
  c.oy = 4 - B.y0 * k;
  p.frog = c;
  return c;
}

function drawFrog(ctx, p, res) {
  const pad = p.pads[A.FROG_PAD];
  if (!pad) return;
  const sp = frogSprite(ctx.canvas.ownerDocument, p, clamp(pad.r * 0.8, 34, 52), res);
  stamp(ctx, sp, pad.x, pad.y, pad.rock * 1.5, res, sp.ox - 1, sp.oy - sp.cssH * 0.4);
}

/** A fish's length in CSS px: 46 on a phone, up to 60 on a tablet. */
const fishLength = (f) => clamp(46 + (f.s - 0.42) * 60, 46, 60);
const TAIL = [0, 0.21, 0, -0.21]; // the tail's places as it wags (12 degrees each way)

/**
 * A fish from above, whole, drawn once at `res` in three pictures: its tail straight, to one side and to the other
 * (the frame only stamps one of them, turned).
 */
function fishSprites(doc, f, res) {
  if (f.sprites && f.res === res) return f.sprites;
  const B = A.FISH_BOX;
  const k = fishLength(f) / B.w;
  const pad = 5; // room round the box, in its units (the tail swings out)
  const line = 2.5 / (2.4 * k); // the outline 2.5 CSS px on every fish
  f.sprites = [0, 0.21, -0.21].map((turn) => {
    const [c, x] = spriteCanvas(doc, (B.w + pad * 2) * k, (B.h + pad * 2) * k, res);
    x.scale(k, k);
    x.translate(pad, pad);
    x.save();
    x.translate(B.tx, B.ty);
    x.rotate(turn);
    x.translate(-B.tx, -B.ty);
    A.paintSvg(x, A.fishTail(f.c2), line);
    x.restore();
    A.paintSvg(x, A.fishBody(f.c, f.c2), line);
    c.px = (B.px + pad) * k;
    c.py = (B.py + pad) * k;
    return c;
  });
  f.res = res;
  return f.sprites;
}

function drawFish(ctx, f, res) {
  const sps = fishSprites(ctx.canvas.ownerDocument, f, res);
  // the tail: one of three pictures, a step every 0.4 s or slower (f.wob runs at most 2.75 a second)
  const turn = TAIL[Math.floor(f.wob * 0.9) & 3];
  const sp = sps[turn > 0 ? 1 : turn < 0 ? 2 : 0];
  // a ring passing: the body rocks once, about 6 degrees
  const wig = f.wig > 0 ? Math.sin((1 - f.wig / 0.4) * TAU) * 0.1 : 0;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(f.a + wig);
  ctx.drawImage(sp, -sp.px, -sp.py, sp.cssW, sp.cssH);
  ctx.restore();
}

/** A ring's strength at `age`: two flat steps (0.8, 0.45) and gone, each change a calm 0.3 s or more. */
function ringAlpha(age) {
  const t = age / RING_LIFE;
  if (t < 0.4) return 0.8;
  if (t < 0.52) return 0.8 - ((t - 0.4) / 0.12) * 0.35;
  if (t < 0.8) return 0.45;
  return clamp(0.45 * (1 - (t - 0.8) / 0.2), 0, 1);
}

/** The rings, every frame, onto the low canvas (cleared first). */
export function drawRings(ctx, p, reduced = false) {
  ctx.clearRect(0, 0, p.w, p.h);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = 3;
  for (const r of p.rings) {
    // two white rings a touch, one after the other, as one stroke (each stroke of a big ring costs a cheap tablet)
    const o = ringAlpha(r.age);
    if (o > 0.02) {
      ctx.globalAlpha = o;
      ctx.beginPath();
      for (let k = 0; k < 2; k++) {
        // reduced: nothing travels, two still rings that fade where they are
        const rr = reduced ? 18 + k * 16 : r.age * RING_SPEED - k * 24;
        if (rr < 5) continue;
        ctx.moveTo(r.x + rr, r.y);
        ctx.arc(r.x, r.y, rr, 0, TAU);
      }
      ctx.stroke();
    }
    // the touch itself: a white dot that fades in the first second
    if (r.age < 1 && !reduced) {
      ctx.globalAlpha = (1 - r.age) * 0.8;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 8, 0, TAU);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

/** The fish and their little marks, the pads' flowers and the frog, every frame, onto the top canvas. */
export function drawPondTop(ctx, p, res = 1, clear = true) {
  if (clear) ctx.clearRect(0, 0, p.w, p.h);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#ffffff';
  for (const q of p.splash) {
    if (q.age < 0) continue;
    const t = q.age / q.life;
    ctx.globalAlpha = clamp(1 - t, 0, 1) * 0.9;
    ctx.lineWidth = q.kind === 'nibble' ? 2.5 : 2;
    ctx.beginPath();
    if (q.kind === 'bubble') ctx.arc(q.x, q.y - t * 14, q.r, 0, TAU);
    else if (q.kind === 'nibble') ctx.arc(q.x, q.y, 5 + t * 5, 0, TAU);
    else {
      // a wake: a small V behind the tail
      const bx = Math.cos(q.a);
      const by = Math.sin(q.a);
      for (const sd of [-1, 1]) {
        const nx = -by * sd;
        const ny = bx * sd;
        ctx.moveTo(q.x + nx * 3, q.y + ny * 3);
        ctx.lineTo(q.x - bx * 9 + nx * (6 + t * 4), q.y - by * 9 + ny * (6 + t * 4));
      }
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const f of p.fish) drawFish(ctx, f, res);
  for (const pad of p.pads) if (pad.flower) drawFlower(ctx, pad, res);
  drawFrog(ctx, p, res);
}

// ---------- Lichtjes ----------

export function createLights(w, h, seed = 11) {
  const rand = rng(seed);
  const lights = [];
  for (let k = 0; k < LIGHTS; k++) {
    const x = rand() * w;
    const y = rand() * h * 0.86;
    lights.push({ x, y, vx: (rand() - 0.5) * 8, vy: (rand() - 0.5) * 8, s: 0.7 + rand() * 0.6, tw: rand() * TAU, glow: 0, owner: -1, slot: k });
  }
  return { w, h, lights, t: 0 };
}

/** The radius round a finger that its lights gather in (CSS px). */
export const gatherR = (l) => Math.min(l.w, l.h) * 0.42;

/**
 * One step of the lights. `fingers`: [{ id, x, y }]. A held finger draws the lights near it (each light to its nearest
 * finger) onto a calm spiral round it; lights of a lifted finger drift apart slowly. Reduced: nothing moves, the lights
 * near a finger only glow.
 */
export function lightsStep(l, dt, fingers, reduced = false) {
  l.t += dt;
  const R = gatherR(l);
  const count = new Map();
  for (const p of l.lights) {
    p.tw += dt * 0.8;
    let near = null;
    let best = Infinity;
    for (const f of fingers) {
      const d = Math.hypot(f.x - p.x, f.y - p.y);
      if (d < best) {
        best = d;
        near = f;
      }
    }
    const caught = near && (best < R || p.owner === near.id);
    if (caught) {
      p.owner = near.id;
      p.fx = near.x;
      p.fy = near.y;
      const n = count.get(near.id) || 0;
      count.set(near.id, n + 1);
      p.glow = Math.min(1, p.glow + dt * 1.5);
      if (reduced) continue;
      // a place on a sunflower spiral round the finger
      const a = n * 2.39996 + l.t * 0.25;
      // 15 px and more between two lights: a bunch of little lamps, never a blot; round a friend (`hole`) a halo that
      // keeps its face clear
      const d = (near.hole || 0) + 18 + Math.sqrt(n) * 15;
      const tx = near.x + Math.cos(a) * d;
      const ty = near.y + Math.sin(a) * d;
      const k = clamp(dt * 2.2, 0, 1);
      p.vx = (tx - p.x) * 2.2;
      p.vy = (ty - p.y) * 2.2;
      p.x += (tx - p.x) * k;
      p.y += (ty - p.y) * k;
    } else {
      if (p.owner !== -1) {
        // just let go: a slow push away from where the finger was, each light its own speed
        const a = Math.atan2(p.y - p.fy, p.x - p.fx) + Math.sin(p.tw * 7) * 0.4;
        const v = 34 + (p.slot % 7) * 7;
        p.vx = Math.cos(a) * v;
        p.vy = Math.sin(a) * v;
        p.owner = -1;
      }
      p.glow = Math.max(0, p.glow - dt * 0.6);
      if (reduced) continue;
      p.vx += Math.cos(p.tw + p.slot) * 2 * dt;
      p.vy += Math.sin(p.tw * 1.3 + p.slot) * 2 * dt;
      p.vx *= 1 - 0.2 * dt;
      p.vy *= 1 - 0.2 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      // soft edges: a light that drifts off one side comes back gently
      if (p.x < 10) p.vx += 20 * dt;
      if (p.x > l.w - 10) p.vx -= 20 * dt;
      if (p.y < 10) p.vy += 20 * dt;
      if (p.y > l.h * 0.9) p.vy -= 20 * dt;
    }
  }
  return count;
}

/** Where Bol sleeps on the lawn (CSS px): the middle of where it sits (x, y) and its body's width `d`. */
function sleepPlace(w, h) {
  const u = clamp(Math.sqrt(w * h) / 460, 0.9, 1.3);
  const y0 = Math.round(h * 0.74); // the lawn's line
  const d = 72 * u;
  return { x: clamp(w * 0.24, d * 0.8, w - d), y: y0 + (h - y0) * 0.5 + d * 0.5, d };
}

/**
 * Where Bol sits asleep on the lawn: a soft patch under it (Bol itself, scene-art.js friendArt bol-slaap in its day
 * colours so it shows on the dark lawn, is shown over this picture by rusttafel.js: friendPlace).
 */
function sleepingBol(ctx, x, y, d) {
  ctx.fillStyle = A.NIGHT.edge;
  ctx.beginPath();
  ctx.ellipse(x, y - d * 0.03, d * 0.6, d * 0.1, 0, 0, TAU);
  ctx.fill();
}

/** Mijn tuintje's garden by night (still), drawn once per size: its sky, stars, moon, hills, fence and lawn, and Bol asleep. */
export function drawLightsBase(ctx, w, h, rand = rng(5)) {
  const N = A.NIGHT;
  const u = clamp(Math.sqrt(w * h) / 460, 0.9, 1.3);
  const y0 = Math.round(h * 0.74); // the lawn's line
  ctx.globalAlpha = 1;
  ctx.fillStyle = N.sky;
  ctx.fillRect(0, 0, w, h);
  // still stars: dots, and a few four-pointed ones
  ctx.fillStyle = N.star;
  A.STARS.forEach(([sx, sy], k) => {
    ctx.globalAlpha = k % 2 ? 0.7 : 0.95;
    ctx.beginPath();
    ctx.arc((sx / 400) * w, (sy / 130) * y0 * 0.86 + 6, (k % 3 ? 1.4 : 2.1) * u, 0, TAU);
    ctx.fill();
  });
  ctx.globalAlpha = 0.9;
  for (const [fx, fy, r] of [[0.14, 0.3, 1.1], [0.46, 0.13, 0.85], [0.68, 0.42, 1], [0.3, 0.55, 0.8], [0.86, 0.6, 0.9]]) {
    const x = fx * w + (rand() - 0.5) * 8;
    const y = fy * y0;
    ctx.beginPath();
    for (const [px, py] of [[0, -6], [1.5, -1.5], [6, 0], [1.5, 1.5], [0, 6], [-1.5, 1.5], [-6, 0], [-1.5, -1.5]]) ctx.lineTo(x + px * r * u, y + py * r * u);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // the moon (56 px on a phone) and its thin cloud, top right
  const ms = (56 * u) / 24;
  ctx.save();
  ctx.translate(w - 112 * ms - 14 * u, 10 * u);
  ctx.scale(ms, ms);
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = N.cloud;
  ctx.fill(new Path2D(A.THIN_CLOUD));
  ctx.globalAlpha = 1;
  const moon = new Path2D(A.MOON);
  ctx.fillStyle = N.moon;
  ctx.fill(moon);
  ctx.strokeStyle = N.moonRim;
  ctx.lineWidth = 2.5 / ms;
  ctx.lineJoin = 'round';
  ctx.stroke(moon);
  ctx.restore();
  // the hills, stretched to the garden as Tuintje's are, and two trees on the far one
  const hy = clamp(h / 300, 1, 1.8) * 0.9;
  const hills = (d, fill) => {
    ctx.save();
    ctx.translate(0, y0);
    ctx.scale(w / 400, hy);
    ctx.translate(0, -120);
    ctx.fillStyle = fill;
    ctx.fill(new Path2D(d));
    ctx.restore();
  };
  hills(A.HILL_BACK, N.hillBack);
  hills(A.HILL_FRONT, N.hillFront);
  ctx.fillStyle = N.hillBack;
  for (const [fx, s] of [[0.1, 1], [0.9, 0.8]]) {
    const x = fx * w;
    const r = 15 * u * s;
    ctx.fillRect(x - r * 0.16, y0 - r * 2.2, r * 0.32, r * 2.2);
    for (const [dx, dy, k] of [[-0.7, -2.1, 0.8], [0.7, -2.2, 0.85], [0, -3, 1]]) {
      ctx.beginPath();
      ctx.arc(x + dx * r, y0 + dy * r, r * k, 0, TAU);
      ctx.fill();
    }
  }
  // the lawn, its edge and the fence
  ctx.fillStyle = N.lawn;
  ctx.fillRect(0, y0, w, h - y0);
  ctx.strokeStyle = N.edge;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(0, y0);
  ctx.lineTo(w, y0);
  ctx.stroke();
  ctx.strokeStyle = N.fence;
  ctx.lineWidth = 4 * u;
  const n = Math.max(8, Math.round(w / (25 * u * 1.15)));
  const step = w / n;
  ctx.beginPath();
  for (let k = 0; k < n; k++) {
    const x = k * step;
    ctx.moveTo(x + step * 0.24, y0);
    ctx.lineTo(x + step * 0.24, y0 - 14 * u);
    ctx.moveTo(x + step * 0.08, y0 - 10 * u);
    ctx.lineTo(x + step * 0.88, y0 - 10 * u);
  }
  ctx.stroke();
  ctx.strokeStyle = N.grass;
  ctx.lineWidth = 2 * u;
  for (const [fx, fy] of [[0.06, 0.2], [0.5, 0.3], [0.8, 0.22], [0.92, 0.7], [0.62, 0.8], [0.4, 0.62], [0.08, 0.78], [0.7, 0.5]]) tuft(ctx, fx * w, y0 + fy * (h - y0) + 8 * u, 1.1 * u);
  // a friend: Bol asleep on the lawn
  const sp = sleepPlace(w, h);
  sleepingBol(ctx, sp.x, sp.y, sp.d);
}

/**
 * A light, crisp: one flat halo and a core with a thin rim (no gradient), drawn once per look and size at `R` pixels
 * per CSS px, then stamped. `lit`: the look that comes over it while it is held (a little larger).
 */
export function glowSprite(doc, size = 40, core = '#fbffd0', halo = '#f4ff9a', rim = '#c9a94a', lit = false, R = 1) {
  const c = doc.createElement('canvas');
  c.width = Math.ceil(size * R);
  c.height = Math.ceil(size * R);
  const x = c.getContext('2d');
  const u = (size / 40) * R;
  const m = (size * R) / 2;
  x.globalAlpha = lit ? 0.3 : 0.2;
  x.fillStyle = halo;
  x.beginPath();
  x.arc(m, m, (lit ? 12.5 : 9.5) * u, 0, TAU);
  x.fill();
  x.globalAlpha = 1;
  x.beginPath();
  x.arc(m, m, (lit ? 5.6 : 4.8) * u, 0, TAU);
  x.fillStyle = core;
  x.fill();
  x.strokeStyle = rim;
  x.lineWidth = 1.5 * u;
  x.lineJoin = 'round';
  x.stroke();
  c.css = size;
  return c;
}

/** The lights' looks, made per canvas resolution when first drawn: per hue (warm, gold, pink) and size, plain and lit. */
export function lightSprites(doc) {
  return { doc, byRes: new Map() };
}

function lightSet(sprites, R) {
  let set = sprites.byRes.get(R);
  if (!set) {
    set = A.LIGHT_HUES.map(([core, halo, rim], hue) =>
      A.LIGHT_SCALES.map((s) => [false, true].map((lit) => glowSprite(sprites.doc, Math.round(40 * s), core, halo, rim, lit, R))),
    );
    sprites.byRes.set(R, set);
  }
  return set;
}

const MARK_FADE = 0.3; // s: a finger's ring comes and goes calmly

export function drawLights(ctx, l, sprites, fingers) {
  ctx.clearRect(0, 0, l.w, l.h);
  ctx.globalCompositeOperation = 'source-over'; // plain: a gathered cluster stays a bunch of separate little lamps
  const tf = ctx.getTransform ? ctx.getTransform().a : 1;
  const looks = lightSet(sprites, tf > 1.05 ? 2 : 1); // sharp sprites when the canvas has more than a pixel per CSS px
  for (const p of l.lights) {
    const hue = p.slot % 10;
    const set = looks[hue < 5 ? 0 : hue < 8 ? 1 : 2][p.s < 0.9 ? 0 : p.s < 1.1 ? 1 : 2];
    const sp = set[0];
    const half = sp.css / 2;
    ctx.globalAlpha = 0.92 + Math.sin(p.tw) * 0.08; // a slow breath, never a blink
    ctx.drawImage(sp, p.x - half, p.y - half, sp.css, sp.css);
    if (p.glow > 0.02) {
      ctx.globalAlpha = p.glow;
      ctx.drawImage(set[1], p.x - half, p.y - half, sp.css, sp.css);
    }
  }
  // where a finger is: a ring with nothing inside, fading in and out
  const marks = l.marks || (l.marks = new Map());
  const dt = clamp(l.t - (l.markT ?? l.t), 0, 0.1);
  l.markT = l.t;
  for (const m of marks.values()) m.on = false;
  fingers.forEach((f, i) => {
    const id = f.id ?? i;
    let m = marks.get(id);
    if (!m) marks.set(id, (m = { x: f.x, y: f.y, a: 0 }));
    m.x = f.x;
    m.y = f.y;
    m.on = true;
  });
  ctx.strokeStyle = A.NIGHT.star;
  ctx.lineWidth = 3;
  for (const [id, m] of marks) {
    m.a = clamp(m.a + (m.on ? dt : -dt) / MARK_FADE, 0, 1);
    if (!m.on && m.a <= 0) {
      marks.delete(id);
      continue;
    }
    ctx.globalAlpha = 0.6 * m.a;
    ctx.beginPath();
    ctx.arc(m.x, m.y, 22, 0, TAU);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// ---------- Kleurenwind ----------

/** What rides the wind: broad ribbons, little leaves or petals. */
export const WIND_MODES = Object.freeze(['linten', 'blaadjes', 'bloemen']);
export const MAX_BITS = 40; // leaves or petals on the paper at once (the oldest fade sooner): calm, not a heap
export const BIT_LIFE = 4.6; // s
export const BIT_EVERY = 36; // px of a swipe between two leaves
export const BREEZE = 16; // px a second: the calm wind to the right

/** A new sheet of paper. `colour`: an index of WIND_COLOURS, or -1: each swipe the next colour. */
export function createWind(w, h) {
  return { w, h, ribbons: [], bits: [], next: 0, t: 0, mode: 'linten', colour: -1, seed: 1 };
}

const windColour = (k) => {
  if (k.colour >= 0 && k.colour < WIND_COLOURS.length) return k.colour;
  const c = k.next % WIND_COLOURS.length;
  k.next++;
  return c;
};

/** A leaf or a petal at (x, y), blown off along (dx, dy). */
function addBit(k, x, y, c, dx = 0, dy = 0, spread = 1) {
  const rand = () => ((k.seed = (Math.imul(k.seed, 1103515245) + 12345) >>> 0) / 4294967296);
  const a = rand() * TAU;
  const v = 10 + rand() * 22 * spread;
  k.bits.push({
    x: x + Math.cos(a) * 6 * spread,
    y: y + Math.sin(a) * 6 * spread,
    vx: dx * 0.35 + Math.cos(a) * v,
    vy: dy * 0.35 + Math.sin(a) * v,
    rot: rand() * TAU,
    vr: (rand() - 0.5) * 1.6,
    c,
    shape: k.mode === 'bloemen' ? 'bloem' : 'blad',
    kind: Math.floor(rand() * 3), // three shapes of leaf, three of petal
    size: 0.8 + rand() * 0.45,
    age: 0,
    life: BIT_LIFE * (0.8 + rand() * 0.4),
    ph: rand() * TAU,
  });
  // too many: the oldest fade out sooner (never cut off at once)
  const live = k.bits.filter((q) => !q.fast);
  if (live.length > MAX_BITS) for (const q of live.slice(0, live.length - MAX_BITS)) q.fast = true;
}

/** A finger down: a new ribbon in the chosen (or the next) colour; with leaves or petals, a little puff of them. */
export function windStart(k, id, x, y) {
  const c = windColour(k);
  const bits = k.mode !== 'linten';
  const r = { id, c, pts: [[x, y]], down: true, alpha: 1, lifted: 0, lastNote: -1, walked: 0, bits, gap: 0 };
  k.ribbons.push(r);
  if (bits) {
    for (let n = 0; n < 5; n++) addBit(k, x, y, k.colour >= 0 ? c : (c + n) % WIND_COLOURS.length, 0, 0, 1.6);
    return r;
  }
  // too many: the oldest fades out sooner (never cut off at once)
  const live = k.ribbons.filter((q) => q.alpha > 0 && !q.fast && !q.bits);
  if (live.length > MAX_RIBBONS) {
    // lifted ribbons first; a held one only when more fingers than MAX_RIBBONS are down
    const order = [...live.filter((q) => !q.down), ...live.filter((q) => q.down && q !== r)];
    for (const q of order.slice(0, live.length - MAX_RIBBONS)) {
      q.down = false;
      q.fast = true;
    }
  }
  return r;
}

export function windMove(k, id, x, y) {
  const r = k.ribbons.find((q) => q.id === id && q.down);
  if (!r) return null;
  const [lx, ly] = r.pts[r.pts.length - 1];
  const d = Math.hypot(x - lx, y - ly);
  if (d < 6) return r;
  r.pts.push([x, y]);
  r.walked += d;
  if (r.pts.length > RIBBON_POINTS) r.pts.shift();
  if (r.bits) {
    r.gap += d;
    while (r.gap >= BIT_EVERY) {
      r.gap -= BIT_EVERY;
      const c = k.colour >= 0 ? r.c : (r.c + Math.floor(r.walked / (BIT_EVERY * 3))) % WIND_COLOURS.length;
      addBit(k, x, y, c, ((x - lx) / d) * 60, ((y - ly) / d) * 60);
    }
  }
  return r;
}

export function windEnd(k, id) {
  for (const r of k.ribbons) if (r.id === id && r.down) r.down = false;
}

/**
 * One step: lifted ribbons fade over RIBBON_FADE seconds (Weer rustig: all of them, faster); leaves and petals ride a
 * calm breeze, turning slowly, and fade. Reduced: the leaves stay where they are and only fade.
 */
export function windStep(k, dt, reduced = false) {
  k.t += dt;
  for (const r of k.ribbons) {
    if (r.down) continue;
    r.alpha = r.bits ? 0 : Math.max(0, r.alpha - dt / (r.fast ? 1.2 : RIBBON_FADE));
  }
  k.ribbons = k.ribbons.filter((r) => r.alpha > 0);
  for (const b of k.bits) {
    b.age += dt * (b.fast ? 3 : 1);
    if (reduced) continue;
    // the breeze: a slow drift to the right that sways up and down; a leaf flutters, a petal floats
    const sway = Math.sin(k.t * 0.9 + b.ph + b.y * 0.004);
    const wx = BREEZE + Math.sin(k.t * 0.37 + b.y * 0.006) * 8;
    const wy = sway * 10 + (b.shape === 'blad' ? 7 : 3);
    b.vx += (wx - b.vx) * clamp(dt * 0.9, 0, 1);
    b.vy += (wy - b.vy) * clamp(dt * 0.9, 0, 1);
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.rot += (b.vr + sway * 0.35) * dt;
  }
  k.bits = k.bits.filter((b) => b.age < b.life && b.x < k.w + 40 && b.y < k.h + 40);
}

/** A ribbon's paper: a strong tint between a colour's light `hex` and its `solid`, and a darker edge and marks. */
const ribbonFill = (c) => mixHex(c.hex, c.solid, 0.55);
const ribbonEdge = (c) => A.tone(c.solid, 0.88); // its own colour, a little deeper: no dark border
function mixHex(a, b, t) {
  const ch = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * t).toString(16).padStart(2, '0')).join('')}`;
}


/**
 * A ribbon's spine onto `path` (a canvas context, or anything with moveTo, lineTo and quadraticCurveTo): from its first
 * point a smooth curve through the midpoints, each point the control of one quadratic piece. Where the finger turns
 * sharply (more than a right angle: a quick back and forth), that point becomes a corner instead, rounded by the
 * stroke's round join: a quadratic piece whose control point is a turn back has a cusp, and a stroker without cusp
 * handling (WebKit's, some GPU paths) left a small white wedge there (24 Dec 2026). Draws straight onto the path, so a
 * frame makes no garbage.
 */
export function ribbonPath(path, pts) {
  const [x0, y0] = pts[0];
  path.moveTo(x0, y0);
  if (pts.length === 1) path.lineTo(x0 + 0.1, y0);
  for (let i = 1; i < pts.length - 1; i++) {
    const [xa, ya] = pts[i - 1];
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    if ((x1 - xa) * (x2 - x1) + (y1 - ya) * (y2 - y1) < 0) {
      path.lineTo(x1, y1);
      path.lineTo(mx, my);
    } else path.quadraticCurveTo(x1, y1, mx, my);
  }
  if (pts.length > 1) path.lineTo(...pts[pts.length - 1]);
}

/** A breezy day (still), at the ribbons' canvas size: a pale sky, a low hill, two clouds and the sun. */
function windBackdrop(doc, w, h, scale) {
  const D = A.DAY;
  const c = doc.createElement('canvas');
  c.width = Math.max(1, Math.round(w * scale));
  c.height = Math.max(1, Math.round(h * scale));
  const x = c.getContext('2d');
  x.scale(scale, scale);
  const u = clamp(Math.sqrt(w * h) / 460, 0.9, 1.3);
  x.fillStyle = D.sky;
  x.fillRect(0, 0, w, h);
  // one low hill over the bottom 12%, and a nearer rise in front of it
  x.fillStyle = D.hill;
  x.beginPath();
  x.moveTo(0, h * 0.9);
  x.quadraticCurveTo(w * 0.28, h * 0.84, w * 0.55, h * 0.9);
  x.quadraticCurveTo(w * 0.8, h * 0.95, w, h * 0.88);
  x.lineTo(w, h);
  x.lineTo(0, h);
  x.fill();
  x.fillStyle = D.hill2;
  x.beginPath();
  x.moveTo(0, h * 0.97);
  x.quadraticCurveTo(w * 0.5, h * 0.9, w, h * 0.965);
  x.lineTo(w, h);
  x.lineTo(0, h);
  x.fill();
  // Tuintje's clouds, 90 and 64 px wide on a phone
  x.fillStyle = '#ffffff';
  for (const [k, fx, fy, wide] of [[0, 0.08, 0.07, 90], [1, 0.46, 0.17, 64]]) {
    const [d, x0, y0, cw] = A.CLOUDS[k];
    const s = (wide * u) / cw;
    x.save();
    x.translate(fx * w, fy * h);
    x.scale(s, s);
    x.translate(-x0, -y0);
    x.fill(new Path2D(d));
    x.restore();
  }
  // the sun, top right
  const r = 22 * u;
  x.fillStyle = D.sun;
  x.strokeStyle = D.sunRim;
  x.lineWidth = 2.5;
  x.beginPath();
  x.arc(w - r - 20 * u, r + 18 * u, r - 1.25, 0, TAU);
  x.fill();
  x.stroke();
  return c;
}

/**
 * Every ribbon as a paper streamer, multiplied over the sky: where two cross, their colours mix as paint does
 * (multiplying takes light away, like pigment; never an RGB average). A ribbon is two strokes of one path (a stroke
 * never darkens itself): its edge colour multiplied in at the full width, then the same path 7 px narrower in a plain
 * colour dodged over it, which lifts the inside back to the ribbon's tint and leaves a 3.5 px edge; then its marks,
 * small cached sprites stamped along it (colour is never the only cue).
 * `scale`: the canvas pixels per CSS px.
 */
const EDGES = WIND_COLOURS.map(ribbonEdge);
const chan = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
const rgb = (f) => `rgb(${[0, 1, 2].map((i) => Math.round(255 * clamp(f(i), 0, 1))).join(',')})`;
// dodge: result = below / (1 - lift); below = sky x edge, wanted = sky x fill, so lift = 1 - edge / fill
const LIFTS = WIND_COLOURS.map((c) => rgb((i) => 1 - chan(ribbonEdge(c), i) / Math.max(1, chan(ribbonFill(c), i))));
// a mark multiplied over the fill gives the colour's solid, a step deeper
const MARKS = WIND_COLOURS.map((c) => rgb((i) => (chan(c.solid, i) * 0.8) / Math.max(1, chan(ribbonFill(c), i))));

const markCache = new Map();
const MARK_TURNS = 12; // a bar's directions (half a turn in 12 steps)

/** One mark as a small picture (made once per pattern, colour, size and direction): stamping it is cheap. */
function markSprite(doc, pattern, colour, m, res, turn) {
  const key = `${pattern}${colour}${m.toFixed(1)}${res.toFixed(3)}${turn}`;
  let c = markCache.get(key);
  if (c) return c;
  if (markCache.size > 400) markCache.clear();
  const bar = pattern === 'hstripes' || pattern === 'diag';
  const S = Math.ceil((bar ? m * 4.6 : m * 3.2) + 4);
  let x;
  [c, x] = spriteCanvas(doc, S, S, res);
  x.translate(S / 2, S / 2);
  x.fillStyle = colour;
  x.strokeStyle = colour;
  x.lineCap = 'round';
  x.lineWidth = Math.max(2.5, m * 0.8);
  x.beginPath();
  if (pattern === 'dots') x.arc(0, 0, m, 0, TAU);
  else if (pattern === 'rings') x.arc(0, 0, m * 1.15, 0, TAU);
  else if (pattern === 'checks') x.rect(-m, -m, m * 2, m * 2);
  else if (pattern === 'cross') {
    x.moveTo(-m * 1.3, 0);
    x.lineTo(m * 1.3, 0);
    x.moveTo(0, -m * 1.3);
    x.lineTo(0, m * 1.3);
  } else {
    // a bar across the ribbon (stripes) or slanted over it (diagonal)
    const a = (turn / MARK_TURNS) * Math.PI + (pattern === 'diag' ? Math.PI / 4 : Math.PI / 2);
    x.moveTo(-Math.cos(a) * m * 2, -Math.sin(a) * m * 2);
    x.lineTo(Math.cos(a) * m * 2, Math.sin(a) * m * 2);
  }
  if (pattern === 'dots' || pattern === 'checks') x.fill();
  else x.stroke();
  markCache.set(key, c);
  return c;
}

/**
 * A ribbon's marks, stamped along it in two rows (a bar: one row, across it), every `width * 0.64` px of the way the
 * finger went. They are counted from where the ribbon began (`walked`), so a mark stays where it is while the ribbon
 * grows at its head and shortens at its tail. Small cached pictures on whole pixels: a pattern as stroke style, and
 * marks as paths, each cost a cheap tablet its frames (24 Dec 2026).
 */
function ribbonMarks(ctx, r, pattern, width, colour, scale) {
  const pts = r.pts;
  const doc = ctx.canvas && ctx.canvas.ownerDocument;
  if (pts.length < 2 || !doc) return;
  const bar = pattern === 'hstripes' || pattern === 'diag';
  const step = Math.max(24, width * 0.8);
  const m = Math.round(clamp(width * 0.085, 4, 9) * 2) / 2; // half a mark
  const side = width * 0.2;
  let sp = bar ? null : markSprite(doc, pattern, colour, m, scale, 0);
  let next = r.walked % step; // px back from the head to the first mark
  let n = Math.floor(r.walked / step);
  let gone = 0;
  for (let i = pts.length - 1; i > 0; i--) {
    const [x1, y1] = pts[i];
    const [x0, y0] = pts[i - 1];
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (len < 0.01) continue;
    const tx = (x0 - x1) / len;
    const ty = (y0 - y1) / len;
    if (bar && next <= gone + len) {
      const turn = ((Math.round((Math.atan2(ty, tx) / Math.PI) * MARK_TURNS) % MARK_TURNS) + MARK_TURNS) % MARK_TURNS;
      sp = markSprite(doc, pattern, colour, m, scale, turn);
    }
    for (; next <= gone + len; next += step, n--) {
      const d = next - gone;
      const sd = bar ? 0 : n & 1 ? side : -side;
      const x = x1 + tx * d - ty * sd - sp.cssW / 2;
      const y = y1 + ty * d + tx * sd - sp.cssH / 2;
      ctx.drawImage(sp, Math.round(x * scale) / scale, Math.round(y * scale) / scale, sp.cssW, sp.cssH);
    }
    gone += len;
  }
}

export function drawWind(ctx, k, width, scale = 1) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  const doc = ctx.canvas && ctx.canvas.ownerDocument;
  if (doc && (!k.bg || k.bgScale !== scale)) {
    k.bg = windBackdrop(doc, k.w, k.h, scale);
    k.bgScale = scale;
  }
  if (k.bg) ctx.drawImage(k.bg, 0, 0);
  else {
    ctx.fillStyle = A.DAY.sky;
    ctx.fillRect(0, 0, k.w * scale, k.h * scale);
  }
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const r of k.ribbons) {
    if (r.bits) continue; // a swipe of leaves or petals: only its leaves show
    ctx.globalAlpha = Math.min(1, r.alpha * 2.2); // opaque paper for the first half of its fade, then gone in 1.4 s
    ctx.globalCompositeOperation = 'multiply';
    ctx.strokeStyle = EDGES[r.c];
    ctx.lineWidth = width;
    ctx.beginPath();
    ribbonPath(ctx, r.pts);
    ctx.stroke();
    ctx.globalCompositeOperation = 'color-dodge';
    ctx.strokeStyle = LIFTS[r.c];
    ctx.lineWidth = width - 7;
    ctx.stroke();
    // its marks, printed along it (colour is never the only cue): small shapes, multiplied in
    ctx.globalCompositeOperation = 'multiply';
    ribbonMarks(ctx, r, WIND_COLOURS[r.c].pattern, width, MARKS[r.c], scale);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  // where a finger is: a white bead with an edge in the ribbon's colour
  ctx.lineWidth = 3;
  for (const r of k.ribbons) {
    if (!r.down || r.bits) continue;
    const [x, y] = r.pts[r.pts.length - 1];
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = EDGES[r.c];
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

/**
 * The sprites of the leaves and petals, stickers with ink: per shape and colour one small canvas at `res`, made when
 * first needed. A leaf has a vein in its own darker tone, a petal a white shine (shapes: scene-art.js LEAF_SHAPES and
 * PETAL_SHAPES).
 */
export function bitSprite(cache, doc, shape, kind, colour, res) {
  const key = `${shape}${kind}${colour}${res}`;
  if (cache.has(key)) return cache.get(key);
  const leaf = shape === 'blad';
  const set = leaf ? A.LEAF_SHAPES : A.PETAL_SHAPES;
  const [d, mark, long] = set[kind % set.length];
  const L = leaf ? 29 : 26; // CSS px along its long axis (times a leaf's own size, 0.8-1.25)
  const k = L / long;
  const [c, x] = spriteCanvas(doc, L + 8, L + 8, res);
  x.translate((L + 8) / 2, (L + 8) / 2);
  x.scale(k, k);
  const fill = /^#f{3}(f{3})?$/i.test(colour) ? '#fff6e0' : colour; // a white petal is cream: it shows on the sky
  const path = new Path2D(d);
  x.fillStyle = fill;
  x.fill(path);
  x.lineJoin = 'round';
  x.lineCap = 'round';
  x.strokeStyle = leaf ? A.tone(fill) : '#ffffff';
  x.globalAlpha = leaf ? 1 : 0.6;
  x.lineWidth = (leaf ? 1.5 : 1.6) / k;
  x.stroke(new Path2D(mark));
  x.globalAlpha = 1;
  x.strokeStyle = A.INK;
  x.lineWidth = 2 / k;
  x.stroke(path);
  cache.set(key, c);
  return c;
}

/** The leaves and petals, every frame, onto the sharp top canvas (cleared first). `sprite(bit)`: its picture. */
export function drawBits(ctx, k, sprite) {
  ctx.clearRect(0, 0, k.w, k.h);
  for (const b of k.bits) {
    const left = b.life - b.age;
    const a = clamp(Math.min(b.age / 0.3, left / 1.5), 0, 1);
    if (a <= 0) continue;
    const sp = sprite(b);
    ctx.globalAlpha = a;
    const res = ctx.res || 1;
    const c = Math.cos(b.rot) * b.size * res;
    const sn = Math.sin(b.rot) * b.size * res;
    ctx.setTransform(c, sn, -sn, c, b.x * res, b.y * res);
    ctx.drawImage(sp, -sp.cssW / 2, -sp.cssH / 2, sp.cssW, sp.cssH);
  }
  ctx.globalAlpha = 1;
  ctx.setTransform(ctx.res || 1, 0, 0, ctx.res || 1, 0, 0);
}
