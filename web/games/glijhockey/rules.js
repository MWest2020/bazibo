// Glijhockey (Glide Hockey): the table, the puck, the pushers and Bol, pure (tested in tests/glijhockey.test.js).
// Air hockey for two on one screen, or against Bol, the gentle computer (docs/plans/designs-2026-12.md part 2;
// Mark's "Aanraaktest is geslaagd", 22 Dec 2026). Our own name and look: no arcade, no neon, no scoreboard.
//
// The table has its own units: W wide and H long, the goals on the short sides. Side `a` keeps the bottom goal
// (the child against Bol, or the first of two), side `b` the top one (the second child, or Bol). The screen shows
// the table upright on a phone and lying on its side on a wide screen (`fitTable`, `toTable`); the rules never know.
//
// Calm within a fast game (the hard rule on moving things): the puck has one top speed per choice and slows by
// friction; nothing ever speeds up as a match goes on; no clock and no time limit. "Rustig" (calm, the default)
// has a slow puck and wide goals; "Wat sneller" (fast, opt-in, the full version) a quicker puck and narrower goals.
// A goal gives a pause, then the puck comes back slowly from the middle to the one who let it in.
//
// The physics runs in fixed steps (STEP, 120 a second) whatever the screen's frame rate, so a slow phone plays the
// same game. A fast puck never passes through a pusher: each step is cut into substeps so short that the puck and a
// pusher move less than half the puck's radius towards each other in one (`substeps`, tested at the top speeds).
//
// By age (release flag 'glijhockey-snel'; Mark's chat of 24 Dec 2026: "hockey op bazibo moet ook een snellere versie
// hebben. nu on de leeftijd 6-8+ is het te langzaam. misschien mogelijkheid iets kleinere pucks?"): with the flag on the
// menu has three speeds, each named by its age: Rustig for 3-5 (exactly as before), Wat sneller for 6-7 (quicker than
// before, a slightly smaller puck) and Snel for 8-10 (new: a small, fast puck and a quicker Bol). Still one top speed per
// choice, never faster as a match goes on. `speedParams(speed, snel)` gives the numbers; with the flag off everything is
// as before (SPEEDS, SPEED_IDS).
export const W = 600;
export const H = 1000;
export const STEP = 1 / 120;
export const PUCK_R = 30;
export const PUSHER_R = 55; // 64 px or more across on a 390 px phone (the table with its frame as wide as the screen)
export const MIDLINE = H / 2;
export const CORNER_R = 110; // the table's rounded corners
export const BAND = 30; // the frame round the table, where the goal dots are
const SLIP = 160; // a puck held against a wall slips out along it
const HELD = 4; // steps a puck touches a pusher on a rounded corner before it counts as held there (smaller pucks)
const BOL_LET_GO = 30; // steps (a quarter of a second) Bol holds the puck in a corner before it backs off

export const MODES = Object.freeze(['samen', 'bol']);
export const SPEED_IDS = Object.freeze(['calm', 'fast']);
/** The speeds with 'glijhockey-snel' on, youngest first, each for its age (`SPEED_AGES`). */
export const SNEL_SPEED_IDS = Object.freeze(['calm', 'fast', 'snel']);
export const SPEED_AGES = Object.freeze({ calm: '3-5', fast: '6-7', snel: '8-10' });
export const TARGETS = Object.freeze([3, 5, 7]);
export const SIDES = Object.freeze(['a', 'b']);

// Per speed: the puck's top speed and friction (per second), how hard a puck bounces off a wall and a pusher, the
// pushers' top speed, the goal's width, and Bol: its top speed, how late it sees the puck (s), how hard it may hit;
// and the puck's radius (`puckR`).
export const SPEEDS = Object.freeze({
  calm: Object.freeze({ puckMax: 850, friction: 0.55, wallBounce: 0.85, hitBounce: 0.9, pusherMax: 1500, goalW: 320, bolSpeed: 240, bolDelay: 0.34, bolHitMax: 460, bolWobble: 170, puckR: PUCK_R }),
  fast: Object.freeze({ puckMax: 1250, friction: 0.42, wallBounce: 0.88, hitBounce: 0.92, pusherMax: 2000, goalW: 260, bolSpeed: 330, bolDelay: 0.26, bolHitMax: 640, bolWobble: 130, puckR: PUCK_R }),
});

/** With 'glijhockey-snel' on: Rustig (3-5) exactly as before, Wat sneller (6-7) quicker, Snel (8-10) a small, fast puck. */
export const SNEL_SPEEDS = Object.freeze({
  calm: SPEEDS.calm,
  fast: Object.freeze({ puckMax: 1600, friction: 0.3, wallBounce: 0.9, hitBounce: 0.95, pusherMax: 2400, goalW: 260, bolSpeed: 400, bolDelay: 0.22, bolHitMax: 780, bolWobble: 120, puckR: 26 }),
  snel: Object.freeze({ puckMax: 2000, friction: 0.24, wallBounce: 0.92, hitBounce: 0.96, pusherMax: 2800, goalW: 250, bolSpeed: 560, bolDelay: 0.16, bolHitMax: 1000, bolWobble: 90, puckR: 22 }),
});

/** The numbers of a speed (`snel`: the flag 'glijhockey-snel' on); an unknown one is Rustig. */
export const speedParams = (speed, snel = false) => (snel ? SNEL_SPEEDS : SPEEDS)[speed] || SPEEDS.calm;
/** The numbers of a match. */
const cfg = (st) => speedParams(st.speed, st.snel);

export const GOAL_PAUSE = 1.1; // seconds between a goal and the puck coming back
export const SERVE_DIST = 240; // how far the puck glides into the half of the one who let it in
export const KEY_SPEED = 700; // a pusher moved by the keys (units a second)
const STILL = 3; // below this speed the puck lies still

/** A small seeded random (Bol's aim wobble), the same in every browser. */
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A clean choice: unknown values fall back to the calm defaults (samen, calm, to 5). `snel`: the flag
 *  'glijhockey-snel' on (Snel is a choice only then; with it off a remembered Snel is Wat sneller). */
export function cleanChoice(c = {}, snel = false) {
  const ids = snel ? SNEL_SPEED_IDS : SPEED_IDS;
  return {
    mode: MODES.includes(c.mode) ? c.mode : 'samen',
    speed: ids.includes(c.speed) ? c.speed : c.speed === 'snel' ? 'fast' : 'calm',
    to: TARGETS.includes(c.to) ? c.to : 5,
  };
}

/** Where side's pusher waits, in front of its own goal. */
export const homeOf = (side) => ({ x: W / 2, y: side === 'a' ? H - 150 : 150 });

/** The pusher's centre kept on the table and in its own half (it never crosses the line). */
export function clampPusher(side, x, y) {
  const cx = Math.min(W - PUSHER_R, Math.max(PUSHER_R, Number.isFinite(x) ? x : W / 2));
  const lo = side === 'a' ? MIDLINE + PUSHER_R : PUSHER_R;
  const hi = side === 'a' ? H - PUSHER_R : MIDLINE - PUSHER_R;
  const cy = Math.min(hi, Math.max(lo, Number.isFinite(y) ? y : homeOf(side).y));
  return { x: cx, y: cy };
}

/** The half of the table a point is in ('a' the bottom, 'b' the top). The line itself belongs to `a`. */
export const halfOf = (y) => (y >= MIDLINE ? 'a' : 'b');

/** How many substeps a step needs at this speed so nothing passes through a pusher (half its own puck's radius). */
export function substeps(speed, snel = false) {
  const s = speedParams(speed, snel);
  const rel = (s.puckMax + s.pusherMax) * STEP;
  return Math.max(1, Math.ceil(rel / (s.puckR * 0.5)));
}

function pusherAt(side) {
  const h = homeOf(side);
  return { x: h.x, y: h.y, vx: 0, vy: 0, tx: h.x, ty: h.y };
}

/** A new match: 0-0, the puck in the middle, gliding slowly to side `a` (the child, or the first of two). `snel`: the
 *  flag 'glijhockey-snel' on (the speeds by age). */
export function newMatch(choice, seed = 1, { snel = false } = {}) {
  const c = cleanChoice(choice, snel);
  const st = {
    ...c,
    snel: !!snel,
    seed: seed >>> 0,
    score: { a: 0, b: 0 },
    puck: { x: W / 2, y: MIDLINE, vx: 0, vy: 0 },
    pushers: { a: pusherAt('a'), b: pusherAt('b') },
    phase: 'play', // 'play', 'goal' (the puck in a goal, waiting to come back), 'done'
    wait: 0,
    serveTo: 'a',
    last: null, // who scored last
    time: 0,
    hits: 0,
    bol: { hist: [], aim: 0, plan: 'home', since: 0 },
  };
  serve(st, 'a');
  return st;
}

/** The puck back in the middle, gliding slowly into `to`'s half (it stops there by friction). */
export function serve(st, to) {
  const s = cfg(st);
  st.puck = { x: W / 2, y: MIDLINE, vx: 0, vy: (to === 'a' ? 1 : -1) * s.friction * SERVE_DIST };
  st.phase = 'play';
  st.serveTo = to;
  st.bol.hist = [];
}

/** Where a player wants their pusher (a finger, the keys): kept in their half. */
export function setTarget(st, side, x, y) {
  const p = clampPusher(side, x, y);
  st.pushers[side].tx = p.x;
  st.pushers[side].ty = p.y;
}

const goalHalf = (st) => cfg(st).goalW / 2;
/** The radius of this match's puck. */
export const puckR = (st) => cfg(st).puckR;
export const inMouth = (st, x) => Math.abs(x - W / 2) < goalHalf(st);

/** Bol's wish: where it wants to be, from the puck as it was `bolDelay` ago (it is a little late, on purpose). */
export function bolTarget(st, rand) {
  // the speeds by age (a smaller puck): Bol holding the puck in its own corner backs off after a moment (BOL_LET_GO
  // steps), so it never keeps it there for good; its next try gets a fresh aim
  if ((st.held?.b || 0) >= BOL_LET_GO) {
    st.bol.plan = 'home';
    return homeOf('b');
  }
  const s = cfg(st);
  const lag = Math.max(1, Math.round(s.bolDelay / STEP));
  const seen = st.bol.hist.length >= lag ? st.bol.hist[st.bol.hist.length - lag] : st.bol.hist[0] || st.puck;
  const me = st.pushers.b;
  const home = { x: W / 2 + (seen.x - W / 2) * 0.45, y: 150 };
  const mine = seen.y < MIDLINE + 10;
  if (!mine) {
    st.bol.plan = 'home';
    return home;
  }
  if (st.bol.plan !== 'go') {
    // a new try at the puck: a fresh wobble on where it aims (it does not aim well)
    st.bol.plan = 'go';
    st.bol.aim = (rand() * 2 - 1) * s.bolWobble;
  }
  const reach = PUSHER_R + s.puckR - 14;
  const near = Math.hypot(me.x - seen.x, me.y - seen.y) < reach + 40;
  const k = near ? -20 : reach;
  // behind the puck as seen from the goal it aims at, then through it; where it cannot get behind (the puck in a
  // corner or along its own end), it nudges the puck out towards the middle of the table instead
  for (const [gx, gy] of [
    [W / 2 + st.bol.aim, H + 200],
    [W / 2, MIDLINE + 100],
  ]) {
    const dx = gx - seen.x;
    const dy = gy - seen.y;
    const d = Math.hypot(dx, dy) || 1;
    const want = { x: seen.x - (dx / d) * reach, y: seen.y - (dy / d) * reach };
    const can = clampPusher('b', want.x, want.y);
    if (Math.hypot(can.x - want.x, can.y - want.y) < 12 || gy !== H + 200) return { x: seen.x - (dx / d) * k, y: seen.y - (dy / d) * k };
  }
  return home;
}

function movePusher(p, side, max, dt) {
  const t = clampPusher(side, p.tx, p.ty);
  const dx = t.x - p.x;
  const dy = t.y - p.y;
  const d = Math.hypot(dx, dy);
  const lim = max * dt;
  const k = d > lim ? lim / d : 1;
  const nx = p.x + dx * k;
  const ny = p.y + dy * k;
  p.vx = (nx - p.x) / dt;
  p.vy = (ny - p.y) / dt;
  p.x = nx;
  p.y = ny;
}

function capSpeed(pk, max) {
  const v = Math.hypot(pk.vx, pk.vy);
  if (v > max) {
    pk.vx *= max / v;
    pk.vy *= max / v;
  }
}

/** The puck against one pusher: bounce off it (the pusher is heavy), pushed out so they never overlap. */
function hitPusher(st, side, ev) {
  const pk = st.puck;
  const p = st.pushers[side];
  const s = cfg(st);
  const min = PUSHER_R + s.puckR;
  let dx = pk.x - p.x;
  let dy = pk.y - p.y;
  let d = Math.hypot(dx, dy);
  if (d >= min) return;
  if (d < 1e-6) {
    dx = 0;
    dy = side === 'a' ? -1 : 1;
    d = 1;
  }
  const nx = dx / d;
  const ny = dy / d;
  pk.x = p.x + nx * min;
  pk.y = p.y + ny * min;
  const rvx = pk.vx - p.vx;
  const rvy = pk.vy - p.vy;
  const vn = rvx * nx + rvy * ny;
  if (vn < 0) {
    pk.vx -= (1 + s.hitBounce) * vn * nx;
    pk.vy -= (1 + s.hitBounce) * vn * ny;
    capSpeed(pk, st.mode === 'bol' && side === 'b' ? s.bolHitMax : s.puckMax);
    st.hits++;
    ev.push({ kind: 'hit', side, v: Math.hypot(pk.vx, pk.vy) });
  }
}

/** The centre of the rounded corner a point is in (inside its square), or null. */
function cornerOf(x, y) {
  const cx = x < CORNER_R ? CORNER_R : x > W - CORNER_R ? W - CORNER_R : null;
  const cy = y < CORNER_R ? CORNER_R : y > H - CORNER_R ? H - CORNER_R : null;
  return cx === null || cy === null ? null : [cx, cy];
}

/** The puck against the walls; through a goal's mouth it goes in (and is drawn in, never stuck half-way). */
function walls(st, ev) {
  const pk = st.puck;
  const s = cfg(st);
  const R = s.puckR;
  let bumped = false;
  if (pk.x < R) {
    pk.x = R;
    if (pk.vx < 0) (pk.vx = -pk.vx * s.wallBounce), (bumped = true);
  } else if (pk.x > W - R) {
    pk.x = W - R;
    if (pk.vx > 0) (pk.vx = -pk.vx * s.wallBounce), (bumped = true);
  }
  const mouth = inMouth(st, pk.x);
  if (pk.y < R) {
    if (!mouth) {
      pk.y = R;
      if (pk.vy < 0) (pk.vy = -pk.vy * s.wallBounce), (bumped = true);
    } else if (pk.vy > -90) pk.vy = -90; // in the mouth: the goal takes it
  } else if (pk.y > H - R) {
    if (!mouth) {
      pk.y = H - R;
      if (pk.vy > 0) (pk.vy = -pk.vy * s.wallBounce), (bumped = true);
    } else if (pk.vy < 90) pk.vy = 90;
  }
  // the rounded corners (CORNER_R): a puck never sits in a corner where no pusher could get it out
  for (const [cx, cy] of [
    [CORNER_R, CORNER_R],
    [W - CORNER_R, CORNER_R],
    [CORNER_R, H - CORNER_R],
    [W - CORNER_R, H - CORNER_R],
  ]) {
    const inX = cx < W / 2 ? pk.x < cx : pk.x > cx;
    const inY = cy < H / 2 ? pk.y < cy : pk.y > cy;
    if (!inX || !inY) continue;
    const dx = pk.x - cx;
    const dy = pk.y - cy;
    const d = Math.hypot(dx, dy);
    const max = CORNER_R - R;
    if (d <= max) continue;
    const nx = dx / d;
    const ny = dy / d;
    pk.x = cx + nx * max;
    pk.y = cy + ny * max;
    const vn = pk.vx * nx + pk.vy * ny;
    if (vn > 0) {
      pk.vx -= (1 + s.wallBounce) * vn * nx;
      pk.vy -= (1 + s.wallBounce) * vn * ny;
      bumped = true;
    }
  }
  if (bumped) ev.push({ kind: 'wall' });
  // wholly past the line: a goal for the other side
  if (pk.y < -R) return 'a';
  if (pk.y > H + R) return 'b';
  return null;
}

/**
 * One fixed step (STEP seconds): Bol thinks (against Bol), the pushers move towards where their player wants them
 * (capped), the puck moves in substeps with friction, bounces and goals. Returns what happened, for the sounds and
 * the line: [{ kind: 'hit', side, v } | { kind: 'wall' } | { kind: 'goal', side } | { kind: 'serve', to } | { kind: 'end', winner }].
 */
export function step(st, rand = Math.random) {
  const ev = [];
  if (st.phase === 'done') return ev;
  const s = cfg(st);
  const R = s.puckR;
  st.time += STEP;
  if (st.phase === 'goal') {
    st.wait -= STEP;
    for (const side of SIDES) movePusher(st.pushers[side], side, s.pusherMax, STEP);
    if (st.wait <= 0) {
      const to = st.last === 'a' ? 'b' : 'a';
      serve(st, to);
      ev.push({ kind: 'serve', to });
    }
    return ev;
  }
  if (st.mode === 'bol') {
    st.bol.hist.push({ x: st.puck.x, y: st.puck.y });
    if (st.bol.hist.length > 120) st.bol.hist.shift();
    const t = bolTarget(st, rand);
    setTarget(st, 'b', t.x, t.y);
  }
  const n = substeps(st.speed, st.snel);
  const dt = STEP / n;
  const from = { a: { x: st.pushers.a.x, y: st.pushers.a.y }, b: { x: st.pushers.b.x, y: st.pushers.b.y } };
  for (const side of SIDES) movePusher(st.pushers[side], side, side === 'b' && st.mode === 'bol' ? s.bolSpeed : s.pusherMax, STEP);
  const to = { a: { x: st.pushers.a.x, y: st.pushers.a.y }, b: { x: st.pushers.b.x, y: st.pushers.b.y } };
  const pk = st.puck;
  capSpeed(pk, s.puckMax); // one top speed, whatever put the puck where it is
  let scored = null;
  for (let k = 1; k <= n && !scored; k++) {
    // the pushers part of the way, the puck part of the way, then the touches
    for (const side of SIDES) {
      st.pushers[side].x = from[side].x + ((to[side].x - from[side].x) * k) / n;
      st.pushers[side].y = from[side].y + ((to[side].y - from[side].y) * k) / n;
    }
    pk.x += pk.vx * dt;
    pk.y += pk.vy * dt;
    for (const side of SIDES) hitPusher(st, side, ev);
    scored = walls(st, ev);
  }
  const f = Math.exp(-s.friction * STEP);
  pk.vx *= f;
  pk.vy *= f;
  if (Math.hypot(pk.vx, pk.vy) < STILL && !scored) {
    pk.vx = 0;
    pk.vy = 0;
  }
  // a puck pinched against a wall by a pusher: the pusher gives way, the puck stays on the table
  const held = { a: 0, b: 0 };
  for (const side of SIDES) {
    const p = st.pushers[side];
    const d = Math.hypot(pk.x - p.x, pk.y - p.y);
    if (d < PUSHER_R + R - 0.5 && d > 1e-6) {
      const back = clampPusher(side, pk.x + ((p.x - pk.x) / d) * (PUSHER_R + R), pk.y + ((p.y - pk.y) / d) * (PUSHER_R + R));
      p.x = back.x;
      p.y = back.y;
      // the speeds by age (a smaller puck): a pusher at the edge of its half cannot give way all the way, so the puck
      // steps out the rest, where the table has room for it (else it is held, and slips out below)
      if (R < PUCK_R) {
        const e = Math.hypot(pk.x - p.x, pk.y - p.y);
        if (e < PUSHER_R + R && e > 1e-6) {
          const nx = p.x + ((pk.x - p.x) / e) * (PUSHER_R + R);
          const ny = p.y + ((pk.y - p.y) / e) * (PUSHER_R + R);
          const c = cornerOf(nx, ny);
          const room = nx >= R && nx <= W - R && ny >= R && ny <= H - R && (!c || Math.hypot(nx - c[0], ny - c[1]) <= CORNER_R - R);
          if (room) (pk.x = nx), (pk.y = ny);
        }
      }
      // held against a wall: it slips out along the wall, towards the middle (never stuck under a pusher)
      const atWall = pk.x <= R + 1 || pk.x >= W - R - 1 || pk.y <= R + 1 || pk.y >= H - R - 1;
      if (atWall && Math.hypot(pk.x - p.x, pk.y - p.y) < PUSHER_R + R + 2) {
        const sx = Math.sign(W / 2 - pk.x) || 1;
        const sy = Math.sign(MIDLINE - pk.y) || 1;
        if (pk.x <= R + 1 || pk.x >= W - R - 1) pk.vy = sy * SLIP;
        if (pk.y <= R + 1 || pk.y >= H - R - 1) pk.vx = sx * SLIP;
      }
    }
    // the speeds by age ('glijhockey-snel'): a smaller puck fits between a pusher and a rounded corner, so a puck held
    // against a corner slips out along it too, towards the middle line (never rattling there for good). Only a held
    // puck: slow, or touching that pusher on the corner for HELD steps in a row (rattling); a puck just struck out of
    // the corner keeps its speed
    const c = R < PUCK_R && Math.hypot(pk.x - p.x, pk.y - p.y) < PUSHER_R + R + 2 ? cornerOf(pk.x, pk.y) : null;
    const onCorner = !!c && Math.hypot(pk.x - c[0], pk.y - c[1]) >= CORNER_R - R - 1;
    held[side] = onCorner ? (st.held?.[side] || 0) + 1 : 0;
    if (onCorner && (Math.hypot(pk.vx, pk.vy) <= SLIP * 2 || held[side] >= HELD)) {
      const dx = pk.x - c[0];
      const dy = pk.y - c[1];
      const d = Math.hypot(dx, dy) || 1;
      // along the corner (its tangent), the way that goes to the middle line
      const k = (dx / d) * Math.sign(MIDLINE - pk.y) >= 0 ? 1 : -1;
      pk.vx = (-dy / d) * k * SLIP;
      pk.vy = (dx / d) * k * SLIP;
    }
  }
  if (R < PUCK_R) st.held = held;
  if (scored) {
    st.score[scored]++;
    st.last = scored;
    ev.push({ kind: 'goal', side: scored });
    if (st.score[scored] >= st.to) {
      st.phase = 'done';
      ev.push({ kind: 'end', winner: scored });
    } else {
      st.phase = 'goal';
      st.wait = GOAL_PAUSE;
    }
    pk.vx = 0;
    pk.vy = 0;
  }
  return ev;
}

// ---------- the screen ----------

/**
 * The table as big as fits in a box of cw x ch CSS px, with its frame (BAND units on every side, where the goal dots
 * are): upright (rot 0, `a` at the bottom) or on its side (rot 90, `a` at the left, `b` at the right), whichever is
 * bigger. { rot, s (px per unit), x, y (the playing field's corner in the box) }.
 */
export function fitTable(cw, ch) {
  const tw = W + BAND * 2;
  const th = H + BAND * 2;
  const s0 = Math.min(cw / tw, ch / th);
  const s90 = Math.min(cw / th, ch / tw);
  const rot = s90 > s0 ? 90 : 0;
  const s = Math.max(0, rot ? s90 : s0);
  const w = rot ? H * s : W * s;
  const h = rot ? W * s : H * s;
  return { rot, s, w, h, x: (cw - w) / 2, y: (ch - h) / 2 };
}

/** A point on the screen (px from the box's corner) in table units. */
export function toTable(fit, px, py) {
  const u = (px - fit.x) / fit.s;
  const v = (py - fit.y) / fit.s;
  return fit.rot ? { x: v, y: H - u } : { x: u, y: v };
}

/** A point of the table on the screen (px from the box's corner). */
export function toScreen(fit, x, y) {
  return fit.rot ? { x: fit.x + (H - y) * fit.s, y: fit.y + x * fit.s } : { x: fit.x + x * fit.s, y: fit.y + y * fit.s };
}

// The keys (two players on one laptop): W A S D for side a, the arrows for side b (against Bol both move a). A key
// moves the pusher the way it points on the screen, whichever way the table lies.
export const KEYS = Object.freeze({
  w: ['a', 0, -1], a: ['a', -1, 0], s: ['a', 0, 1], d: ['a', 1, 0],
  ArrowUp: ['b', 0, -1], ArrowLeft: ['b', -1, 0], ArrowDown: ['b', 0, 1], ArrowRight: ['b', 1, 0],
});

/** A screen direction (dx, dy) as a table direction. */
export const screenDir = (fit, dx, dy) => (fit.rot ? { x: dy, y: -dx } : { x: dx, y: dy });
