// Leren tekenen / Learn to draw (flag tekenles): the lessons as data (every path read and inside the page, 5 to 8
// steps, twenty drawings, six free), the path reader and helpers, the gentle check (never "wrong"), the words in
// every language, the pictures, the shell's wiring, the release flag 'test', and what is kept: only the child's own
// drawing in Tekenen's album, by the child's choice.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { LESSONS, LESSON_IDS, FREE_LESSONS, SAYS, lessonById, isFree } from '../web/games/tekenles/lessons.js';
import { SIZE, PATH_RE, parsePath, flatten, polyLength, resample, bounds, circle, ellipse, onEllipse, arc, line, shape, rbox, spiral, star, join, clip, mirror, capsule, ribbon } from '../web/games/tekenles/paths.js';
import { compare, judge, NEAR } from '../web/games/tekenles/check.js';
import { drawingsModule } from '../tools/gen-tekenles.mjs';
import { lessonSvg, tileSvg } from '../web/games/tekenles/art.js';
import { meta } from '../web/games/tekenles/meta.js';
import '../web/games/tekenles/strings.js';
import '../web/games/tekenen/strings.js';
import { t, setLang, LANGS, allStrings } from '../web/js/i18n.js';
import { RELEASE, released, resolveFlags } from '../web/js/release.js';
import { GAMES } from '../web/js/games.js';
import { LOADERS } from '../web/js/game-loaders.js';
import { backAction } from '../web/js/back.js';
import { PLAY_LINES } from '../web/js/voorlezen.js';

const DIR = new URL('../web/games/tekenles/', import.meta.url);
const read = (f) => readFileSync(new URL(f, DIR), 'utf8');
const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');

// ---------- the lessons ----------

test('twenty drawings with their own ids, 5 to 8 steps each, six free', () => {
  assert.equal(LESSONS.length, 20);
  assert.equal(new Set(LESSON_IDS).size, 20);
  assert.deepEqual(LESSONS.map((l) => l.id), [...LESSON_IDS], 'the drawings are ids.js\'s, in its order');
  for (const id of ['kind', 'panda', 'auto', 'kat', 'huis', 'vis']) assert.ok(LESSON_IDS.includes(id), `${id} (Mark's examples)`);
  assert.ok(!LESSON_IDS.includes('mannetje'), 'never a "little person" (Mark, 16 Dec 2026): the child is Kind');
  for (const l of LESSONS) {
    assert.match(l.id, /^[a-z]+$/, l.id);
    assert.ok(l.steps.length >= 5 && l.steps.length <= 8, `${l.id}: ${l.steps.length} steps`);
    assert.match(l.ink, /^#[0-9a-f]{6}$/, `${l.id}: its colour`);
    assert.equal(lessonById(l.id), l);
  }
  assert.equal(FREE_LESSONS, 6);
  assert.equal(meta.free, 6);
  assert.deepEqual(LESSON_IDS.filter(isFree), LESSON_IDS.slice(0, 6));
  for (const id of LESSON_IDS) {
    assert.equal(meta.isLocked(id, true), false, `${id}: open with the full version`);
    assert.equal(meta.isLocked(id, false), !LESSON_IDS.slice(0, 6).includes(id), id);
  }
  assert.equal(lessonById('draak'), null);
  assert.equal(isFree('draak'), false);
});

test('drawings.js is what tools/gen-tekenles.mjs writes from tools/tekenles-drawings.mjs (npm run tekenles)', () => {
  assert.equal(read('drawings.js'), drawingsModule(), 'run npm run tekenles (and npm run stamp)');
  // the app only reads it: nothing in the game works a line out (clip is for the drawings' source)
  for (const f of ['lessons.js', 'tekenles.js', 'art.js', 'meta.js']) assert.doesNotMatch(read(f), /\bclip\(|import[^\n]*tekenles-drawings/, f);
});

test('the drawings differ: no two the same lines, and not all in one colour', () => {
  assert.equal(new Set(LESSONS.map((l) => l.steps.map((s) => s.d).join('|'))).size, 20);
  assert.ok(new Set(LESSONS.map((l) => l.ink)).size >= 8);
});

test('every step: a path we read (absolute M L H V C Q Z only), inside the page with a margin, long enough to see', () => {
  for (const l of LESSONS) {
    for (const [i, s] of l.steps.entries()) {
      const at = `${l.id} step ${i + 1}`;
      assert.match(s.d, PATH_RE, at);
      assert.ok(s.d.startsWith('M'), `${at}: starts with M`);
      const pieces = parsePath(s.d);
      assert.ok(pieces?.length, `${at}: read`);
      const polys = flatten(s.d);
      const b = bounds(polys);
      assert.ok(b.x0 >= 4 && b.y0 >= 4 && b.x1 <= 96 && b.y1 <= 96, `${at}: inside 4..96 (${JSON.stringify(b)})`);
      const len = polys.reduce((n, p) => n + polyLength(p), 0);
      assert.ok(len >= 5, `${at}: ${len.toFixed(1)} units of line`);
      assert.ok(polys.length <= 8, `${at}: at most 8 pieces in one step`);
      assert.match(s.say, /^[a-zA-Z]+$/, `${at}: its words`);
    }
  }
});

test('the whole drawing stays inside the page and uses most of it (not a tiny drawing in a corner)', () => {
  for (const l of LESSONS) {
    const b = bounds(l.steps.flatMap((s) => flatten(s.d)));
    const w = b.x1 - b.x0;
    const h = b.y1 - b.y0;
    assert.ok(Math.max(w, h) >= 60 && Math.min(w, h) >= 30, `${l.id}: ${JSON.stringify(b)}`);
  }
});

test('the drawings as Mark asked: dogs have floppy ears (never a cat), cats pointy ones', () => {
  assert.ok(lessonById('hond').steps.some((s) => s.say === 'dogEars'));
  assert.ok(!lessonById('hond').steps.some((s) => s.say === 'catEars'));
  assert.ok(lessonById('kat').steps.some((s) => s.say === 'catEars'));
});

// The lines of a drawing meet, they never cross (Mark, 16 Dec 2026: "let wel op sommige (lelijke) overlap, zoals de
// oren van de hond en de lijnen van de auto, oren panda"): a part behind another (an ear behind a head) ends on the
// other's outline. Two lines may only cross where one of them ends (a T, a corner), or as a window's cross (two
// straight lines square across each other); no line crosses itself. A line that ends near another either touches it
// or stays clearly away (never a hair's breadth off: it looks like a slip), and parts that do not touch keep a
// line's width apart (else they run together in the menu's thick lines), unless both join a third (a mouth under a
// nose).
const JOIN = 0.9;
const APART = 3;
function crossing(a, b, c, d) {
  const r = [b[0] - a[0], b[1] - a[1]];
  const s = [d[0] - c[0], d[1] - c[1]];
  const den = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den;
  const u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
  if (t <= 1e-6 || t >= 1 - 1e-6 || u <= 1e-6 || u >= 1 - 1e-6) return null;
  return [a[0] + t * r[0], a[1] + t * r[1]];
}
function toSegment(p, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
const toPoly = (p, poly) => poly.slice(1).reduce((m, q, i) => Math.min(m, toSegment(p, poly[i], q)), Infinity);
const apart = (A, B) => Math.min(...A.map((p) => toPoly(p, B)), ...B.map((p) => toPoly(p, A)));
/** Two straight lines square across each other (a window's cross). */
function windowCross(A, B) {
  if (A.length !== 2 || B.length !== 2) return false;
  const u = [A[1][0] - A[0][0], A[1][1] - A[0][1]];
  const v = [B[1][0] - B[0][0], B[1][1] - B[0][1]];
  return Math.abs(u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v)) < 0.05;
}
/** What looks wrong in a drawing: lines that cross, line ends just off another line, parts that run together. */
function untidy(lesson) {
  const pieces = lesson.steps.flatMap((s, si) =>
    flatten(s.d).map((p, k) => {
      const closed = Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < 0.01;
      return { p, at: `step ${si + 1} piece ${k + 1}`, ends: closed ? [] : [p[0], p.at(-1)] };
    }),
  );
  const out = new Set();
  const gap = pieces.map((A) => pieces.map((B) => (A === B ? 0 : apart(A.p, B.p))));
  for (let i = 0; i < pieces.length; i++) {
    const A = pieces[i];
    for (let a = 1; a < A.p.length; a++) {
      for (let b = a + 2; b < A.p.length; b++) {
        if (!A.ends.length && a === 1 && b === A.p.length - 1) continue;
        if (crossing(A.p[a - 1], A.p[a], A.p[b - 1], A.p[b])) out.add(`${A.at} crosses itself`);
      }
    }
    for (let j = i + 1; j < pieces.length; j++) {
      const B = pieces[j];
      const ends = [...A.ends, ...B.ends];
      for (let a = 1; a < A.p.length; a++) {
        for (let b = 1; b < B.p.length; b++) {
          const x = crossing(A.p[a - 1], A.p[a], B.p[b - 1], B.p[b]);
          if (x && !ends.some((e) => Math.hypot(e[0] - x[0], e[1] - x[1]) < JOIN) && !windowCross(A.p, B.p)) out.add(`${A.at} crosses ${B.at}`);
        }
      }
      const g = gap[i][j];
      const both = pieces.some((_, k) => k !== i && k !== j && gap[i][k] <= 0.6 && gap[j][k] <= 0.6);
      if (g > 0.6 && g < APART && !both) out.add(`${A.at} runs into ${B.at} (${g.toFixed(1)} apart)`);
    }
  }
  for (const A of pieces) {
    for (const e of A.ends) {
      const near = Math.min(...pieces.filter((B) => B !== A).map((B) => toPoly(e, B.p)));
      if (near > 0.6 && near < 2.6) out.add(`${A.at} ends ${near.toFixed(1)} off a line`);
    }
  }
  return [...out];
}

test('every drawing is tidy: lines meet where they join, they never cross, no line ends just short of another, parts keep apart', () => {
  for (const l of LESSONS) assert.deepEqual(untidy(l), [], l.id);
});

test('untidy() sees a crossing and a slip (an ear through a head, a line stopping just short)', () => {
  const head = circle(50, 50, 20);
  assert.deepEqual(untidy({ steps: [{ d: head }, { d: clip(circle(32, 32, 9), head) }] }), [], 'an ear behind the head: tidy');
  assert.match(untidy({ steps: [{ d: head }, { d: circle(32, 32, 9) }] }).join(), /crosses/, 'an ear through the head');
  assert.match(untidy({ steps: [{ d: head }, { d: line([50, 28.5], [50, 10]) }] }).join(), /off a line/, 'a line 1.5 short of the head');
  assert.deepEqual(untidy({ steps: [{ d: head }, { d: line([50, 30], [50, 10]) }] }), [], 'a line from the head: tidy');
  assert.match(untidy({ steps: [{ d: head }, { d: circle(50, 50, 17.5) }] }).join(), /runs into/, 'a ring just inside the head');
  assert.match(untidy({ steps: [{ d: 'M10 10L40 40L40 10L10 40' }] }).join(), /crosses itself/, 'a line that crosses itself');
  assert.deepEqual(untidy({ steps: [{ d: join(shape([10, 10], [30, 10], [30, 30], [10, 30]), line([20, 10], [20, 30]), line([10, 20], [30, 20])) }] }), [], 'a window with its cross: tidy');
  assert.match(untidy({ steps: [{ d: join(line([10, 10], [30, 30]), line([10, 25], [30, 12])) }] }).join(), /crosses/, 'two lines across each other, not square');
});

// ---------- the path helpers and the reader ----------

test('paths.js: the helpers write paths the reader reads, at the right places', () => {
  const c = flatten(circle(50, 50, 10))[0];
  assert.deepEqual(c[0], [50, 40], 'a circle starts at its top');
  assert.ok(c[5][0] < 50, 'and goes to the left first');
  for (const p of c) assert.ok(Math.abs(Math.hypot(p[0] - 50, p[1] - 50) - 10) < 0.15, 'on the circle');
  assert.ok(Math.abs(polyLength(c) - 2 * Math.PI * 10) < 0.5);
  const e = bounds(flatten(ellipse(50, 40, 20, 10)));
  assert.ok(Math.abs(e.x0 - 30) < 0.1 && Math.abs(e.x1 - 70) < 0.1 && Math.abs(e.y0 - 30) < 0.1 && Math.abs(e.y1 - 50) < 0.1);
  const a = flatten(arc(50, 50, 10, 10, 0, 180))[0];
  assert.deepEqual(a[0], [60, 50]);
  assert.ok(Math.abs(a[a.length - 1][0] - 40) < 0.1 && Math.abs(a[a.length - 1][1] - 50) < 0.1);
  assert.ok(a.every(([, y]) => y >= 49.9), 'clockwise on the screen: through the bottom');
  assert.equal(line([1, 2], [3, 4]), 'M1 2L3 4');
  assert.equal(shape([1, 2], [3, 4], [5, 2]), 'M1 2L3 4L5 2Z');
  const sq = flatten(shape([10, 10], [20, 10], [20, 20], [10, 20]))[0];
  assert.deepEqual(sq[sq.length - 1], [10, 10], 'Z goes back to the start');
  assert.equal(flatten(join(circle(10, 10, 2), circle(20, 20, 2))).length, 2);
  assert.ok(parsePath(rbox(10, 10, 30, 20, 4)));
  assert.ok(parsePath(spiral(50, 50, 20, 3, 2)));
  assert.deepEqual(flatten('M0 0H10V5')[0], [[0, 0], [10, 0], [10, 5]]);
});

test('paths.js: a part behind another (clip), mirrored, sausages and bands, stars, tilted ellipses', () => {
  const head = circle(50, 50, 20);
  const ear = flatten(clip(circle(32, 32, 9), head));
  assert.equal(ear.length, 1, 'one piece: what shows of the ear');
  for (const end of [ear[0][0], ear[0].at(-1)]) assert.ok(Math.abs(Math.hypot(end[0] - 50, end[1] - 50) - 20) < 0.1, 'its ends on the head');
  assert.ok(ear[0].every(([x, y]) => Math.hypot(x - 50, y - 50) >= 19.9), 'nothing of it inside the head');
  assert.equal(clip(line([0, 50], [100, 50]), head, { keep: 'inside' }), 'M30 50L70 50', 'a line across the head, inside it');
  const away = flatten(clip(circle(10, 10, 3), head));
  assert.ok(away.length === 1 && Math.abs(polyLength(away[0]) - 2 * Math.PI * 3) < 0.3, 'away from it: all of it');
  assert.equal(clip(circle(50, 50, 5), head), '', 'all behind it: nothing');
  // a closed line that starts where it shows stays one piece
  assert.equal(flatten(clip(circle(66.5, 80, 4.5), circle(50, 73, 16))).length, 1);
  assert.equal(mirror('M10 20L30 40Q20 10 5 5Z'), 'M90 20L70 40Q80 10 95 5Z');
  assert.deepEqual(onEllipse(50, 50, 10, 20, 90), [50, 70]);
  const sausage = bounds(flatten(capsule([20, 50], [60, 50], 5)));
  assert.ok(Math.abs(sausage.x0 - 15) < 0.1 && Math.abs(sausage.x1 - 65) < 0.1 && Math.abs(sausage.y0 - 45) < 0.1 && Math.abs(sausage.y1 - 55) < 0.1);
  const band = flatten(ribbon([20, 20], [40, 20], [60, 20], [80, 20], 10, 6))[0];
  const bb = bounds([band]);
  assert.ok(Math.abs(bb.y0 - 15) < 0.2 && Math.abs(bb.y1 - 25) < 0.2 && Math.abs(bb.x1 - 83) < 0.2, JSON.stringify(bb));
  const st = flatten(star(50, 50, 10))[0];
  assert.equal(st.length, 11, 'ten corners and back');
  assert.deepEqual(st[0], [50, 40], 'the first point straight up');
  const tilted = bounds(flatten(ellipse(50, 50, 10, 4, 90)));
  assert.ok(Math.abs(tilted.y1 - tilted.y0 - 20) < 0.2 && Math.abs(tilted.x1 - tilted.x0 - 8) < 0.2, 'turned a quarter: tall, not wide');
});

test('paths.js: anything else is not read', () => {
  for (const bad of ['M0 0--L10 10', 'M0 0..L10 10', 'M0 0L10 10.5.5', '', null, 'm0 0l10 10', 'M0 0A5 5 0 0 1 10 10', 'L10 10', 'M0', 'M0 0L10', 'M0 0 <script>', 'M0 0L1e3 4']) assert.equal(parsePath(bad), null, String(bad));
  assert.deepEqual(flatten('nonsense'), []);
});

test('resample: points every unit along a line, both ends kept', () => {
  const r = resample([[0, 0], [10, 0]], 1);
  assert.equal(r.length, 11);
  assert.deepEqual(r[r.length - 1], [10, 0]);
  assert.deepEqual(resample([], 1), []);
  assert.deepEqual(resample([[3, 3]], 1), [[3, 3]]);
});

// ---------- the gentle check ----------

test('check: along the line is good, half of it is "more", elsewhere is "again"; no line yet is "none"', () => {
  const guide = flatten(circle(50, 50, 20));
  assert.equal(judge(guide, guide).say, 'good');
  assert.equal(judge(guide, []).say, 'none');
  assert.equal(judge(guide, [[]]).say, 'none');
  const half = guide.map((p) => p.slice(0, Math.floor(p.length * 0.45)));
  assert.equal(judge(guide, half).say, 'more');
  assert.ok(judge(guide, half).gaps[0], 'the place to go on from');
  const away = [[[5, 5], [5, 30], [30, 5]]];
  assert.equal(judge(guide, away).say, 'again');
  const tiny = [[[50, 30], [51, 30]]];
  assert.equal(judge(guide, tiny).say, 'again', 'a tiny bit is not yet the circle');
  // scribbling over the whole page covers the line, but most of it is elsewhere
  const scribble = [];
  for (let y = 5; y <= 95; y += 6) scribble.push([[5, y], [95, y]]);
  assert.equal(compare(guide, scribble).cover > 0.6, true);
  assert.notEqual(judge(guide, scribble).say, 'again', 'never sent back when the line is there');
});

test('check: a tap near one end of a short open line is not the line (the dot rule is for small closed pieces)', () => {
  for (const d of [line([40, 40], [60, 40]), line([63, 39], [63, 25], [70, 25], [70, 33]), line([38, 42], [24, 56])]) {
    const g = flatten(d);
    const tap = [[[g[0][0][0] + 1, g[0][0][1] + 1]]];
    assert.notEqual(judge(g, tap).say, 'good', d);
  }
  // a long scribble is thinned, never slow, and still judged
  const guide = flatten(circle(50, 50, 20));
  const huge = [];
  for (let k = 0; k < 400; k++) huge.push([[5 + (k % 90), 5], [5 + (k % 90), 95]]);
  const t0 = performance.now();
  judge(guide, huge);
  assert.ok(performance.now() - t0 < 500, 'a page of scribble is judged quickly');
});

test('check: with the dotted line off every line is good (nothing is compared), and a dot is an eye', () => {
  const guide = flatten(circle(50, 50, 20));
  assert.equal(judge(guide, [[[5, 5], [8, 8]]], { guided: false }).say, 'good');
  const eye = flatten(circle(40, 40, 2));
  assert.equal(judge(eye, [[[40.5, 40.2]]]).say, 'good', 'a tap where the eye goes');
  const eyes = flatten(join(circle(40, 40, 2), circle(60, 40, 2)));
  assert.equal(judge(eyes, [[[40, 40]]]).say, 'more', 'one eye of two');
  assert.equal(judge(eyes, [[[40, 40]], [[60, 40]]]).say, 'good');
  assert.ok(NEAR >= 5, "a child's line may be a few units off");
});

test('check.js and the strings never say "wrong": only kind words', () => {
  const src = read('check.js') + read('tekenles.js');
  assert.doesNotMatch(src, /'wrong'|'fout'|'bad'/);
  for (const lang of LANGS) {
    setLang(lang);
    for (const k of ['good', 'more', 'again', 'free']) {
      const s = t(`tekenles.say.${k}`);
      assert.doesNotMatch(s, /\b(fout|wrong|falsch|faux|incorrect|incorrecto|mal hecho)\b/i, `${lang} ${k}: ${s}`);
    }
  }
  setLang('nl');
});

// ---------- words ----------

test('every drawing has a name and every step its words, in every language; German du, French tu', () => {
  const T = allStrings();
  for (const lang of LANGS) {
    const L = T[lang];
    assert.ok(L, lang);
    for (const id of LESSON_IDS) assert.ok(L[`tekenles.l.${id}`], `${lang}: the name of ${id}`);
    for (const k of SAYS) assert.ok(L[`tekenles.do.${k}`], `${lang}: tekenles.do.${k}`);
    for (const k of Object.keys(L).filter((x) => x.startsWith('tekenles.do.'))) assert.ok(SAYS.includes(k.slice(12)), `${lang}: ${k} is used`);
  }
  for (const [k, v] of Object.entries(T.de).filter(([k]) => k.startsWith('tekenles.') || k === 'games.tekenles')) assert.doesNotMatch(v, /\bSie\b|\bIhr\b/, k);
  for (const [k, v] of Object.entries(T.fr).filter(([k]) => k.startsWith('tekenles.'))) assert.doesNotMatch(v, /\bvous\b/i, k);
  for (const [k, v] of Object.entries(T.es).filter(([k]) => k.startsWith('tekenles.'))) assert.doesNotMatch(v, /\busted\b/i, k);
  // a step says one thing to draw, short enough to hear and read
  for (const lang of LANGS) for (const k of SAYS) assert.ok(T[lang][`tekenles.do.${k}`].split(/\s+/).length <= 12, `${lang} ${k}`);
});

test('the kept card names Tekenen and its album as Tekenen itself does, in every language', () => {
  for (const lang of LANGS) {
    setLang(lang);
    const s = t('tekenles.keptText', { game: t('games.tekenen'), album: t('teken.mine') });
    assert.ok(s.includes(t('games.tekenen')) && s.includes(t('teken.mine')), `${lang}: ${s}`);
  }
  setLang('nl');
});

// ---------- pictures ----------

test('the pictures: SVG drawn in code, no ids, url(#), <use>, style attributes or text', () => {
  for (const svg of [tileSvg(), ...LESSON_IDS.map((id) => lessonSvg(id)), lessonSvg('kat', { upto: 2 })]) {
    assert.match(svg, /^<svg /);
    assert.doesNotMatch(svg, /\sid=|url\(#|<use|\sstyle=|<text/);
  }
  assert.equal((lessonSvg('kat', { upto: 2 }).match(/<path/g) || []).length, 2);
  assert.equal((lessonSvg('panda').match(/<path/g) || []).length, lessonById('panda').steps.length);
  assert.ok(lessonSvg('vis').includes(lessonById('vis').ink));
});

// ---------- the shell ----------

test('a game in Creatief, next to Tekenen, loaded on demand; its screens in index.html; the back button', () => {
  const g = GAMES.find((x) => x.id === 'tekenles');
  assert.ok(g, 'in GAMES');
  assert.equal(g.group, 'creative');
  assert.equal(GAMES.indexOf(g), GAMES.findIndex((x) => x.id === 'tekenen') + 1, 'right after Tekenen');
  assert.ok(LOADERS.tekenles);
  for (const id of ['screen-tekenles-menu', 'screen-tekenles', 'tekenles-menu', 'tekenles-menu-back', 'tekenles-back', 'tl-canvas', 'tl-over', 'tl-status', 'tl-cheer', 'tl-example', 'tl-palette', 'tl-undo', 'tl-guide', 'tl-grid', 'tl-pen', 'tl-fill', 'tl-next', 'tl-replay']) {
    assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, id);
  }
  assert.match(html, /<link rel="stylesheet" href="games\/tekenles\/tekenles\.css" media="print" data-app-styles>/);
  assert.match(read('tekenles.css'), /\.tl-page \{[^}]*touch-action: none;/);
  assert.equal(backAction({ screen: 'tekenles' }), 'tekenles-menu');
  assert.equal(backAction({ screen: 'tekenles-menu' }), 'home');
  assert.equal(backAction({ screen: 'tekenles', overlay: 'card' }), 'close');
  assert.equal(backAction({ screen: 'tekenles', overlay: 'busy' }), 'ignore');
  const main = readFileSync(new URL('../web/js/main.js', import.meta.url), 'utf8');
  assert.match(main, /else if \(action === 'tekenles-menu'\) games\.tekenles\.leave\(\);/);
  assert.match(main, /tekenles: games\.tekenles\.testHook\(\),/);
  assert.deepEqual(PLAY_LINES.tekenles, ['#tl-status', '#tl-cheer'], 'Voorlezen reads the step and the kind words');
});

test('release flag: tekenles is live (true, or false after a kill; as a preview it was off for players and in the apps)', () => {
  assert.ok([true, false, 'test'].includes(RELEASE.tekenles));
  if (RELEASE.tekenles === 'test') {
    assert.equal(released('tekenles'), false, 'not on bazibo.nl or in the apps');
    assert.equal(resolveFlags(RELEASE, false).tekenles, false);
    assert.equal(resolveFlags(RELEASE, true).tekenles, true, 'on the acceptance site and the PR previews');
  }
  const flags = readFileSync(new URL('../docs/reference/release-flags.md', import.meta.url), 'utf8');
  assert.match(flags, /`'tekenles'`/, 'release-flags.md says what it is');
});

// ---------- what is kept ----------

test('nothing about the child is kept or sent: only the drawing, in Tekenen\'s album, when the child keeps it', () => {
  const files = readdirSync(DIR).filter((f) => f.endsWith('.js'));
  for (const f of files) {
    const src = read(f);
    assert.doesNotMatch(src, /\b(fetch|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|indexedDB|document\.cookie|console\.log)\b/, f);
    assert.doesNotMatch(src, /\bimport\s*\(/, `${f}: no run-time imports`);
    assert.doesNotMatch(src, /speechSynthesis|SpeechSynthesisUtterance|new Audio\(/, `${f}: no voice of its own (Voorlezen is the shell's)`);
    assert.doesNotMatch(src, /setInterval|setTimeout\([^)]*\b(next|finish)\b/, `${f}: no clock moves the child on`);
  }
  const main = read('tekenles.js');
  const saves = [...main.matchAll(/saveGameOption\(\s*meta\.id,\s*'([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(saves)].sort(), ['grid', 'guide', 'howSeen'], 'only the how-to card seen and the two choices');
  assert.deepEqual([...main.matchAll(/saveDrawing\(([^,]+),/g)].map((m) => m[1]), ['TEKENEN'], 'a drawing only in Tekenen\'s album');
  assert.match(main, /const TEKENEN = 'tekenen';/);
  assert.match(main, /mayKeep\(\{ owned: owned\(\), count: store\.countDrawings\(TEKENEN\), saved: false \}\)/, "Tekenen's own limits");
  assert.match(main, /saveDrawing\(TEKENEN, id, text\)/);
  const keep = main.slice(main.indexOf('function keep()'), main.indexOf('function another()'));
  assert.match(keep, /offerUnlock/, 'a full album in the free version offers the full version');
  assert.match(keep, /isFreeOnly\(\)/, 'never an offer where nothing is sold');
});
