// Glijhockey (Glide Hockey): the physics (fair, simple, never through a pusher, one top speed that never grows),
// the goals and the end, Bol's gentleness (the threshold of the design: a child who holds the pusher in front of the
// goal and pushes now and then wins 3 in 4 or more), the table on the screen both ways, the free part, the strings.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { W, H, MIDLINE, PUCK_R, PUSHER_R, CORNER_R, STEP, SPEEDS, SPEED_IDS, SNEL_SPEEDS, SNEL_SPEED_IDS, SPEED_AGES, speedParams, puckR, MODES, TARGETS, KEYS, GOAL_PAUSE, cleanChoice, newMatch, step, setTarget, clampPusher, halfOf, homeOf, substeps, fitTable, toTable, toScreen, screenDir, rng } from '../web/games/glijhockey/rules.js';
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

function play(choice, seed, limit = 900, opts) {
  const st = newMatch(choice, seed, opts);
  const r = rng(seed * 7919);
  const kids = [child('a', rng(seed * 31 + 5))];
  // two children together: the second one pushes now and then but does not keep goal (two perfect goalies would
  // only ever pass the puck back and forth, which is a fine game but never ends in a test)
  if (st.mode === 'samen') kids.push(child('b', rng(seed * 17 + 3), false));
  let top = 0;
  let bolTop = 0;
  while (st.phase !== 'done' && st.time < limit) {
    for (const k of kids) k(st);
    for (const e of step(st, r)) if (e.kind === 'hit' && e.side === 'b' && st.mode === 'bol') bolTop = Math.max(bolTop, e.v);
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

// ---------- the speeds by age (release flag 'glijhockey-snel'; Mark's chat of 24 Dec 2026: "hockey op bazibo moet ook een
// snellere versie hebben. nu on de leeftijd 6-8+ is het te langzaam. misschien mogelijkheid iets kleinere pucks?") ----------

const SNEL = { snel: true };

test('speeds by age: Rustig 3-5 exactly as before, Wat sneller 6-7 quicker, Snel 8-10 a small fast puck; off: as before', () => {
  assert.deepEqual(SNEL_SPEED_IDS, ['calm', 'fast', 'snel']);
  assert.deepEqual(SPEED_AGES, { calm: '3-5', fast: '6-7', snel: '8-10' });
  // off: the two speeds of before, their numbers untouched; a remembered Snel plays Wat sneller
  assert.deepEqual(SPEED_IDS, ['calm', 'fast']);
  for (const id of SPEED_IDS) assert.equal(speedParams(id), SPEEDS[id]);
  assert.equal(speedParams('snel'), SPEEDS.calm);
  assert.equal(cleanChoice({ speed: 'snel' }).speed, 'fast');
  assert.equal(cleanChoice({ speed: 'snel' }, true).speed, 'snel');
  assert.equal(newMatch({ speed: 'snel' }, 1).speed, 'fast');
  assert.equal(newMatch({ speed: 'snel' }, 1, SNEL).speed, 'snel');
  // Rustig is the very same object: 3-5 plays exactly as before
  assert.equal(SNEL_SPEEDS.calm, SPEEDS.calm);
  const [x, y] = [SNEL_SPEEDS.fast, SNEL_SPEEDS.snel];
  assert.ok(SPEEDS.calm.puckMax < SPEEDS.fast.puckMax && SPEEDS.fast.puckMax < x.puckMax && x.puckMax < y.puckMax, 'faster with each age, and 6-7 faster than before');
  assert.ok(SPEEDS.fast.friction > x.friction && x.friction > y.friction, 'glides further');
  assert.ok(SPEEDS.fast.bolSpeed < x.bolSpeed && x.bolSpeed < y.bolSpeed, 'a quicker Bol');
  assert.ok(PUCK_R > x.puckR && x.puckR > y.puckR && y.puckR >= 20, 'a slightly smaller puck, never tiny');
  assert.equal(SPEEDS.calm.puckR, PUCK_R);
  assert.equal(SPEEDS.fast.puckR, PUCK_R);
  assert.ok(y.goalW >= 240, 'goals still wide enough');
  assert.equal(puckR(newMatch({ speed: 'snel' }, 1, SNEL)), y.puckR);
  // the pushers stay the same size for every age (kid-sized, 64 px or more on a phone)
  assert.ok(PUSHER_R * 2 * fitTable(390, 844).s >= 64);
});

test('speeds by age: Rustig with the flag on plays move for move as with it off', () => {
  for (const mode of MODES) {
    for (let seed = 1; seed <= 6; seed++) {
      const runs = [undefined, SNEL].map((opts) => {
        const { st } = play({ mode, speed: 'calm', to: 3 }, seed, 300, opts);
        return JSON.stringify({ score: st.score, puck: st.puck, pushers: st.pushers, time: st.time, hits: st.hits });
      });
      assert.equal(runs[0], runs[1], `${mode} ${seed}`);
    }
  }
});

test('speeds by age: the free part is the same (Rustig); Wat sneller and Snel are in the full version', () => {
  assert.equal(meta.isLocked({ speed: 'calm' }, false), false);
  assert.equal(meta.isLocked({ speed: 'fast' }, false), true);
  assert.equal(meta.isLocked({ speed: 'snel' }, false), true);
  assert.equal(meta.isLocked({ speed: 'snel' }, true), false);
});

test('speeds by age: never through a pusher at the top speeds, with the smaller pucks', () => {
  for (const speed of SNEL_SPEED_IDS) {
    const s = SNEL_SPEEDS[speed];
    const n = substeps(speed, true);
    assert.ok(((s.puckMax + s.pusherMax) * STEP) / n < s.puckR / 2, `${speed}: ${n} substeps`);
    for (let off = -70; off <= 70; off += 5) {
      const st = newMatch({ speed }, 1, SNEL);
      st.pushers.a.x = st.pushers.a.tx = W / 2 + off;
      st.pushers.a.y = H - 300;
      st.pushers.a.ty = MIDLINE + PUSHER_R;
      st.puck = { x: W / 2, y: MIDLINE + 40, vx: 0, vy: s.puckMax };
      let met = false;
      for (let i = 0; i < 60; i++) {
        const ev = step(st, rng(1));
        if (ev.some((e) => e.kind === 'hit' && e.side === 'a')) met = true;
        const d = Math.hypot(st.puck.x - st.pushers.a.x, st.puck.y - st.pushers.a.y);
        assert.ok(d >= PUSHER_R + s.puckR - 0.5, `${speed} ${off}: overlap ${d}`);
        if (met) break;
      }
      // (a glancing touch at the very edge may send the puck on, past the pusher: that is round it, not through it)
      if (Math.abs(off) < (PUSHER_R + s.puckR) * 0.85) {
        assert.ok(met && st.puck.vy < 0 && st.puck.y < st.pushers.a.y, `${speed} ${off}: the puck went through`);
      }
    }
  }
});

/** A wild finger, sampled once a screen frame: big jumps across its half, swipes through the puck. */
function wildFinger(side, r) {
  return (st) => {
    const pk = st.puck;
    if (r() < 0.5) setTarget(st, side, pk.x + (r() * 2 - 1) * 60, pk.y + (side === 'a' ? 1 : -1) * (r() * 2 - 1) * 60);
    else setTarget(st, side, r() * W, side === 'a' ? MIDLINE + r() * MIDLINE : r() * MIDLINE);
  };
}

test('speeds by age: at 60 and at 30 frames a second, fingers jumping and the puck at top speed, nothing tunnels', () => {
  // the physics runs in fixed steps whatever the frame rate; a slow phone only gets its fingers less often
  for (const fps of [60, 30]) {
    const per = Math.round(1 / STEP / fps);
    for (const speed of SNEL_SPEED_IDS) {
      const s = SNEL_SPEEDS[speed];
      const R = s.puckR;
      for (let seed = 1; seed <= 12; seed++) {
        const r = rng(seed * 101 + fps);
        const st = newMatch({ mode: 'samen', speed, to: 7 }, seed, SNEL);
        const fingers = [wildFinger('a', r), wildFinger('b', r)];
        for (let frame = 0; frame < fps * 40 && st.phase !== 'done'; frame++) {
          for (const f of fingers) f(st);
          if (frame % (fps * 2) === 0 && st.phase === 'play') {
            // a hard shot now and then, straight at a pusher
            const p = st.pushers[r() < 0.5 ? 'a' : 'b'];
            const d = Math.hypot(p.x - st.puck.x, p.y - st.puck.y) || 1;
            st.puck.vx = ((p.x - st.puck.x) / d) * s.puckMax;
            st.puck.vy = ((p.y - st.puck.y) / d) * s.puckMax;
          }
          for (let k = 0; k < per; k++) {
            // (a serve puts the puck back in the middle, wherever the pushers are: the next step pushes them apart)
            if (step(st, r).some((e) => e.kind === 'serve') || st.phase !== 'play') continue;
            const pk = st.puck;
            const where = `${fps} fps ${speed} ${seed} frame ${frame}`;
            for (const side of SIDES_OF) {
              const p = st.pushers[side];
              // (held against a wall or a corner by a pusher at the edge of its half, which cannot give way further, the puck
              // may sit in it by a few units for a moment, as in Rustig before: never a fifth of its radius, and it slips out)
              assert.ok(Math.hypot(pk.x - p.x, pk.y - p.y) >= PUSHER_R + R - R / 5, `${where}: in ${side}'s pusher`);
            }
            assert.ok(pk.x >= R - 1e-6 && pk.x <= W - R + 1e-6, `${where}: through a side wall ${pk.x}`);
            const mouth = Math.abs(pk.x - W / 2) < s.goalW / 2;
            if (!mouth) assert.ok(pk.y >= R - 1e-6 && pk.y <= H - R + 1e-6, `${where}: through an end ${pk.y}`);
            // (a puck slipping out from under a pusher along a wall may be a hair over for one step; each step starts capped)
            assert.ok(Math.hypot(pk.vx, pk.vy) <= s.puckMax * 1.02, `${where}: faster than its top speed: ${Math.hypot(pk.vx, pk.vy)}`);
          }
        }
      }
    }
  }
});
const SIDES_OF = ['a', 'b'];

test('speeds by age: Bol stays gentle (the child of the design wins 3 in 4 or more), still scores, never smashes', () => {
  for (const speed of ['fast', 'snel']) {
    let wins = 0;
    let bolGoals = 0;
    const N = 80;
    const s = SNEL_SPEEDS[speed];
    for (let seed = 1; seed <= N; seed++) {
      const { st, top, bolTop } = play({ mode: 'bol', speed, to: 5 }, seed, 900, SNEL);
      assert.equal(st.phase, 'done', `${speed} ${seed}: the match did not end`);
      assert.ok(top <= s.puckMax + 1e-6);
      assert.ok(bolTop <= s.bolHitMax + 1e-6, `${speed} ${seed}: Bol hit at ${bolTop}`);
      if (st.score.a > st.score.b) wins++;
      bolGoals += st.score.b;
    }
    console.log(`glijhockey by age ${speed} (${SPEED_AGES[speed]}): the child of the design won ${wins} of ${N} to 5 against Bol; Bol scored ${bolGoals}`);
    assert.ok(wins >= N * 0.75, `${speed}: ${wins}/${N}`);
    assert.ok(bolGoals >= N / 2, `${speed}: Bol scores now and then (${bolGoals})`);
  }
});

test('speeds by age: Bol gets the smaller puck out of every corner, a puck held in a rounded corner slips out, matches of two end', () => {
  for (const speed of ['fast', 'snel']) {
    const R = SNEL_SPEEDS[speed].puckR;
    const arc = (cx, cy, ax, ay) => [cx + ax * (CORNER_R - R), cy + ay * (CORNER_R - R)];
    for (const [x, y] of [[R, R], [W - R, R], [R, MIDLINE - R], [W - R, MIDLINE - R], [W / 2, R + 2], arc(CORNER_R, CORNER_R, -0.28, -0.96), arc(W - CORNER_R, CORNER_R, 0.28, -0.96), arc(CORNER_R, CORNER_R, -0.7, -0.7)]) {
      const st = newMatch({ mode: 'bol', speed }, 4, SNEL);
      st.puck = { x, y, vx: 0, vy: 0 };
      setTarget(st, 'a', W / 2, H - 140);
      let out = false;
      for (let i = 0; i < 120 * 8 && !out; i++) {
        step(st, rng(9));
        out = st.puck.y > MIDLINE || st.phase !== 'play';
      }
      assert.ok(out, `${speed}: stuck at ${x.toFixed(0)},${y.toFixed(0)}`);
    }
    for (let seed = 1; seed <= 20; seed++) assert.equal(play({ mode: 'samen', speed, to: 5 }, seed, 900, SNEL).st.phase, 'done', `${speed} samen ${seed}`);
  }
});

test('speeds by age: the Snel picture is our own (a small puck, no ids or text); a transfer keeps Snel', () => {
  const svg = speedArt('snel');
  assert.doesNotMatch(svg, /\bid=|url\(#|<use|style=|<text/);
  assert.match(svg, /aria-hidden="true"/);
  assert.notEqual(svg, speedArt('fast'));
  assert.equal(speedArt('calm'), speedArt('x'), 'Rustig as before');
  const out = sanitizePayload(JSON.parse('{"games":{"glijhockey":{"lastSpeed":"snel"}}}'));
  assert.equal(out.games.glijhockey.lastSpeed, 'snel');
});

test('speeds by age: a hard strike on a cornered puck leaves fast (the corner slip is only for a held puck)', () => {
  // review of #559: the slip along a rounded corner took the speed of every shot out of a corner (160)
  for (const speed of ['fast', 'snel']) {
    const s = SNEL_SPEEDS[speed];
    for (const [cx, cy, side] of [[CORNER_R, H - CORNER_R, 'a'], [W - CORNER_R, H - CORNER_R, 'a'], [CORNER_R, CORNER_R, 'b'], [W - CORNER_R, CORNER_R, 'b']]) {
      for (const ang of [0, 30, 60, -30, -60]) {
        const st = newMatch({ mode: 'samen', speed, to: 7 }, 1, SNEL);
        const R = puckR(st);
        const ox = Math.sign(cx - W / 2);
        const oy = Math.sign(cy - MIDLINE);
        const px = cx + ox * (CORNER_R - R) * Math.SQRT1_2;
        const py = cy + oy * (CORNER_R - R) * Math.SQRT1_2;
        st.puck = { x: px, y: py, vx: 0, vy: 0 };
        // the pusher comes from the table's side, turned by `ang`, and strikes through the puck
        const dir = Math.atan2(cy - py, cx - px) + (ang * Math.PI) / 180;
        const from = clampPusher(side, px + Math.cos(dir) * 200, py + Math.sin(dir) * 200);
        Object.assign(st.pushers[side], { x: from.x, y: from.y });
        const other = side === 'a' ? 'b' : 'a';
        setTarget(st, other, W / 2, other === 'a' ? H - 140 : 140);
        let hit = -1;
        let top = 0;
        for (let i = 0; i < 90; i++) {
          if (hit < 0) setTarget(st, side, px - Math.cos(dir) * 60, py - Math.sin(dir) * 60);
          else setTarget(st, side, from.x, from.y);
          if (step(st, rng(1)).some((e) => e.kind === 'hit' && e.side === side) && hit < 0) hit = i;
          top = Math.max(top, Math.hypot(st.puck.vx, st.puck.vy));
        }
        assert.ok(hit >= 0, `${speed} ${cx},${cy} ${ang}: no strike`);
        assert.ok(top > s.puckMax * 0.5, `${speed} corner ${cx},${cy} at ${ang}°: the puck left at ${top.toFixed(0)}`);
      }
    }
  }
});

test('speeds by age: Bol never keeps the small puck in a corner (it backs off), every match ends', () => {
  // re-review of #561: in Snel, seed 191, Bol pinned the puck in its own corner for good (the child cannot reach it)
  for (const speed of ['fast', 'snel']) {
    for (const seed of [191, ...Array.from({ length: 30 }, (_, i) => 170 + i)]) {
      const st = newMatch({ mode: 'bol', speed, to: 7 }, seed, SNEL);
      const rand = rng(seed);
      const fr = rng(seed * 7 + 3);
      let tx = 300;
      let ty = 850;
      let run = 0;
      let worst = 0;
      for (let i = 0; i < 120 * 300 && st.phase !== 'done'; i++) {
        // a child moving about its half, mostly after the puck
        if (i % 6 === 0) {
          const pk = st.puck;
          if (fr() < 0.7) [tx, ty] = [pk.x + (fr() - 0.5) * 80, pk.y + (fr() - 0.3) * 80];
          else [tx, ty] = [fr() * W, MIDLINE + fr() * MIDLINE];
        }
        setTarget(st, 'a', tx, ty);
        step(st, rand);
        const pk = st.puck;
        run = st.phase === 'play' && (pk.x < CORNER_R || pk.x > W - CORNER_R) && (pk.y < CORNER_R || pk.y > H - CORNER_R) ? run + 1 : 0;
        worst = Math.max(worst, run);
      }
      assert.equal(st.phase, 'done', `${speed} ${seed}: the match did not end`);
      assert.ok(worst < 120 * 2, `${speed} ${seed}: the puck stayed ${(worst / 120).toFixed(1)} s in a corner`);
    }
  }
});
