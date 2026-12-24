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

export const MAX_RINGS = 10;
export const RING_LIFE = 2.6; // s
export const RING_SPEED = 90; // px a second (CSS px)
export const FISH = 7;
export const LIGHTS = 64;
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
  for (const [fx, fy, fr, flower] of [[0.16, 0.5, 0.075, true], [0.25, 0.62, 0.052, false], [0.54, 0.17, 0.065, false], [0.62, 0.84, 0.078, true], [0.3, 0.9, 0.048, false], [0.92, 0.52, 0.058, false]]) {
    pads.push({ x: fx * w, y: fy * h, r: fr * Math.sqrt(w * h) * 1.05, rot: rand() * TAU, flower, rock: 0, rv: 0 });
  }
  const fish = [];
  const colours = [['#f59a62', '#ffd9b8'], ['#ffd23f', '#fff1b8'], ['#fff7ee', '#f59a62'], ['#f59a62', '#fff7ee'], ['#ffd23f', '#fff1b8'], ['#ef84b6', '#fae4ef'], ['#fff7ee', '#ffd23f']];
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
    const nose = [f.x + Math.cos(f.a) * 30 * f.s, f.y + Math.sin(f.a) * 30 * f.s];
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
      // called: to the touch, quickly; there, a slow nibbling circle round it
      const d = Math.hypot(f.goal.x - f.x, f.goal.y - f.y);
      const there = d < 34 * f.s + 20;
      want = there ? Math.atan2(f.goal.y - f.y, f.goal.x - f.x) + 1.25 : Math.atan2(f.goal.y - f.y, f.goal.x - f.x);
      speed = there ? 26 : clamp(d * 1.6, 60, 130);
      turn = 5;
      if (there && !f.nibbled) {
        f.nibbled = true;
        splash(p, 'nibble', f.x + Math.cos(f.a) * 30 * f.s, f.y + Math.sin(f.a) * 30 * f.s);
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
}

const INK = '#2e2a5a';
const FOAM = '#d6f6f2';
const SHADE = 'rgba(46,42,90,0.22)';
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

/** The pond's still parts (flat water with darker patches, banks, stones), drawn once per size into the bottom canvas. */
export function drawPondBase(ctx, w, h) {
  ctx.fillStyle = '#17808a';
  ctx.fillRect(0, 0, w, h);
  const m = Math.min(w, h);
  // still, darker cut-paper patches: the deep places
  ctx.fillStyle = '#126f7b';
  for (const [fx, fy, fr, sq] of [[0.52, 0.5, 0.42, 0.8], [0.8, 0.26, 0.3, 1.1], [0.22, 0.74, 0.3, 0.9]]) {
    const r = fr * m;
    ctx.beginPath();
    ctx.ellipse(fx * w, fy * h, r, r * sq, 0.4, 0, TAU);
    ctx.fill();
  }
  // the banks, top left and bottom right, with stones
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.fillStyle = '#8fce6f';
  ctx.beginPath();
  ctx.moveTo(-4, -4);
  ctx.lineTo(m * 0.42, -4);
  ctx.bezierCurveTo(m * 0.36, m * 0.08, m * 0.24, m * 0.1, m * 0.2, m * 0.16);
  ctx.bezierCurveTo(m * 0.14, m * 0.22, m * 0.08, m * 0.26, -4, m * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(w + 4, h + 4);
  ctx.lineTo(w - m * 0.42, h + 4);
  ctx.bezierCurveTo(w - m * 0.36, h - m * 0.08, w - m * 0.24, h - m * 0.1, w - m * 0.2, h - m * 0.16);
  ctx.bezierCurveTo(w - m * 0.14, h - m * 0.22, w - m * 0.08, h - m * 0.26, w + 4, h - m * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 2.5;
  for (const [x, y, rx, ry, c] of [[m * 0.26, m * 0.06, m * 0.05, m * 0.035, '#d9d3c4'], [m * 0.13, m * 0.14, m * 0.04, m * 0.03, '#c5bfb2'], [w - m * 0.26, h - m * 0.06, m * 0.05, m * 0.035, '#d9d3c4'], [w - m * 0.12, h - m * 0.15, m * 0.04, m * 0.03, '#c5bfb2']]) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    ctx.fillStyle = c;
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

/** A lily pad with its flower and flat shadow, drawn once at `res` (then only stamped, turned, every frame). */
function padSprite(doc, pad, res) {
  if (pad.sprite && pad.res === res) return pad.sprite;
  const r = pad.r;
  const S = Math.ceil(r * 2.5);
  const [c, x] = spriteCanvas(doc, S, S, res);
  x.translate(S / 2, S / 2);
  x.fillStyle = SHADE;
  x.beginPath();
  x.moveTo(3, 4);
  x.arc(3, 4, r, 0.22, TAU - 0.22);
  x.closePath();
  x.fill();
  x.beginPath();
  x.moveTo(0, 0);
  x.arc(0, 0, r, 0.22, TAU - 0.22); // the notch of a lily pad
  x.closePath();
  x.fillStyle = '#62b96b';
  x.fill();
  x.lineWidth = 2.5;
  x.lineJoin = 'round';
  x.strokeStyle = INK;
  x.stroke();
  x.strokeStyle = '#8ed68e';
  x.lineWidth = 2;
  x.lineCap = 'round';
  x.beginPath();
  for (const a of [1.05, 2.1, 3.14, 4.19, 5.24]) {
    x.moveTo(r * 0.12 * Math.cos(a), r * 0.12 * Math.sin(a));
    x.lineTo(Math.cos(a) * r * 0.74, Math.sin(a) * r * 0.74);
  }
  x.stroke();
  if (pad.flower) {
    x.translate(-r * 0.3, -r * 0.1);
    for (let k = 0; k < 8; k++) {
      x.save();
      x.rotate((k * TAU) / 8);
      x.beginPath();
      x.ellipse(0, -r * 0.24, r * 0.12, r * 0.22, 0, 0, TAU);
      x.fillStyle = k % 2 ? '#fae4ef' : '#ffffff';
      x.fill();
      x.lineWidth = 2;
      x.strokeStyle = INK;
      x.stroke();
      x.restore();
    }
    x.beginPath();
    x.arc(0, 0, r * 0.13, 0, TAU);
    x.fillStyle = '#e9b43f';
    x.fill();
    x.stroke();
  }
  pad.sprite = c;
  pad.res = res;
  return c;
}

function drawPad(ctx, pad, res) {
  const sp = padSprite(ctx.canvas.ownerDocument, pad, res);
  ctx.save();
  ctx.translate(pad.x, pad.y);
  ctx.rotate(pad.rot + pad.rock);
  ctx.drawImage(sp, -sp.cssW / 2, -sp.cssH / 2, sp.cssW, sp.cssH);
  ctx.restore();
}

/** A fish's body, fins, back patch, shadow and eyes, drawn once at `res` (its tail is drawn every frame: it wags). */
function fishSprite(doc, f, res) {
  if (f.sprite && f.res === res) return f.sprite;
  const W = 100 * f.s;
  const H = 84 * f.s;
  const [c, x] = spriteCanvas(doc, W, H, res);
  x.translate(W / 2 - 4 * f.s, H / 2 - 4 * f.s);
  x.scale(f.s, f.s);
  const lw = 2.5 / f.s; // the outline the same 2.5 CSS px on every fish
  x.lineJoin = 'round';
  x.fillStyle = SHADE;
  x.beginPath();
  x.ellipse(3 / f.s, 4 / f.s, 34, 23, 0, 0, TAU);
  x.fill();
  x.strokeStyle = INK;
  // two side fins under the body
  x.lineWidth = 2 / f.s;
  for (const sd of [-1, 1]) {
    x.beginPath();
    x.ellipse(2, sd * 24, 11, 6.5, sd * 0.6, 0, TAU);
    x.fillStyle = f.c2;
    x.fill();
    x.stroke();
  }
  x.lineWidth = lw;
  x.beginPath();
  x.ellipse(0, 0, 34, 23, 0, 0, TAU);
  x.fillStyle = f.c;
  x.fill();
  // a flat patch on its back, its own marking
  x.save();
  x.clip();
  x.fillStyle = f.c2;
  x.beginPath();
  x.ellipse(-8 + (f.mark % 3) * 6, (f.mark % 2 ? -1 : 1) * 6, 13, 9, 0.3, 0, TAU);
  x.fill();
  x.restore();
  x.beginPath();
  x.ellipse(0, 0, 34, 23, 0, 0, TAU);
  x.stroke();
  x.fillStyle = INK;
  for (const sd of [-1, 1]) {
    x.beginPath();
    x.arc(20, 11 * sd, 4.2, 0, TAU);
    x.fill();
  }
  f.sprite = c;
  f.res = res;
  return c;
}

function drawFish(ctx, f, res) {
  const sp = fishSprite(ctx.canvas.ownerDocument, f, res);
  ctx.save();
  ctx.translate(f.x, f.y);
  // a ring passing: the body rocks once, about 6 degrees
  const wig = f.wig > 0 ? Math.sin((1 - f.wig / 0.4) * TAU) * 0.1 : 0;
  ctx.rotate(f.a + wig);
  ctx.save();
  ctx.scale(f.s, f.s);
  const tail = Math.sin(f.wob * 6) * (0.18 * clamp(f.v / 30, 0, 1) + (f.startle || 0) * 0.5);
  ctx.lineWidth = 2.5 / f.s;
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';
  ctx.translate(-26, 0);
  ctx.rotate(tail);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-18, -6, -32, -22, -36, -14);
  ctx.bezierCurveTo(-40, -6, -26, 0, -36, 14);
  ctx.bezierCurveTo(-32, 22, -18, 6, 0, 0);
  ctx.fillStyle = f.c2;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.drawImage(sp, -sp.cssW / 2 + 4 * f.s, -sp.cssH / 2 + 4 * f.s, sp.cssW, sp.cssH);
  ctx.restore();
}

/** The rings, every frame, onto the low canvas (cleared first). */
export function drawRings(ctx, p, reduced = false) {
  ctx.clearRect(0, 0, p.w, p.h);
  ctx.lineCap = 'round';
  ctx.strokeStyle = FOAM;
  for (const r of p.rings) {
    const life = r.age / RING_LIFE;
    const fade = 1 - life;
    if (reduced) {
      // nothing travels: three still rings that fade where they are
      for (const [rr, o] of [[18, 0.9], [34, 0.6], [50, 0.35]]) {
        ctx.globalAlpha = clamp(fade * o, 0, 1);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(r.x, r.y, rr, 0, TAU);
        ctx.stroke();
      }
      continue;
    }
    // two flat rings a touch (each stroke of a big ring costs a cheap tablet: few of them)
    for (let k = 0; k < 2; k++) {
      const rr = r.age * RING_SPEED - k * 26;
      if (rr < 4) continue;
      const o = clamp(fade * (0.85 - k * 0.3), 0, 1);
      if (o < 0.03) continue;
      ctx.globalAlpha = o;
      ctx.lineWidth = k ? 2.5 : 3.5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, rr, 0, TAU);
      ctx.stroke();
    }
    // the touch itself: a soft white dot that fades in the first second
    ctx.globalAlpha = clamp(1 - r.age, 0, 1) * 0.8;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(r.x, r.y, 9, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** The pads, the fish and their little marks, every frame, onto the sharp top canvas (cleared first). */
export function drawPondTop(ctx, p, res = 1, clear = true) {
  if (clear) ctx.clearRect(0, 0, p.w, p.h);
  ctx.lineCap = 'round';
  ctx.strokeStyle = FOAM;
  ctx.lineWidth = 2;
  for (const q of p.splash) {
    if (q.age < 0) continue;
    const t = q.age / q.life;
    ctx.globalAlpha = clamp(1 - t, 0, 1) * 0.9;
    ctx.beginPath();
    if (q.kind === 'bubble') ctx.arc(q.x, q.y - t * 14, q.r, 0, TAU);
    else if (q.kind === 'nibble') ctx.arc(q.x, q.y, 6 + t * 8, 0, TAU);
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
  for (const pad of p.pads) drawPad(ctx, pad, res);
  for (const f of p.fish) drawFish(ctx, f, res);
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
      const d = 16 + Math.sqrt(n) * 13;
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

/** The evening sky (still), drawn once per size. */
export function drawLightsBase(ctx, w, h, rand = rng(5)) {
  ctx.fillStyle = '#1e2258';
  ctx.fillRect(0, 0, w, h);
  // still stars: small dots and a few four-pointed paper stars, no twinkle
  ctx.fillStyle = '#c9cdf5';
  for (let k = 0; k < 26; k++) {
    ctx.globalAlpha = 0.45 + rand() * 0.35;
    ctx.beginPath();
    ctx.arc(rand() * w, rand() * h * 0.66, 1.5 + rand(), 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 0.85;
  for (let k = 0; k < 6; k++) {
    const x = rand() * w;
    const y = rand() * h * 0.6;
    const r = 0.9 + rand() * 0.5;
    ctx.beginPath();
    for (const [px, py] of [[0, -6], [1.5, -1.5], [6, 0], [1.5, 1.5], [0, 6], [-1.5, 1.5], [-6, 0], [-1.5, -1.5]]) ctx.lineTo(x + px * r, y + py * r);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#262b68';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.8);
  ctx.quadraticCurveTo(w * 0.2, h * 0.7, w * 0.36, h * 0.76);
  ctx.quadraticCurveTo(w * 0.6, h * 0.82, w * 0.75, h * 0.74);
  ctx.quadraticCurveTo(w * 0.9, h * 0.7, w, h * 0.76);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.fill();
  ctx.fillStyle = '#2d3378';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.9);
  ctx.quadraticCurveTo(w * 0.3, h * 0.82, w * 0.5, h * 0.88);
  ctx.quadraticCurveTo(w * 0.78, h * 0.94, w, h * 0.86);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.fill();
  // two round trees on the hills
  ctx.fillStyle = '#232861';
  for (const [fx, fy, r] of [[0.08, 0.74, 0.05], [0.88, 0.7, 0.045]]) {
    const x = fx * w;
    const y = fy * h;
    const rr = r * Math.min(w, h) * 1.6;
    ctx.beginPath();
    ctx.arc(x, y - rr, rr, 0, TAU);
    ctx.fill();
    ctx.fillRect(x - rr * 0.12, y - rr * 0.4, rr * 0.24, rr * 1.1);
  }
}

/** A light: three flat stacked discs (a stepped glow, no gradient), drawn once per colour, then stamped. */
export function glowSprite(doc, size = 64, core = '#ffe9a8', halo = '233,180,63') {
  const c = doc.createElement('canvas');
  c.width = size;
  c.height = size;
  const x = c.getContext('2d');
  const m = size / 2;
  const r = size / 6.4;
  for (const [k, fill] of [[3.2, `rgba(${halo},0.10)`], [2, `rgba(${halo},0.24)`], [1, core]]) {
    x.fillStyle = fill;
    x.beginPath();
    x.arc(m, m, r * k, 0, TAU);
    x.fill();
  }
  return c;
}

/** The three lights' looks: warm gold, and one in six coral or pink (decoration only). */
export function lightSprites(doc) {
  return [glowSprite(doc), glowSprite(doc, 64, '#ffd2bd', '240,138,94'), glowSprite(doc, 64, '#ffd6e8', '239,132,182')];
}

export function drawLights(ctx, l, sprites, fingers) {
  ctx.clearRect(0, 0, l.w, l.h);
  ctx.globalCompositeOperation = 'lighter'; // where lights meet they glow brighter
  for (const f of fingers) {
    const R = gatherR(l) * 0.45;
    ctx.globalAlpha = 0.5;
    ctx.drawImage(sprites[0], f.x - R, f.y - R, R * 2, R * 2);
  }
  for (const p of l.lights) {
    const tw = 0.8 + Math.sin(p.tw) * 0.1;
    const size = 30 * p.s * (1 + p.glow * 0.4);
    ctx.globalAlpha = clamp(tw + p.glow * 0.2, 0, 1);
    ctx.drawImage(sprites[p.slot % 6 === 0 ? 1 : p.slot % 6 === 3 ? 2 : 0], p.x - size / 2, p.y - size / 2, size, size);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  for (const f of fingers) {
    ctx.fillStyle = 'rgba(255,248,224,0.9)';
    ctx.beginPath();
    ctx.arc(f.x, f.y, 12, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,248,224,0.7)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 21, 0, TAU);
    ctx.stroke();
  }
}

// ---------- Kleurenwind ----------

/** What rides the wind: broad ribbons, little leaves or petals. */
export const WIND_MODES = Object.freeze(['linten', 'blaadjes', 'bloemen']);
export const MAX_BITS = 90; // leaves or petals on the paper at once
export const BIT_LIFE = 4.6; // s
export const BIT_EVERY = 26; // px of a swipe between two leaves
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

/** The pattern tile of a colour (its marks a darker shade: colour is never the only cue). */
export function windTile(doc, c, size = 24) {
  const cv = doc.createElement('canvas');
  cv.width = size;
  cv.height = size;
  const x = cv.getContext('2d');
  x.fillStyle = c.hex;
  x.fillRect(0, 0, size, size);
  x.fillStyle = 'rgba(46,42,90,0.28)';
  x.strokeStyle = 'rgba(46,42,90,0.28)';
  x.lineWidth = 2.5;
  x.lineCap = 'round';
  const s = size;
  if (c.pattern === 'dots') for (const [a, b] of [[0.25, 0.25], [0.75, 0.75]]) (x.beginPath(), x.arc(a * s, b * s, 2.6, 0, TAU), x.fill());
  else if (c.pattern === 'hstripes') for (const b of [0.25, 0.75]) (x.beginPath(), x.moveTo(0, b * s), x.lineTo(s, b * s), x.stroke());
  else if (c.pattern === 'diag') {
    x.beginPath();
    x.moveTo(0, s);
    x.lineTo(s, 0);
    x.moveTo(-s / 2, s / 2);
    x.lineTo(s / 2, -s / 2);
    x.moveTo(s / 2, s * 1.5);
    x.lineTo(s * 1.5, s / 2);
    x.stroke();
  } else if (c.pattern === 'checks') x.fillRect(s * 0.15, s * 0.15, s * 0.3, s * 0.3), x.fillRect(s * 0.6, s * 0.6, s * 0.3, s * 0.3);
  else if (c.pattern === 'rings') (x.beginPath(), x.arc(s / 2, s / 2, s * 0.28, 0, TAU), x.stroke());
  else if (c.pattern === 'cross') {
    x.beginPath();
    x.moveTo(s * 0.3, s / 2);
    x.lineTo(s * 0.7, s / 2);
    x.moveTo(s / 2, s * 0.3);
    x.lineTo(s / 2, s * 0.7);
    x.stroke();
  }
  return cv;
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

/**
 * Every ribbon, each as one stroke (a stroke never darkens itself), multiplied over the paper: where two cross, their
 * colours mix as paint does (multiplying takes light away, like pigment; never an RGB average). `scale`: the canvas
 * pixels per CSS px.
 */
export function drawWind(ctx, k, patterns, width, scale = 1) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fcf8f1';
  ctx.fillRect(0, 0, k.w * scale, k.h * scale);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.globalCompositeOperation = 'multiply';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = width;
  for (const r of k.ribbons) {
    if (r.bits) continue; // a swipe of leaves or petals: only its leaves show
    ctx.globalAlpha = r.alpha * 0.92;
    ctx.strokeStyle = patterns[r.c];
    ctx.beginPath();
    ribbonPath(ctx, r.pts);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  // a soft white dot where a finger is
  for (const r of k.ribbons) {
    if (!r.down || r.bits) continue;
    const [x, y] = r.pts[r.pts.length - 1];
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(46,42,90,0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, 20, 0, TAU);
    ctx.stroke();
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

/**
 * The sprites of the leaves and petals: per shape and colour one small canvas at `res`, made when first needed.
 * `paths`: art.js LEAVES and PETALS (outline, rib).
 */
export function bitSprite(cache, doc, shape, kind, colour, res, paths) {
  const key = `${shape}${kind}${colour}${res}`;
  if (cache.has(key)) return cache.get(key);
  const leaf = shape === 'blad';
  const set = leaf ? paths.leaves : paths.petals;
  const [d, rib] = set[kind % set.length];
  const L = leaf ? 32 : 22; // CSS px along its long axis
  const k = L / 24;
  const [c, x] = spriteCanvas(doc, L + 6, L + 6, res);
  x.translate(3, 3);
  x.scale(k, k);
  const path = new Path2D(d);
  x.fillStyle = colour;
  x.fill(path);
  x.lineJoin = 'round';
  x.lineCap = 'round';
  x.strokeStyle = INK;
  x.lineWidth = 2 / k;
  x.stroke(path);
  x.lineWidth = (leaf ? 1.5 : 1.25) / k;
  x.stroke(new Path2D(rib));
  cache.set(key, c);
  return c;
}

/** The leaves and petals, every frame, onto the sharp top canvas (cleared first). `colourOf(bit)`: its fill. */
export function drawBits(ctx, k, sprite) {
  ctx.clearRect(0, 0, k.w, k.h);
  for (const b of k.bits) {
    const left = b.life - b.age;
    const a = clamp(Math.min(b.age / 0.3, left / 1.5), 0, 1);
    if (a <= 0) continue;
    const sp = sprite(b);
    ctx.globalAlpha = a;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const res = ctx.res || 1;
    const c = Math.cos(b.rot) * b.size * res;
    const sn = Math.sin(b.rot) * b.size * res;
    ctx.setTransform(c, sn, -sn, c, b.x * res, b.y * res);
    ctx.drawImage(sp, -sp.cssW / 2, -sp.cssH / 2, sp.cssW, sp.cssH);
  }
  ctx.globalAlpha = 1;
  ctx.setTransform(ctx.res || 1, 0, 0, ctx.res || 1, 0, 0);
}

/** A castle seen from above at (x, y) CSS px, `d` across, turned by `rot`, with `alpha` and `grow` (0.85-1). */
export function drawCastle(ctx, sprite, x, y, d, rot, alpha = 1, grow = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  const s = (d / 40) * grow;
  ctx.drawImage(sprite, -20 * s, -20 * s, 40 * s, 40 * s);
  ctx.restore();
}

/**
 * The castle's picture (art.js castleSvg, drawn with Canvas 2D): 40 x 40 units at `res` pixels a unit, its outline the
 * same 2.5 CSS px whatever its size (`unit`: CSS px per unit).
 */
export function castleSprite(doc, flag, res, unit = 1) {
  const [c, x] = spriteCanvas(doc, 40, 40, res);
  const lw = (w) => w / Math.max(0.5, unit);
  const T = [[9.7, 9.7], [30.3, 9.7], [30.3, 30.3], [9.7, 30.3]];
  x.lineJoin = 'round';
  x.lineCap = 'round';
  // one flat shadow, down and to the right
  x.fillStyle = '#b98a52';
  x.fillRect(11.7, 12.2, 20.6, 20.6);
  for (const [tx, ty] of T) {
    x.beginPath();
    x.arc(tx + 2, ty + 2.5, 4.4, 0, TAU);
    x.fill();
  }
  // the wall and the yard inside it
  x.strokeStyle = INK;
  x.fillStyle = '#f9e3b4';
  x.lineWidth = lw(2.5);
  x.beginPath();
  x.rect(9.7, 9.7, 20.6, 20.6);
  x.fill();
  x.stroke();
  x.fillStyle = '#dcae6c';
  x.lineWidth = lw(2);
  x.beginPath();
  x.rect(14.7, 14.7, 10.6, 10.6);
  x.fill();
  x.stroke();
  // the battlements: ticks across the wall's top
  x.lineWidth = lw(1.5);
  x.beginPath();
  for (const q of [17, 20, 23]) {
    for (const e of [9.7, 25.3]) {
      x.moveTo(q, e);
      x.lineTo(q, e + 5);
      x.moveTo(e, q);
      x.lineTo(e + 5, q);
    }
  }
  x.stroke();
  // a round tower on every corner
  for (const [tx, ty] of T) {
    x.fillStyle = '#f9e3b4';
    x.lineWidth = lw(2.5);
    x.beginPath();
    x.arc(tx, ty, 4.4, 0, TAU);
    x.fill();
    x.stroke();
    x.fillStyle = '#dcae6c';
    x.beginPath();
    x.arc(tx, ty, 1.7, 0, TAU);
    x.fill();
  }
  // the keep, the pole and its pennant
  x.fillStyle = '#f9e3b4';
  x.lineWidth = lw(2);
  x.beginPath();
  x.arc(20, 20, 3.7, 0, TAU);
  x.fill();
  x.stroke();
  x.beginPath();
  x.moveTo(20, 20);
  x.lineTo(20, 9.5);
  x.stroke();
  x.fillStyle = flag;
  x.lineWidth = lw(1.5);
  x.beginPath();
  x.moveTo(20, 9);
  x.lineTo(29.5, 12.6);
  x.lineTo(20, 16.2);
  x.closePath();
  x.fill();
  x.stroke();
  x.fillStyle = INK;
  x.beginPath();
  x.arc(20, 20, 1.5, 0, TAU);
  x.fill();
  return c;
}
