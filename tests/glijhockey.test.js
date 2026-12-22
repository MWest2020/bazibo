// Glijhockey (Glide Hockey): the physics (fair, simple, never through a pusher, one top speed that never grows),
// the goals and the end, Bol's gentleness (the threshold of the design: a child who holds the pusher in front of the
// goal and pushes now and then wins 3 in 4 or more), the table on the screen both ways, the free part, the strings.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { W, H, MIDLINE, PUCK_R, PUSHER_R, CORNER_R, STEP, SPEEDS, SPEED_IDS, MODES, TARGETS, KEYS, GOAL_PAUSE, cleanChoice, newMatch, step, setTarget, clampPusher, halfOf, homeOf, substeps, fitTable, toTable, toScreen, screenDir, rng } from '../web/games/glijhockey/rules.js';
import { tileSvg, modeArt, speedArt, toArt, dotsRowSvg, howSvg, smallTableSvg } from '../web/games/glijhockey/art.js';
import { meta } from '../web/games/glijhockey/meta.js';
import { sanitizePayload } from '../web/js/transfer.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/glijhockey/strings.js';

const LANGS = ['nl', 'en', 'de', 'fr', 'es', 'cs', 'sv', 'tr'];

/** The child of the design: holds the pusher in front of the goal, following the puck, and pushes now and then. */
function child(side, r, goalie = true) {
  let pushing = 0;
  let next = 0;
  let off = 0;
  const dir = side === 'a' ? 1 : -1;
  return (st) => {
    const pk = st.puck;
    next -= STEP;
    if (pushing > 0) {
      pushing -= STEP;
      setTarget(st, side, pk.x + off, pk.y - 30 * dir);
      return;
    }
    if (next <= 0) {
      next = 1.2;
      if (halfOf(pk.y) === side && r() < 0.5) {
        pushing = 0.45;
        off = (r() * 2 - 1) * 45;
      }
    }
    setTarget(st, side, goalie ? pk.x : homeOf(side).x, side === 'a' ? H - 140 : 140);
  };
}

function play(choice, seed, limit = 900) {
  const st = newMatch(choice, seed);
  const r = rng(seed * 7919);
  const kids = [child('a', rng(seed * 31 + 5))];
  // two children together: the second one pushes now and then but does not keep goal (two perfect goalies would
  // only ever pass the puck back and forth, which is a fine game but never ends in a test)
  if (st.mode === 'samen') kids.push(child('b', rng(seed * 17 + 3), false));
  let top = 0;
  let bolTop = 0;
  while (st.phase !== 'done' && st.time < limit) {
    for (const k of kids) k(st);
    for (const e of step(st, r)) if (e.kind === 'hit' && e.side === 'b') bolTop = Math.max(bolTop, e.v);
    top = Math.max(top, Math.hypot(st.puck.vx, st.puck.vy));
  }
  return { st, top, bolTop };
}

test('the choices: together or against Bol, Rustig or Wat sneller, to 3, 5 or 7; calm and to 5 by default', () => {
  assert.deepEqual(MODES, ['samen', 'bol']);
  assert.deepEqual(SPEED_IDS, ['calm', 'fast']);
  assert.deepEqual(TARGETS, [3, 5, 7]);
  assert.deepEqual(cleanChoice({}), { mode: 'samen', speed: 'calm', to: 5 });
  assert.deepEqual(cleanChoice({ mode: 'x', speed: 'turbo', to: 99 }), { mode: 'samen', speed: 'calm', to: 5 });
  assert.deepEqual(cleanChoice({ mode: 'bol', speed: 'fast', to: 7 }), { mode: 'bol', speed: 'fast', to: 7 });
  // Rustig is the calm one: a slower puck, wider goals, a slower Bol
  assert.ok(SPEEDS.calm.puckMax < SPEEDS.fast.puckMax);
  assert.ok(SPEEDS.calm.goalW > SPEEDS.fast.goalW);
  assert.ok(SPEEDS.calm.bolSpeed < SPEEDS.fast.bolSpeed);
});

test('the free part: Rustig to 3 and to 5, together and against Bol; Wat sneller and to 7 in the full version', () => {
  assert.equal(meta.id, 'glijhockey');
  assert.equal(meta.group, 'action');
  for (const mode of MODES) assert.equal(meta.isLocked({ mode, speed: 'calm', to: 5 }, false), false);
  assert.equal(meta.isLocked({ to: 3 }, false), false);
  assert.equal(meta.isLocked({ speed: 'fast' }, false), true);
  assert.equal(meta.isLocked({ to: 7 }, false), true);
  assert.equal(meta.isLocked({ speed: 'fast', to: 7 }, true), false);
});

test('each pusher stays on the table and in its own half; a finger past the line stops it at the line', () => {
  for (const [x, y] of [[-100, -100], [W + 50, H + 50], [W / 2, MIDLINE], [W / 2, 0], [W / 2, H], [NaN, NaN]]) {
    const a = clampPusher('a', x, y);
    const b = clampPusher('b', x, y);
    assert.ok(a.x >= PUSHER_R && a.x <= W - PUSHER_R && a.y >= MIDLINE + PUSHER_R && a.y <= H - PUSHER_R, `a ${x},${y}`);
    assert.ok(b.x >= PUSHER_R && b.x <= W - PUSHER_R && b.y >= PUSHER_R && b.y <= MIDLINE - PUSHER_R, `b ${x},${y}`);
  }
  assert.equal(halfOf(MIDLINE + 1), 'a');
  assert.equal(halfOf(MIDLINE - 1), 'b');
  const st = newMatch({ mode: 'samen' }, 3);
  setTarget(st, 'a', 100, 100); // dragged far into the other half
  for (let i = 0; i < 240; i++) step(st, rng(1));
  assert.equal(st.pushers.a.y, MIDLINE + PUSHER_R);
  assert.ok(Math.abs(st.pushers.a.x - 100) < 1);
});

test('a pusher follows its finger at a capped speed, the same on every screen (fixed steps)', () => {
  for (const speed of SPEED_IDS) {
    const st = newMatch({ speed }, 1);
    const y0 = st.pushers.a.y;
    setTarget(st, 'a', W / 2, MIDLINE + PUSHER_R);
    step(st, rng(1));
    assert.ok(Math.abs(y0 - st.pushers.a.y - SPEEDS[speed].pusherMax * STEP) < 1e-6, speed);
  }
});

test('a fast puck never passes through a pusher: substeps so short that they meet less than half a puck at a time', () => {
  for (const speed of SPEED_IDS) {
    const s = SPEEDS[speed];
    assert.ok(((s.puckMax + s.pusherMax) * STEP) / substeps(speed) < PUCK_R / 2, speed);
    // the puck at top speed straight at a pusher rushing at it, at many offsets: it always comes back off it
    for (let off = -70; off <= 70; off += 7) {
      const st = newMatch({ speed }, 1);
      st.pushers.a.x = st.pushers.a.tx = W / 2 + off;
      st.pushers.a.y = H - 300;
      st.pushers.a.ty = MIDLINE + PUSHER_R; // rushing up at the puck
      st.puck = { x: W / 2, y: MIDLINE + 40, vx: 0, vy: s.puckMax };
      let met = false;
      for (let i = 0; i < 60; i++) {
        const ev = step(st, rng(1));
        if (ev.some((e) => e.kind === 'hit' && e.side === 'a')) met = true;
        const d = Math.hypot(st.puck.x - st.pushers.a.x, st.puck.y - st.pushers.a.y);
        assert.ok(d >= PUSHER_R + PUCK_R - 0.5, `${speed} ${off}: overlap ${d}`);
        if (met) break;
      }
      if (Math.abs(off) < PUSHER_R + PUCK_R - 5) {
        assert.ok(met, `${speed} ${off}: no hit`);
        assert.ok(st.puck.vy < 0, `${speed} ${off}: the puck went on through`);
        assert.ok(st.puck.y < st.pushers.a.y, `${speed} ${off}: the puck is behind the pusher`);
      }
    }
  }
});

test('one top speed that never grows; friction slows a free puck; it bounces off the walls and the rounded corners', () => {
  for (const speed of SPEED_IDS) {
    const st = newMatch({ speed }, 2);
    st.puck = { x: 100, y: 300, vx: 3000, vy: -2000 };
    setTarget(st, 'b', W / 2, 40); // out of the way
    let last = Infinity;
    for (let i = 0; i < 600; i++) {
      step(st, rng(1));
      const v = Math.hypot(st.puck.vx, st.puck.vy);
      assert.ok(v <= SPEEDS[speed].puckMax + 1e-6 || i === 0, `${speed}: ${v}`);
      if (i > 0 && st.phase === 'play') assert.ok(v <= last + 1e-6, `${speed}: faster by itself at ${i}`);
      last = v;
      assert.ok(st.puck.x >= PUCK_R - 1e-6 && st.puck.x <= W - PUCK_R + 1e-6);
    }
    // nothing about a match makes it faster later: the same numbers at 0-0 and at 4-4
    const late = newMatch({ speed, to: 5 }, 2);
    late.score = { a: 4, b: 4 };
    assert.equal(SPEEDS[late.speed].puckMax, SPEEDS[speed].puckMax);
  }
  // a corner: the puck is never deeper in it than the rounded corner lets it
  const st = newMatch({}, 1);
  st.puck = { x: 40, y: 40, vx: -300, vy: -300 };
  step(st, rng(1));
  assert.ok(Math.hypot(st.puck.x - CORNER_R, st.puck.y - CORNER_R) <= CORNER_R - PUCK_R + 1e-6);
});

test('a goal: through the mouth it goes in and counts for the other side, the puck comes back slowly to the one who let it in', () => {
  const st = newMatch({ mode: 'samen', to: 3 }, 1);
  st.puck = { x: W / 2, y: 80, vx: 0, vy: -500 };
  let goal = null;
  for (let i = 0; i < 120 && !goal; i++) goal = step(st, rng(1)).find((e) => e.kind === 'goal');
  assert.deepEqual(goal, { kind: 'goal', side: 'a' });
  assert.deepEqual(st.score, { a: 1, b: 0 });
  assert.equal(st.phase, 'goal');
  let serve = null;
  let waited = 0;
  while (!serve) {
    serve = step(st, rng(1)).find((e) => e.kind === 'serve');
    waited += STEP;
  }
  assert.ok(Math.abs(waited - GOAL_PAUSE) < 2 * STEP);
  assert.deepEqual(serve, { kind: 'serve', to: 'b' });
  assert.equal(st.puck.y, MIDLINE);
  assert.ok(st.puck.vy < 0 && Math.abs(st.puck.vy) < 200, 'slowly, towards b');
  // left alone it stops in b's half
  setTarget(st, 'b', 40, 40);
  for (let i = 0; i < 1200; i++) step(st, rng(1));
  assert.equal(halfOf(st.puck.y), 'b');
  assert.equal(Math.hypot(st.puck.vx, st.puck.vy), 0);
  // outside the mouth it bounces off the end
  const b2 = newMatch({}, 1);
  b2.puck = { x: W / 2 - SPEEDS.calm.goalW / 2 - 20, y: 80, vx: 0, vy: -500 };
  for (let i = 0; i < 60; i++) step(b2, rng(1));
  assert.deepEqual(b2.score, { a: 0, b: 0 });
  assert.ok(b2.puck.vy > 0);
  // a slow puck in the mouth is taken in, never stuck half-way
  const b3 = newMatch({}, 1);
  b3.puck = { x: W / 2, y: PUCK_R - 5, vx: 0, vy: 0 };
  let g = false;
  for (let i = 0; i < 240 && !g; i++) g = step(b3, rng(1)).some((e) => e.kind === 'goal');
  assert.ok(g);
});

test('the match ends at its number, with one end; nothing moves after it', () => {
  const st = newMatch({ to: 3 }, 1);
  st.score = { a: 2, b: 1 };
  st.puck = { x: W / 2, y: 60, vx: 0, vy: -600 };
  const all = [];
  for (let i = 0; i < 200; i++) all.push(...step(st, rng(1)));
  assert.equal(st.phase, 'done');
  assert.deepEqual(st.score, { a: 3, b: 1 });
  assert.deepEqual(all.filter((e) => e.kind === 'end'), [{ kind: 'end', winner: 'a' }]);
  const before = JSON.stringify(st.puck);
  assert.deepEqual(step(st, rng(1)), []);
  assert.equal(JSON.stringify(st.puck), before);
});

test('Bol is gentle: the child of the design wins 3 in 4 or more, Bol still scores, it never smashes', () => {
  for (const speed of SPEED_IDS) {
    let wins = 0;
    let bolGoals = 0;
    const N = 80;
    for (let seed = 1; seed <= N; seed++) {
      const { st, top, bolTop } = play({ mode: 'bol', speed, to: 5 }, seed);
      assert.equal(st.phase, 'done', `${speed} ${seed}: the match did not end`);
      assert.ok(top <= SPEEDS[speed].puckMax + 1e-6);
      assert.ok(bolTop <= SPEEDS[speed].bolHitMax + 1e-6, `${speed} ${seed}: Bol hit at ${bolTop}`);
      if (st.score.a > st.score.b) wins++;
      bolGoals += st.score.b;
    }
    console.log(`glijhockey ${speed}: the child of the design won ${wins} of ${N} to 5 against Bol; Bol scored ${bolGoals}`);
    assert.ok(wins >= N * 0.75, `${speed}: ${wins}/${N}`);
    assert.ok(bolGoals >= N / 2, `${speed}: Bol scores now and then (${bolGoals})`);
  }
});

test('Bol gets a puck out of every corner of its half (never stuck), and every match of two children ends', () => {
  for (const [x, y] of [[PUCK_R, PUCK_R], [W - PUCK_R, PUCK_R], [PUCK_R, MIDLINE - PUCK_R], [W - PUCK_R, MIDLINE - PUCK_R], [W / 2, PUCK_R + 2]]) {
    const st = newMatch({ mode: 'bol' }, 4);
    st.puck = { x, y, vx: 0, vy: 0 };
    setTarget(st, 'a', W / 2, H - 140);
    let out = false;
    for (let i = 0; i < 120 * 8 && !out; i++) {
      step(st, rng(9));
      out = st.puck.y > MIDLINE || st.phase !== 'play';
    }
    assert.ok(out, `stuck at ${x},${y}`);
  }
  for (let seed = 1; seed <= 20; seed++) assert.equal(play({ mode: 'samen', to: 5 }, seed).st.phase, 'done', `samen ${seed}`);
});

test('the table on the screen: upright on a phone, on its side on a wide screen (a at the left); points map both ways', () => {
  const phone = fitTable(390, 844);
  const wide = fitTable(1180, 820);
  const tablet = fitTable(768, 1024);
  assert.equal(phone.rot, 0);
  assert.equal(tablet.rot, 0);
  assert.equal(wide.rot, 90);
  assert.ok(PUSHER_R * 2 * phone.s >= 64, `a pusher ${PUSHER_R * 2 * phone.s} px on a phone`);
  for (const f of [phone, wide, tablet]) {
    for (const [x, y] of [[0, 0], [W, H], [123, 456], [W / 2, MIDLINE]]) {
      const p = toScreen(f, x, y);
      const back = toTable(f, p.x, p.y);
      assert.ok(Math.abs(back.x - x) < 1e-9 && Math.abs(back.y - y) < 1e-9);
    }
  }
  const a = toScreen(wide, homeOf('a').x, homeOf('a').y);
  const b = toScreen(wide, homeOf('b').x, homeOf('b').y);
  assert.ok(a.x < b.x, 'a at the left');
  assert.ok(toScreen(phone, homeOf('a').x, homeOf('a').y).y > toScreen(phone, homeOf('b').x, homeOf('b').y).y, 'a at the bottom');
  // a key moves the pusher the way it points on the screen, both ways the table lies
  for (const f of [phone, wide]) {
    const from = toScreen(f, 300, 700);
    const d = screenDir(f, 1, 0);
    const to = toScreen(f, 300 + d.x * 10, 700 + d.y * 10);
    assert.ok(to.x > from.x && Math.abs(to.y - from.y) < 1e-9, `rot ${f.rot}`);
  }
  assert.deepEqual(Object.keys(KEYS).sort(), ['ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'a', 'd', 's', 'w']);
});

test('the pictures: our own, no ids, url(#), use, style or text; the signs differ by shape, not colour alone', () => {
  for (const svg of [tileSvg(), smallTableSvg('bol'), modeArt('samen'), modeArt('bol'), speedArt('calm'), speedArt('fast'), toArt(3), toArt(5), toArt(7), dotsRowSvg('a', 2, 5), dotsRowSvg('b', 3, 5), howSvg('samen'), howSvg('bol')]) {
    assert.doesNotMatch(svg, /\bid=|url\(#|<use|style=|<text/);
    assert.match(svg, /aria-hidden="true"/);
  }
  assert.match(dotsRowSvg('a', 1, 3), /<circle/);
  assert.match(dotsRowSvg('b', 1, 3), /<rect/);
  const art = readFileSync(new URL('../web/games/glijhockey/art.js', import.meta.url), 'utf8') + readFileSync(new URL('../web/games/glijhockey/strings.js', import.meta.url), 'utf8');
  assert.doesNotMatch(art, /air ?hockey|airhockey|neon/i, 'our own name and look');
});

test('the strings: in eight languages, never "fout", "verloren" or a loser; "du", "tu", "tú"', () => {
  const T = allStrings();
  const keys = Object.keys(T.nl).filter((k) => k.startsWith('glijhockey.') || k === 'games.glijhockey');
  assert.ok(keys.length > 30);
  for (const lang of LANGS) {
    for (const k of keys) assert.ok(T[lang][k], `${lang} ${k}`);
    for (const k of keys) assert.doesNotMatch(T[lang][k], /\b(fout|verloren|verliezer|wrong|you lost|loser|falsch|Verlierer|perdant|Sie|vous|usted)\b/, `${lang} ${k}`);
  }
  for (const k of keys) assert.doesNotMatch(T.fr[k], / [?!:;]/, `fr ${k}: a non-breaking space before ? ! : ;`);
  // no case ending glued to a placeholder (Czech, Turkish)
  for (const lang of ['cs', 'tr']) for (const k of keys) assert.doesNotMatch(T[lang][k], /\}[\p{L}’']/u, `${lang} ${k}`);
});

test('a transfer keeps the menu choice and the how-to cards seen; nothing else is saved', () => {
  const out = sanitizePayload(JSON.parse('{"games":{"glijhockey":{"lastMode":"bol","lastSpeed":"fast","lastTo":7,"howSeen":{"samen":true,"bol":"x"}}}}'));
  assert.equal(out.games.glijhockey.lastMode, 'bol');
  assert.equal(out.games.glijhockey.lastSpeed, 'fast');
  assert.equal(out.games.glijhockey.lastTo, 7);
  assert.deepEqual(out.games.glijhockey.howSeen, { samen: true });
  const src = readFileSync(new URL('../web/games/glijhockey/glijhockey.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /recordStars|saveProgress|localStorage|fetch\(|XMLHttpRequest|setTimeout\(/, 'no stars, no storage of its own, no network, no clock');
});
