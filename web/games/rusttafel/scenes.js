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
export const FISH = 5;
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
  const colours = [['#f59a62', '#ffd9b8'], ['#ffd23f', '#fff1b8'], ['#fff7ee', '#f59a62'], ['#f59a62', '#fff7ee'], ['#ffd23f', '#fff1b8']];
  for (let k = 0; k < FISH; k++) {
    const x = (0.2 + rand() * 0.6) * w;
    const y = (0.2 + rand() * 0.6) * h;
    fish.push({ x, y, home: { x, y }, a: rand() * TAU, v: 0, c: colours[k][0], c2: colours[k][1], s: Math.max(0.42, (0.5 + rand() * 0.16) * (m / 560)), shy: 0, wob: rand() * TAU });
  }
  return { w, h, rings: [], pads, fish, t: 0 };
}

/** A touch on the pond: a set of rings at (x, y). Returns the note (0-9) its place gives, by height and side. */
export function pondTouch(p, x, y) {
  p.rings.push({ x, y, age: 0 });
  while (p.rings.length > MAX_RINGS) p.rings.shift();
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
  if (reduced) {
    for (const f of p.fish) f.v = 0;
    return;
  }
  const margin = 40;
  for (const f of p.fish) {
    // the nearest finger, if any: drift to it slowly; close by, turn away again for a while (shy)
    let target = null;
    let best = Infinity;
    for (const q of fingers) {
      const d = Math.hypot(q.x - f.x, q.y - f.y);
      if (d < best) {
        best = d;
        target = q;
      }
    }
    f.shy = Math.max(0, f.shy - dt);
    let want;
    let speed;
    if (target && f.shy <= 0 && best > 70) {
      want = Math.atan2(target.y - f.y, target.x - f.x);
      speed = 46;
    } else if (target && best <= 70) {
      if (f.shy <= 0) f.shy = 2.4;
      want = Math.atan2(f.y - target.y, f.x - target.x);
      speed = 38;
    } else {
      // wander round its home
      f.wob += dt * 0.5;
      want = Math.atan2(f.home.y - f.y, f.home.x - f.x) + Math.sin(f.wob) * 1.2;
      speed = 18;
    }
    const da = ((((want - f.a + Math.PI) % TAU) + TAU) % TAU) - Math.PI; // the turn the short way round
    f.a += clamp(da, -1.4 * dt, 1.4 * dt);
    f.v += (speed - f.v) * clamp(dt * 1.2, 0, 1);
    f.x = clamp(f.x + Math.cos(f.a) * f.v * dt, margin, p.w - margin);
    f.y = clamp(f.y + Math.sin(f.a) * f.v * dt, margin, p.h - margin);
  }
}

const DK = '#0c4f5c';

/** The pond's still parts (water, banks, stones), drawn once per size into the bottom canvas. */
export function drawPondBase(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#1d8e94');
  g.addColorStop(0.5, '#157985');
  g.addColorStop(1, '#1f9597');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // soft darker deeps
  for (const [fx, fy, fr, c] of [[0.48, 0.52, 0.34, 'rgba(10,90,100,0.35)'], [0.78, 0.3, 0.2, 'rgba(10,90,100,0.25)'], [0.2, 0.78, 0.2, 'rgba(60,180,180,0.25)']]) {
    const rg = ctx.createRadialGradient(fx * w, fy * h, 0, fx * w, fy * h, fr * Math.max(w, h));
    rg.addColorStop(0, c);
    rg.addColorStop(1, 'rgba(10,90,100,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
  }
  // the banks, top left and bottom right, with stones and reeds
  const m = Math.min(w, h);
  ctx.lineWidth = 3;
  ctx.strokeStyle = DK;
  ctx.fillStyle = '#8fce6f';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(m * 0.42, 0);
  ctx.bezierCurveTo(m * 0.36, m * 0.08, m * 0.24, m * 0.1, m * 0.2, m * 0.16);
  ctx.bezierCurveTo(m * 0.14, m * 0.22, m * 0.08, m * 0.26, 0, m * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(w, h);
  ctx.lineTo(w - m * 0.42, h);
  ctx.bezierCurveTo(w - m * 0.36, h - m * 0.08, w - m * 0.24, h - m * 0.1, w - m * 0.2, h - m * 0.16);
  ctx.bezierCurveTo(w - m * 0.14, h - m * 0.22, w - m * 0.08, h - m * 0.26, w, h - m * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  for (const [x, y, rx, ry, c] of [[m * 0.26, m * 0.06, m * 0.05, m * 0.035, '#d9d3c4'], [m * 0.13, m * 0.14, m * 0.04, m * 0.03, '#c5bfb2'], [w - m * 0.26, h - m * 0.06, m * 0.05, m * 0.035, '#d9d3c4'], [w - m * 0.12, h - m * 0.15, m * 0.04, m * 0.03, '#e3ddd0']]) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    ctx.fillStyle = c;
    ctx.fill();
    ctx.stroke();
  }
}

/** A lily pad with its flower, drawn once into a little canvas of its own (then only stamped, turned, every frame). */
function padSprite(ctx, pad) {
  if (pad.sprite) return pad.sprite;
  const r = pad.r;
  const S = Math.ceil(r * 2.5);
  const c = ctx.canvas.ownerDocument.createElement('canvas');
  c.width = S;
  c.height = S;
  const x = c.getContext('2d');
  x.translate(S / 2, S / 2);
  x.fillStyle = 'rgba(12,79,92,0.3)';
  x.beginPath();
  x.ellipse(r * 0.1, r * 0.14, r, r, 0, 0, TAU);
  x.fill();
  x.beginPath();
  x.moveTo(0, 0);
  x.arc(0, 0, r, 0.22, TAU - 0.22); // the notch of a lily pad
  x.closePath();
  x.fillStyle = '#62b96b';
  x.fill();
  x.lineWidth = 2.5;
  x.strokeStyle = DK;
  x.stroke();
  x.strokeStyle = '#8ed68e';
  x.lineCap = 'round';
  x.beginPath();
  for (const a of [1.05, 2.1, 3.14, 4.19, 5.24]) {
    x.moveTo(0, 0);
    x.lineTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
  }
  x.stroke();
  if (pad.flower) {
    x.translate(-r * 0.3, -r * 0.1);
    for (let k = 0; k < 8; k++) {
      x.save();
      x.rotate((k * TAU) / 8);
      x.beginPath();
      x.ellipse(0, -r * 0.24, r * 0.12, r * 0.22, 0, 0, TAU);
      x.fillStyle = k % 2 ? '#ffd3e2' : '#ffffff';
      x.fill();
      x.lineWidth = 1.8;
      x.strokeStyle = DK;
      x.stroke();
      x.restore();
    }
    x.beginPath();
    x.arc(0, 0, r * 0.13, 0, TAU);
    x.fillStyle = '#ffd23f';
    x.fill();
    x.stroke();
  }
  pad.sprite = c;
  return c;
}

function drawPad(ctx, pad) {
  const sp = padSprite(ctx, pad);
  ctx.save();
  ctx.translate(pad.x, pad.y);
  ctx.rotate(pad.rot + pad.rock);
  ctx.drawImage(sp, -sp.width / 2, -sp.height / 2);
  ctx.restore();
}

/** A fish's body with its shadow and eyes, drawn once (its tail is drawn every frame: it wags). */
function fishSprite(ctx, f) {
  if (f.sprite) return f.sprite;
  const W = Math.ceil(96 * f.s);
  const H = Math.ceil(76 * f.s);
  const c = ctx.canvas.ownerDocument.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d');
  x.translate(W / 2, H / 2 - 4 * f.s);
  x.scale(f.s, f.s);
  x.fillStyle = 'rgba(12,79,92,0.28)';
  x.beginPath();
  x.ellipse(4, 12, 34, 22, 0, 0, TAU);
  x.fill();
  x.lineWidth = 3;
  x.strokeStyle = DK;
  x.beginPath();
  x.ellipse(0, 0, 34, 23, 0, 0, TAU);
  x.fillStyle = f.c;
  x.fill();
  x.stroke();
  x.fillStyle = '#28245c';
  for (const s of [-1, 1]) {
    x.beginPath();
    x.arc(20, 11 * s, 4.2, 0, TAU);
    x.fill();
  }
  f.sprite = c;
  return c;
}

function drawFish(ctx, f) {
  const sp = fishSprite(ctx, f);
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(f.a);
  ctx.save();
  ctx.scale(f.s, f.s);
  const tail = Math.sin(f.wob * 6 + f.x * 0.05) * 0.18 * clamp(f.v / 30, 0, 1);
  ctx.lineWidth = 3;
  ctx.strokeStyle = DK;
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
  ctx.drawImage(sp, -sp.width / 2, -sp.height / 2 + 4 * f.s);
  ctx.restore();
}

/** The pond's moving parts, every frame, onto the top canvas (cleared first). */
export function drawPond(ctx, p, reduced = false) {
  ctx.clearRect(0, 0, p.w, p.h);
  ctx.lineCap = 'round';
  for (const r of p.rings) {
    const life = r.age / RING_LIFE;
    const fade = 1 - life;
    if (reduced) {
      // nothing travels: three still rings that fade where they are
      for (const [rr, o] of [[18, 0.9], [34, 0.6], [50, 0.35]]) {
        ctx.globalAlpha = clamp(fade * o, 0, 1);
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#d6f6f2';
        ctx.beginPath();
        ctx.arc(r.x, r.y, rr, 0, TAU);
        ctx.stroke();
      }
      continue;
    }
    // two rings a touch, the first with a soft shadow (each stroke of a big ring costs a cheap tablet: few of them)
    for (let k = 0; k < 2; k++) {
      const rr = r.age * RING_SPEED - k * 26;
      if (rr < 4) continue;
      const o = clamp(fade * (0.95 - k * 0.3), 0, 1);
      if (o < 0.03) continue;
      if (k === 0 && life < 0.6) {
        ctx.globalAlpha = o * 0.4;
        ctx.lineWidth = 5;
        ctx.strokeStyle = DK;
        ctx.beginPath();
        ctx.arc(r.x + 2, r.y + 3, rr, 0, TAU);
        ctx.stroke();
      }
      ctx.globalAlpha = o;
      ctx.strokeStyle = '#d6f6f2';
      ctx.lineWidth = k ? 3 : 4.5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, rr, 0, TAU);
      ctx.stroke();
    }
    // the touch itself: a soft white dot that fades in the first second
    ctx.globalAlpha = clamp(1 - r.age, 0, 1) * 0.8;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(r.x, r.y, 10, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const pad of p.pads) drawPad(ctx, pad);
  for (const f of p.fish) drawFish(ctx, f);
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
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#1b1f52');
  g.addColorStop(1, '#252a66');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  for (let k = 0; k < 60; k++) {
    ctx.globalAlpha = 0.25 + rand() * 0.4;
    ctx.fillStyle = '#c9cdf5';
    ctx.beginPath();
    ctx.arc(rand() * w, rand() * h * 0.7, 1 + rand() * 1.3, 0, TAU);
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

/** A soft round glow (drawn once, then stamped for every light). */
export function glowSprite(doc, size = 64) {
  const c = doc.createElement('canvas');
  c.width = size;
  c.height = size;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,242,194,1)');
  g.addColorStop(0.18, 'rgba(255,226,150,0.95)');
  g.addColorStop(0.4, 'rgba(255,200,97,0.32)');
  g.addColorStop(1, 'rgba(255,200,97,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, size, size);
  return c;
}

export function drawLights(ctx, l, sprite, fingers) {
  ctx.clearRect(0, 0, l.w, l.h);
  ctx.globalCompositeOperation = 'lighter';
  for (const f of fingers) {
    const R = gatherR(l) * 0.45;
    ctx.globalAlpha = 0.5;
    ctx.drawImage(sprite, f.x - R, f.y - R, R * 2, R * 2);
  }
  for (const p of l.lights) {
    const tw = 0.75 + Math.sin(p.tw) * 0.12;
    const size = 22 * p.s * (1 + p.glow * 0.5);
    ctx.globalAlpha = clamp(tw + p.glow * 0.25, 0, 1);
    ctx.drawImage(sprite, p.x - size / 2, p.y - size / 2, size, size);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  for (const f of fingers) {
    ctx.fillStyle = 'rgba(255,248,224,0.9)';
    ctx.beginPath();
    ctx.arc(f.x, f.y, 14, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,248,224,0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 22, 0, TAU);
    ctx.stroke();
  }
}

// ---------- Kleurenwind ----------

export function createWind(w, h) {
  return { w, h, ribbons: [], next: 0, t: 0 };
}

/** A finger down: a new ribbon in the next colour. Returns the ribbon. */
export function windStart(k, id, x, y) {
  const c = k.next % WIND_COLOURS.length;
  k.next++;
  const r = { id, c, pts: [[x, y]], down: true, alpha: 1, lifted: 0, lastNote: -1, walked: 0 };
  k.ribbons.push(r);
  // too many: the oldest fades out sooner (never cut off at once)
  const live = k.ribbons.filter((q) => q.alpha > 0 && !q.fast);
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
  return r;
}

export function windEnd(k, id) {
  for (const r of k.ribbons) if (r.id === id && r.down) r.down = false;
}

/** One step: lifted ribbons fade over RIBBON_FADE seconds (Weer rustig: all of them, faster). */
export function windStep(k, dt) {
  k.t += dt;
  for (const r of k.ribbons) {
    if (r.down) continue;
    r.alpha = Math.max(0, r.alpha - dt / (r.fast ? 1.2 : RIBBON_FADE));
  }
  k.ribbons = k.ribbons.filter((r) => r.alpha > 0);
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
    if (!r.down) continue;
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
