// Code (id `codeer`): the rules (running, the jump card, Herhaal, laying and taking away cards, stars, help), the
// pictures, the strings in every language, the wiring in the shell, and the calm rules (no clock, no red, no voice).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as R from '../web/games/codeer/rules.js';
import { meta } from '../web/games/codeer/meta.js';
import { tileSvg, setSvg, howSvg, gardenSvg, cardFace, bumpSvg } from '../web/games/codeer/art.js';
import { PUZZLES } from '../web/games/codeer/puzzles.js';
import { allStrings } from '../web/js/i18n.js';
import { backAction } from '../web/js/back.js';
import { PLAY_LINES } from '../web/js/voorlezen.js';
import { RELEASE } from '../web/js/release.js';
import { GAMES } from '../web/js/games.js';
import '../web/games/codeer/strings.js';

const read = (f) => readFileSync(new URL(`../web/games/codeer/${f}`, import.meta.url), 'utf8');
const readWeb = (f) => readFileSync(new URL(`../web/${f}`, import.meta.url), 'utf8');

const board = (rows) => R.parseBoard(rows);

test('the garden: start, apples, hedges and puddles; a broken garden throws', () => {
  const b = board(['S.#', '.P.', '..A']);
  assert.deepEqual(b.start, [0, 0]);
  assert.deepEqual(b.apples, [[2, 2]]);
  assert.ok(b.hedge.has(2) && b.puddle.has(4));
  assert.equal(R.blockedBy(b, -1, 0), 'edge');
  assert.equal(R.blockedBy(b, 0, 2), 'hedge');
  assert.equal(R.blockedBy(b, 1, 1), 'puddle');
  assert.equal(R.blockedBy(b, 1, 0), null);
  assert.throws(() => board(['S..', '...']), /no apple/);
  assert.throws(() => board(['..A']), /no start/);
  assert.throws(() => board(['SS', 'A.']), /two starts/);
  assert.throws(() => board(['S.', 'A']), /wide/);
});

test('running: a step per arrow, the apple wins at once, a hedge, the edge or a puddle stops calmly', () => {
  const b = board(['S..', '.#.', '..A']);
  let r = R.run(b, ['R', 'R', 'D', 'D', 'L']);
  assert.equal(r.end, 'win');
  assert.deepEqual(r.at, [3], 'won on the fourth card; the fifth is not needed');
  assert.equal(r.steps.length, 4);
  assert.equal(r.steps[3].apple, 0);
  r = R.run(b, ['D', 'R']);
  assert.equal(r.end, 'hedge');
  assert.deepEqual(r.at, [1]);
  assert.deepEqual(r.steps.map((s) => s.kind), ['step', 'stop']);
  assert.deepEqual([r.steps[1].r, r.steps[1].c], [1, 0], 'Egeltje stays where it was');
  assert.equal(R.run(b, ['U']).end, 'edge');
  assert.equal(R.run(b, ['R']).end, 'short');
  assert.equal(R.run(b, []).end, 'empty');
  assert.equal(R.run(b, [{ n: 3, body: [] }]).end, 'empty');
  const p = board(['SP.A']);
  assert.equal(R.run(p, ['R']).end, 'puddle');
});

test('the jump card: over a puddle in the way Egeltje faces; nothing when there is none; never onto a hedge', () => {
  const b = board(['SP.A']);
  let r = R.run(b, [R.HOP, 'R']);
  assert.deepEqual(r.steps.map((s) => s.kind), ['jump', 'step'], 'Egeltje starts facing right');
  assert.equal(r.end, 'win');
  r = R.run(board(['S.P.A']), ['R', R.HOP, R.HOP, 'R']);
  assert.deepEqual(r.steps.map((s) => s.kind), ['step', 'jump', 'look', 'step']);
  assert.equal(r.end, 'win');
  r = R.run(board(['A..', 'P..', 'S..']), ['U']);
  assert.equal(r.end, 'puddle');
  r = R.run(board(['A..', 'P..', 'S..', '...']), ['D', 'U', R.HOP]);
  assert.equal(r.end, 'win', 'the last step set the way: up');
  r = R.run(board(['SP#A']), [R.HOP]);
  assert.equal(r.end, 'hedge');
  r = R.run(board(['SPPA']), [R.HOP]);
  assert.equal(r.end, 'puddle', 'one puddle at a time');
  r = R.run(board(['SP', 'A.']), [R.HOP]);
  assert.equal(r.end, 'edge');
});

test('Herhaal: its cards n times, the round and the card known at every step', () => {
  const b = board(['S....', '.....', '....A']);
  const r = R.run(b, [{ n: 2, body: ['R', 'D'] }, { n: 2, body: ['R'] }]);
  assert.equal(r.end, 'win');
  assert.deepEqual(r.steps.map((s) => [s.at.join(','), s.round]), [['0,0', 1], ['0,1', 1], ['0,0', 2], ['0,1', 2], ['1,0', 1], ['1,0', 2]]);
  assert.equal(R.size([{ n: 2, body: ['R', 'D'] }, 'U']), 4);
  assert.equal(R.programText([{ n: 3, body: ['U', 'R'] }, 'H']), '3x(U R) H');
});

test('the solver: the fewest cards, with and without Herhaal; null when there is no way', () => {
  const line = board(['S....A']);
  assert.equal(R.solve(line).min, 5);
  const loop = R.solve(line, { cards: ['arrows', 'loop'] });
  assert.equal(loop.min, 2);
  assert.equal(R.run(line, loop.program).end, 'win');
  assert.equal(R.solve(board(['S#A'])), null);
  assert.equal(R.solve(board(['SPA'])), null);
  assert.equal(R.solve(board(['SPA']), { cards: ['arrows', 'hop'] }).min, 1);
  assert.equal(R.solve(board(['S....A']), { limit: 3 }), null, 'the limit');
  // two apples: both picked up
  const two = board(['A.S.A']);
  const best = R.solve(two);
  assert.equal(best.min, 6);
  assert.equal(R.run(two, best.program).end, 'win');
  // every item: the single cards and every Herhaal with every body
  assert.equal(R.itemsFor(['arrows']).length, 4);
  assert.equal(R.itemsFor(['arrows', 'loop']).length, 4 + R.LOOP_COUNTS.length * (4 + 16 + 64));
});

test('laying cards: a tap adds where the next card goes; Herhaal takes the next cards until it is full', () => {
  let s = R.addCard([], { loop: -1 }, 'R', 5);
  assert.deepEqual(s.program, ['R']);
  s = R.addCard(s.program, s.cursor, 'loop', 5);
  assert.deepEqual(s.cursor, { loop: 1 });
  for (const c of ['U', 'R', 'D']) s = R.addCard(s.program, s.cursor, c, 5);
  assert.deepEqual(s.program, ['R', { n: 2, body: ['U', 'R', 'D'] }]);
  assert.deepEqual(s.cursor, { loop: -1 }, 'the Herhaal full: back to the end of the row');
  assert.equal(R.size(s.program), 5);
  s = R.addCard(['R', { n: 2, body: ['U', 'R'] }, 'D'], { loop: -1 }, 'U', 5);
  assert.equal(s.why, 'full');
  s = R.addCard([{ n: 2, body: ['U'] }], { loop: 0 }, 'loop', 6);
  assert.equal(s.why, 'nest', 'Herhaal in Herhaal goes to the end of the row');
  assert.equal(s.program.length, 2);
  // a full Herhaal hands the cursor back
  s = R.addCard([{ n: 2, body: ['U', 'U'] }], { loop: 0 }, 'R', 9);
  assert.deepEqual(s.program, [{ n: 2, body: ['U', 'U', 'R'] }]);
  assert.deepEqual(s.cursor, { loop: -1 });
  // a cursor on a full Herhaal: the card goes at the end of the row
  s = R.addCard([{ n: 2, body: ['U', 'U', 'U'] }], { loop: 0 }, 'R', 9);
  assert.deepEqual(s.program, [{ n: 2, body: ['U', 'U', 'U'] }, 'R']);
  // Herhaal tapped again while its own place still glows and it is empty: 2× becomes 3× (Mark, 19 Dec 2026)
  s = R.addCard(['R'], { loop: -1 }, 'loop', 5);
  assert.deepEqual(s.program, ['R', { n: 2, body: [] }]);
  const counts = [];
  for (let k = 0; k < 5; k++) {
    s = R.addCard(s.program, s.cursor, 'loop', 5);
    assert.equal(s.why, 'count');
    counts.push(s.program[1].n);
  }
  assert.deepEqual(counts, [3, 4, 5, 2, 3], 'one more each tap, round again after 5');
  assert.equal(s.program.length, 2, 'no second Herhaal');
  assert.deepEqual(s.cursor, { loop: 1 }, 'the arrows still go into it');
  s = R.addCard(s.program, s.cursor, 'U', 5);
  assert.deepEqual(s.program, ['R', { n: 3, body: ['U'] }]);
  assert.equal(R.addCard([{ n: 2, body: [] }, 'R', 'R'], { loop: 0 }, 'loop', 3).why, 'count', 'also when every place is used');
  // the input is never changed
  const empty = [{ n: 2, body: [] }];
  R.addCard(empty, { loop: 0 }, 'loop', 9);
  assert.deepEqual(empty, [{ n: 2, body: [] }]);
  const keep = [{ n: 2, body: ['U'] }];
  R.addCard(keep, { loop: 0 }, 'R', 9);
  assert.deepEqual(keep, [{ n: 2, body: ['U'] }]);
});

test('a drag puts the card where it is let go: before a card, at the end, inside a Herhaal', () => {
  let s = R.dropCard(['R', 'R'], { loop: -1, index: 1 }, 'U', 5);
  assert.deepEqual(s.program, ['R', 'U', 'R']);
  s = R.dropCard(['R', { n: 2, body: ['U'] }], { loop: 1, index: 0 }, 'L', 5);
  assert.deepEqual(s.program, ['R', { n: 2, body: ['L', 'U'] }]);
  s = R.dropCard(['R', { n: 2, body: ['U', 'U', 'U'] }], { loop: 1, index: 0 }, 'L', 9);
  assert.deepEqual(s.program, ['R', { n: 2, body: ['U', 'U', 'U'] }, 'L'], 'a full Herhaal: right after it');
  s = R.dropCard(['R'], { loop: -1, index: 0 }, 'loop', 5);
  assert.deepEqual(s.program, [{ n: 2, body: [] }, 'R']);
  assert.deepEqual(s.cursor, { loop: 0 });
  assert.equal(R.dropCard(['R', 'R'], {}, 'U', 2).why, 'full');
});

test('taking cards away: a tap on a card, the wis button, a Herhaal with its cards; the count goes round', () => {
  let s = R.removeAt(['R', { n: 3, body: ['U', 'D'] }, 'L'], { loop: -1 }, [1, 0]);
  assert.deepEqual(s.program, ['R', { n: 3, body: ['D'] }, 'L']);
  s = R.removeAt(s.program, { loop: 1 }, [1]);
  assert.deepEqual(s.program, ['R', 'L']);
  assert.deepEqual(s.cursor, { loop: -1 });
  s = R.removeAt(['R', { n: 2, body: [] }, { n: 2, body: [] }], { loop: 2 }, [0]);
  assert.deepEqual(s.cursor, { loop: 1 }, 'the cursor follows its Herhaal');
  s = R.eraseLast([{ n: 2, body: ['U'] }], { loop: 0 });
  assert.deepEqual(s.program, [{ n: 2, body: [] }]);
  s = R.eraseLast(s.program, s.cursor);
  assert.deepEqual(s.program, []);
  assert.deepEqual(R.eraseLast([], { loop: -1 }).program, []);
  assert.deepEqual(R.eraseLast(['R', { n: 2, body: ['U'] }], { loop: -1 }).program, ['R'], 'the last Herhaal with its cards');
  let p = [{ n: 2, body: ['R'] }];
  const seen = [];
  for (let k = 0; k < 5; k++) {
    p = R.cycleCount(p, 0);
    seen.push(p[0].n);
  }
  assert.deepEqual(seen, [3, 4, 5, 2, 3]);
});

test('stars count misses and the help asked for, never time or cards; the help comes by itself after misses', () => {
  assert.equal(R.starsFor(0, 0), 3);
  assert.equal(R.starsFor(1, 0), 3);
  assert.equal(R.starsFor(2, 0), 2);
  assert.equal(R.starsFor(0, 1), 2);
  assert.equal(R.starsFor(3, 1), 2);
  assert.equal(R.starsFor(4, 0), 1);
  assert.equal(R.starsFor(0, 2), 1);
  assert.equal(R.helpAfter('t1', 0), 0);
  assert.equal(R.helpAfter('t1', 1), 1, 'the youngest see the footprints after one miss');
  assert.equal(R.helpAfter('t2', 1), 0);
  assert.equal(R.helpAfter('t2', 2), 1);
  assert.equal(R.helpAfter('t4', R.SHOW_AFTER), 2);
  const src = read('rules.js') + read('codeer.js');
  assert.doesNotMatch(src.replace(/\/\/.*$/gm, ''), /Date\.now|performance\.now|setInterval/, 'no clock');
});

test('meta: in Leren (Mark, 16 Dec 2026: "learning of actie, niet echt een puzzel"), Volgorde free, the rest in the full version; the flag', () => {
  assert.equal(meta.id, 'codeer');
  assert.equal(meta.group, 'learning');
  assert.equal(meta.isLocked({ set: 't1' }, false), false);
  for (const set of ['t2', 't3', 't4']) assert.equal(meta.isLocked({ set }, false), true, set);
  assert.equal(meta.isLocked({ set: 't4' }, true), false);
  assert.ok([true, false, 'test'].includes(RELEASE.codeer));
  const ids = GAMES.map((g) => g.id);
  assert.equal(ids.indexOf('codeer'), ids.indexOf('doolhof') + 1, 'right after Egeltje, the same hedgehog');
  assert.ok(!('code' in RELEASE), "never the id 'code': the shell's code.* strings are the unlock code's");
});

test('the pictures: drawn in code, no ids, url(#), <use>, style or text', () => {
  const svgs = [tileSvg(), howSvg(), ...['t1', 't2', 't3', 't4'].map(setSvg), ...['U', 'D', 'L', 'R', 'H', 'loop'].map((k) => cardFace(k))];
  for (const set of Object.keys(PUZZLES)) for (const pz of PUZZLES[set]) svgs.push(gardenSvg(R.parseBoard(pz.rows), { paws: [[0, 0]] }));
  for (const s of svgs) {
    assert.doesNotMatch(s, /\sid=|url\(#|<use|\sstyle=|<text/, s.slice(0, 80));
    assert.match(s, /aria-hidden="true"/);
  }
});

test('Herhaal is "2×", never a round arrow (Mark, 19 Dec 2026: "niet een boogpijltje, maar een x beginnend met 2x")', () => {
  const face = cardFace('loop', '2×');
  assert.match(face, /^<span class="cd-glyph cd-x" aria-hidden="true">2×<\/span>$/);
  assert.doesNotMatch(cardFace('loop') + setSvg('t3'), /A7 7/, 'no round arrow in the drawn Herhaal either');
  const js = readFileSync(new URL('../web/games/codeer/codeer.js', import.meta.url), 'utf8');
  assert.doesNotMatch(js, /cardFace\('loop'\)/, 'the row shows the count, not a picture beside it');
  for (const lang of ['nl', 'en', 'de', 'fr', 'es']) assert.match(allStrings()[lang]['codeer.howLoop'], /2×.*3×/, lang);
});

test('strings: every key in all five languages, the familiar form, no "wrong", Egeltje never he or she', () => {
  const T = allStrings();
  const keys = Object.keys(T.nl).filter((k) => k.startsWith('codeer.') || k === 'games.codeer');
  assert.ok(keys.length > 60);
  for (const lang of ['en', 'de', 'fr', 'es']) for (const k of keys) assert.ok(typeof T[lang][k] === 'string' && T[lang][k], `${lang} ${k}`);
  for (const k of keys) {
    assert.doesNotMatch(T.nl[k], /\b(fout|verkeerd|hij|zij)\b/i, `nl ${k}`);
    assert.doesNotMatch(T.en[k], /\b(wrong|he|she|his|her)\b/i, `en ${k}`);
    assert.doesNotMatch(T.de[k], /\b(falsch|Sie|er|ihr)\b/, `de ${k}`);
  }
  // every key the code builds is there
  const src = read('codeer.js');
  for (const m of src.matchAll(/'(codeer\.[\w.]+)'/g)) assert.ok(m[1] in T.nl, m[1]);
  for (const set of R.SET_IDS) for (const k of [`codeer.set.${set}`, `codeer.lead.${set}`]) assert.ok(k in T.nl, k);
  for (const c of ['U', 'D', 'L', 'R', 'H', 'loop']) assert.ok(`codeer.aria.card.${c}` in T.nl);
  for (const w of ['hedge', 'edge', 'puddle', 'short', 'shortMany', 'empty']) assert.ok(`codeer.why.${w}` in T.nl, w);
  for (const n of [1, 2, 3]) assert.ok(`codeer.win${n}` in T.nl);
});

test('the shell: tile, loader, screens, back, Voorlezen on the how-to card and the status line', () => {
  const html = readWeb('index.html');
  for (const id of ['screen-codeer-menu', 'screen-codeer', 'codeer-menu-back', 'codeer-back', 'cd-help', 'cd-status', 'cd-board', 'cd-program', 'cd-box', 'cd-run', 'cd-show']) assert.match(html, new RegExp(`id="${id}"`), id);
  assert.match(html, /href="games\/codeer\/codeer\.css"/);
  assert.match(readWeb('js/game-loaders.js'), /codeer: \(\) => import\('\.\.\/games\/codeer\/codeer\.js'\)\.then\(\(m\) => m\.createCodeer\)/);
  const main = readWeb('js/main.js');
  assert.match(main, /import '\.\.\/games\/codeer\/strings\.js';/);
  assert.match(main, /action === 'codeer-menu'\) games\.codeer\.leave\(\)/);
  assert.match(readWeb('js/tile-art.js'), /codeer: "<svg/);
  assert.equal(backAction({ screen: 'codeer' }), 'codeer-menu');
  assert.equal(backAction({ screen: 'codeer', overlay: 'card' }), 'codeer-menu');
  assert.equal(backAction({ screen: 'codeer-menu' }), 'home');
  assert.equal(backAction({ screen: 'codeer-menu', overlay: 'card' }), 'close');
  assert.deepEqual(PLAY_LINES.codeer, ['#cd-status']);
  assert.match(read('codeer.js'), /speak: true/, 'the how-to card has the speaker button');
  const sw = readWeb('sw.js');
  for (const f of ['art.js', 'codeer.css', 'codeer.js', 'meta.js', 'puzzles.js', 'rules.js', 'strings.js']) assert.match(sw, new RegExp(`'games/codeer/${f.replace('.', '\\.')}'`), f);
});

test('calm and private: no red, no network, no storage but storage.js, one pace; the board stays aria-described', () => {
  const code = ['codeer.js', 'rules.js', 'art.js', 'meta.js', 'puzzles.js'].map(read).join('\n');
  assert.doesNotMatch(code, /fetch\(|XMLHttpRequest|localStorage|sessionStorage|indexedDB|speechSynthesis|new Audio/);
  assert.match(read('codeer.js'), /from '\.\.\/\.\.\/js\/storage\.js'/);
  assert.match(read('codeer.js'), /export const STEP_MS = 520;/);
  assert.equal(read('codeer.js').match(/STEP_MS\s*[-+*/]?=(?!=)/g).length, 1, 'Egeltje never walks faster: STEP_MS is set once');
  assert.doesNotMatch(read('codeer.css').replace(/\/\*[\s\S]*?\*\//g, ''), /#f[0-9a-f]{2}0{2}\b|#e[0-9a-f]0{4}\b|\bred\b/i, 'no red');
  assert.match(read('codeer.css'), /prefers-reduced-motion: reduce/);
});

// Mark's visual check of 22 Dec 2026 ("Change a card?" on "The garden ends there. Change a card and try again. Look at the
// paw prints: Egeltje can walk this way."), behind 'codeer-hulp': where Egeltje bumped as an orange star on the grass and
// on its card, short lines that name the orange arrow, and footprints that start on the start square and point the way.
test("'codeer-hulp': the footprints start where Egeltje starts and point the way; the bump; the short lines", () => {
  // Volgorde 8, Mark's screenshot: the start next to a hedge, the apple behind another
  const b = board(['#S..', '...#', '...A', '....']);
  const way = ['D', 'D', 'R', 'R'];
  const trail = R.pawTrail(b, way);
  assert.deepEqual(trail, [[0, 1, 'D'], [1, 1, 'D'], [2, 1, 'R'], [2, 2, 'R'], [2, 3, 'R']]);
  assert.deepEqual(trail.slice(1).map(([r, c]) => [r, c]), R.footprints(b, way), 'the same squares as before, the start first');
  // every way of every puzzle: the trail starts on the start square, each print points to the next one
  for (const set of Object.keys(PUZZLES)) {
    for (const pz of PUZZLES[set]) {
      const g = R.parseBoard(pz.rows);
      const t = R.pawTrail(g, pz.way);
      assert.deepEqual(t[0].slice(0, 2), g.start, `${set}: starts on the start`);
      assert.ok(g.apples.some(([r, c]) => r === t.at(-1)[0] && c === t.at(-1)[1]), `${set}: ends on an apple`);
      for (let k = 0; k + 1 < t.length; k++) {
        const [dr, dc] = R.DIRS[t[k][2]];
        const [r, c] = [t[k + 1][0] - t[k][0], t[k + 1][1] - t[k][1]];
        assert.ok(r === dr * Math.max(Math.abs(r), Math.abs(c)) && c === dc * Math.max(Math.abs(r), Math.abs(c)), `${set}: print ${k} points to the next`);
      }
    }
  }
  assert.deepEqual(R.pawTrail(b, []), []);
  // R R R: two steps, then out of the garden; the star on the right side of the top-right square
  const res = R.run(b, ['R', 'R', 'R']);
  assert.deepEqual(R.bumpOf(res), { r: 0, c: 3, face: 'R', why: 'edge' });
  assert.equal(R.bumpOf(R.run(b, way)), null, 'a win bumps nowhere');
  assert.equal(R.bumpOf(R.run(b, ['D'])), null, 'too short bumps nowhere');
  assert.equal(R.missKey('t1', ['R', 'R', 'R'], res, true), 'codeer.oops.edge');
  assert.equal(R.missKey('t1', ['R', 'R', 'R'], res, false), 'codeer.why.edge', 'the flag off: the line of before');
  assert.equal(R.missKey('t1', ['D', 'R', 'R', 'R'], R.run(b, ['D', 'R', 'R', 'R']), true), 'codeer.oops.hedge');
  assert.equal(R.missKey('t1', ['D'], { ...R.run(b, ['D']), many: false }, true), 'codeer.oops.short');
  assert.equal(R.missKey('t2', ['D'], { ...R.run(b, ['D']), many: true }, true), 'codeer.oops.shortMany');
  assert.equal(R.missKey('t3', ['D'], { ...R.run(b, ['D']), many: false }, true), 'codeer.why.short', 'with Herhaal an arrow may not be what is missing');
  // a bump on the jump card keeps the line of before (it names no arrow)
  const p = board(['S.P#', '....', '...A']);
  const hop = R.run(p, ['R', 'H']);
  assert.equal(hop.end, 'hedge');
  assert.equal(R.missKey('t4', ['R', 'H'], hop, true), 'codeer.why.hedge');
  const T = allStrings();
  for (const lang of ['nl', 'en', 'de', 'fr', 'es', 'cs', 'sv', 'tr']) {
    for (const k of ['hedge', 'edge', 'puddle', 'short', 'shortMany', 'hint']) {
      const s = T[lang][`codeer.oops.${k}`];
      assert.ok(s, `${lang} codeer.oops.${k}`);
      assert.ok(s.split(/\s+/).filter((w) => /\p{L}/u.test(w)).length <= 10, `${lang} codeer.oops.${k}: short words, at most 10 (${s})`);
    }
  }
  for (const k of ['hedge', 'edge']) assert.match(T.nl[`codeer.oops.${k}`], /oranje pijltje/);
  // the pictures: the trail's prints, the star; nothing an id, url(#), <use>, style or text
  for (const s of [gardenSvg(b, { paws: trail }), bumpSvg()]) assert.doesNotMatch(s, /\sid=|url\(#|<use|\sstyle=|<text/);
  assert.equal((gardenSvg(b, { paws: trail }).match(/data-way="/g) || []).length, trail.length);
});
