// Tafels (Times Tables): the rules (rules.js), the free part, the strings and the calm rules the game
// must keep (no clock, never "wrong", no network or storage of its own).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as R from '../web/games/tafels/rules.js';
import { meta } from '../web/games/tafels/meta.js';
import { gridSvg, tileSvg, menuArt } from '../web/games/tafels/art.js';
import { t, setLang } from '../web/js/i18n.js';
import '../web/games/tafels/strings.js';

const read = (f) => readFileSync(new URL(`../web/games/tafels/${f}`, import.meta.url), 'utf8');

test('the free part: the tables of 1, 2, 5 and 10; the rest in the full version', () => {
  assert.deepEqual([...meta.freeTables], [1, 2, 5, 10]);
  for (const n of R.TABLES) assert.equal(meta.isLocked(n, false), ![1, 2, 5, 10].includes(n), `table ${n}`);
  for (const n of R.TABLES) assert.equal(meta.isLocked(n, true), false);
  assert.equal(meta.group, 'learning');
});

test('cleanChoice: whole tables 1-10, each once, in order; without the full version only the free ones; never empty', () => {
  assert.deepEqual(R.cleanChoice([10, 2, 2, 5], true), [2, 5, 10]);
  assert.deepEqual(R.cleanChoice([7, 3, 2], false), [2]);
  assert.deepEqual(R.cleanChoice([7, 3], false), [2, 5, 10], 'only locked tables: the default');
  assert.deepEqual(R.cleanChoice([7, 3], true), [3, 7]);
  for (const odd of [null, undefined, 'x', {}, [], [0, 11, -1, 2.5, '3', NaN]]) assert.deepEqual(R.cleanChoice(odd, true), [2, 5, 10]);
});

test('toggleChoice: in and out in table order; the last table stays on', () => {
  assert.deepEqual(R.toggleChoice([2, 5], 3), [2, 3, 5]);
  assert.deepEqual(R.toggleChoice([2, 3, 5], 3), [2, 5]);
  assert.deepEqual(R.toggleChoice([7], 7), [7]);
  assert.deepEqual(R.toggleChoice([7], 11), [7]);
});

test('a round: ten sums from the chosen tables, the table first or second, never the same sum twice in a row', () => {
  for (const tables of [[1], [2], [7], [2, 5, 10], [3, 4, 6, 7, 8, 9], R.TABLES.slice()]) {
    for (let seed = 1; seed <= 300; seed++) {
      const qs = R.makeRound({ tables, seed });
      assert.equal(qs.length, R.ROUND_LEN);
      qs.forEach((q, k) => {
        assert.ok(tables.includes(q.table), `${tables} ${seed}: ${q.table}`);
        assert.ok((q.a === q.table && q.b === q.other) || (q.b === q.table && q.a === q.other));
        assert.ok(q.other >= 1 && q.other <= 10);
        assert.equal(q.answer, q.a * q.b);
        if (k) assert.ok(qs[k - 1].answer !== q.answer || Math.min(qs[k - 1].a, qs[k - 1].b) !== Math.min(q.a, q.b), `${tables} ${seed}: ${q.a} x ${q.b} twice in a row`);
      });
    }
  }
});

test('one table: the ten sums are exactly 1 to 10 (each once); several tables: no sum twice in a round', () => {
  for (let seed = 1; seed <= 200; seed++) {
    for (const n of R.TABLES) {
      const others = R.makeRound({ tables: [n], seed }).map((q) => q.other).sort((a, b) => a - b);
      assert.deepEqual(others, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    }
    const qs = R.makeRound({ tables: [2, 5, 10], seed });
    assert.equal(new Set(qs.map((q) => [q.a, q.b].sort((x, y) => x - y).join('x'))).size, R.ROUND_LEN, '5 x 10 and 10 x 5 count as one sum');
  }
});

test('both orders come up: 3 × 8 and 8 × 3', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 200; seed++) for (const q of R.makeRound({ tables: [8], seed })) if (q.other === 3) seen.add(`${q.a}x${q.b}`);
  assert.deepEqual([...seen].sort(), ['3x8', '8x3']);
});

test('the same seed gives the same round', () => {
  assert.deepEqual(R.makeRound({ tables: [3, 7], seed: 99 }), R.makeRound({ tables: [3, 7], seed: 99 }));
  assert.notDeepEqual(R.makeRound({ tables: [3, 7], seed: 99 }), R.makeRound({ tables: [3, 7], seed: 100 }));
});

test('the other numbers are near misses: positive, different, never the answer', () => {
  const rand = R.rng(5);
  for (let a = 1; a <= 10; a++) {
    for (let b = 1; b <= 10; b++) {
      const d = R.distractors(a, b, rand);
      assert.equal(d.length, R.OPTIONS - 1);
      assert.equal(new Set(d).size, d.length);
      for (const x of d) assert.ok(Number.isInteger(x) && x > 0 && x !== a * b && x <= 110, `${a} x ${b}: ${x}`);
    }
  }
});

test('stars count misses and help, never time; each table gets the stars of its own sums', () => {
  assert.equal(R.starsFor(0), 3);
  assert.equal(R.starsFor(1), 3);
  assert.equal(R.starsFor(2), 2);
  assert.equal(R.starsFor(4), 2);
  assert.equal(R.starsFor(5), 1);
  assert.equal(R.starsFor(40), 1);
  assert.deepEqual(R.tableStars([{ table: 2, slips: 0 }, { table: 7, slips: 2 }, { table: 7, slips: 1 }, { table: 2, slips: 1 }]), { t2: 3, t7: 2 });
  assert.deepEqual(R.tableStars([]), {});
});

test('the helping sum: from a table the child knows, and it always comes to the answer', () => {
  const anchors = [1, 2, 5, 10];
  for (let a = 1; a <= 10; a++) {
    for (let b = 1; b <= 10; b++) {
      const s = R.support(a, b);
      assert.equal(R.supportValue(s), a * b, `${a} x ${b}: ${JSON.stringify(s)}`);
      if (s.kind === 'swap') assert.ok(anchors.includes(s.sa) && s.sa * s.sb === a * b);
      if (s.kind === 'plus' || s.kind === 'minus') {
        assert.ok(anchors.includes(s.base) && anchors.includes(s.extra), `${a} x ${b}: parts from easy tables`);
        assert.equal(s.first, s.base * b);
        assert.equal(s.second, s.extra * b);
      }
    }
  }
  assert.deepEqual(R.support(6, 7), { kind: 'plus', a: 6, b: 7, base: 5, extra: 1, first: 35, second: 7 });
  assert.deepEqual(R.support(9, 4), { kind: 'minus', a: 9, b: 4, base: 10, extra: 1, first: 40, second: 4 });
  assert.equal(R.support(7, 2).kind, 'swap');
  assert.deepEqual(R.gridOf(3, 8), { rows: 3, cols: 8 });
  assert.deepEqual(R.gridOf(3, 8, true), { rows: 8, cols: 3 }, 'turned: the same dots');
});

test('the helping sum in words: every kind in Dutch, English and German, no placeholder left, never the answer', () => {
  const kinds = new Set();
  for (const lang of ['nl', 'en', 'de']) {
    setLang(lang);
    for (let a = 1; a <= 10; a++) {
      for (let b = 1; b <= 10; b++) {
        const s = R.support(a, b);
        kinds.add(s.kind);
        const vars = { a, b, x: t('tafels.times'), sa: s.sa, sb: s.sb, base: s.base, extra: s.extra, first: s.first, second: s.second };
        const line = t(`tafels.support.${s.kind}`, vars);
        assert.notEqual(line, `tafels.support.${s.kind}`, `${lang} ${a} x ${b}`);
        assert.doesNotMatch(line, /[{}]|undefined/, `${lang} ${a} x ${b}: ${line}`);
        if (a * b > 10 || s.kind !== 'one') assert.doesNotMatch(line, new RegExp(`(=|\\bis|\\bist) ${a * b}(?!\\d)`), `${lang} ${a} x ${b} says the answer: ${line}`);
        const turned = t('tafels.turned', vars);
        assert.doesNotMatch(turned, /[{}]|undefined/);
      }
    }
  }
  setLang('nl');
  assert.deepEqual([...kinds].sort(), ['double', 'half', 'minus', 'one', 'plus', 'swap', 'ten']);
});

test('a fact of two chosen tables counts for both: 10 × 5 with the 5 and the 10 gives stars to both', () => {
  let both = 0;
  for (let seed = 1; seed <= 100; seed++) {
    for (const q of R.makeRound({ tables: [2, 5, 10], seed })) {
      assert.deepEqual(q.tables, [...new Set([q.a, q.b])].filter((n) => [2, 5, 10].includes(n)).sort((x, y) => x - y));
      assert.ok(q.tables.includes(q.table));
      if (q.tables.length === 2) both += 1;
    }
  }
  assert.ok(both > 0);
  assert.deepEqual(R.tableStars([{ tables: [5, 10], slips: 0 }]), { t5: 3, t10: 3 });
  // every table of a choice of all ten gets stars now and then (the tenth no longer only from 10 × 10)
  const got = new Set();
  for (let seed = 1; seed <= 20; seed++) for (const q of R.makeRound({ tables: R.TABLES.slice(), seed })) for (const n of q.tables) got.add(n);
  assert.deepEqual([...got].sort((x, y) => x - y), R.TABLES.slice());
});

test('the dots: one per unit, parts by shape (round, square, hollow); drawings without ids, url(#), <use>, styles or text', () => {
  const count = (s, tag) => (s.match(new RegExp(`<${tag} `, 'g')) || []).length;
  const plain = gridSvg(6, 7);
  assert.equal(count(plain, 'circle'), 42);
  const plus = gridSvg(6, 7, { base: 5, extra: 1 });
  assert.equal(count(plus, 'circle'), 35);
  assert.equal(count(plus, 'rect'), 7);
  const minus = gridSvg(10, 4, { base: 10, extra: 1, minus: true });
  assert.equal(count(minus, 'circle'), 40);
  assert.equal((minus.match(/stroke-dasharray/g) || []).length, 4, 'the row taken away is hollow');
  for (const svg of [plain, plus, minus, tileSvg(), menuArt()]) {
    assert.doesNotMatch(svg, /\sid=|url\(#|<use|\sstyle=|<text/);
    assert.match(svg, /aria-hidden="true"/);
  }
});

test('strings: every key in Dutch, English and German, German says du, and nothing says wrong', () => {
  const src = read('strings.js');
  const keys = [...new Set([...src.matchAll(/'((?:games|tafels)\.[\w.]+)'/g)].map((m) => m[1]))];
  assert.ok(keys.length > 40);
  for (const lang of ['nl', 'en', 'de']) {
    setLang(lang);
    for (const k of keys) assert.notEqual(t(k), k, `${lang}: ${k}`);
  }
  setLang('nl');
  assert.doesNotMatch(src, /\bSie\b|\bIhr\b|\bIhnen\b/);
  assert.doesNotMatch(src.toLowerCase(), /\bfout|\bwrong\b|\bfalsch\b|verloren|\blost\b|\btijd is om|time'?s up/);
});

test('calm and private: no clock, no speed, nothing outside the game and the save', () => {
  const code = ['tafels.js', 'rules.js', 'art.js', 'meta.js', 'bord.js', 'bord-ui.js', 'blik.js', 'blik-ui.js'].map(read).join('\n');
  assert.doesNotMatch(code, /setInterval|Date\.now|performance\.now|requestAnimationFrame/, 'no clock that counts');
  assert.doesNotMatch(code, /fetch\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB|navigator\.|document\.cookie/);
  assert.match(read('tafels.js'), /from '\.\.\/\.\.\/js\/storage\.js'/);
  assert.doesNotMatch(read('tafels.css').replace(/\/\*[\s\S]*?\*\//g, ''), /#f[0-9a-f]{2}0{2}\b|#e[0-9a-f]0{4}\b|\bred\b/i, 'no red');
});
