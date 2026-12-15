// Bubbels in the house style (#278, flag 'bubbels-stijl'): flat bubbles on cream paper. The six flat colours
// stay at least as far apart as the glossy ones for normal vision and for simulated colour blindness, keep their
// names and symbols, and every shape stands out (WCAG 3:1 for graphics); with the flag off the look is the old one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COLORS, FLAT_COLORS } from '../web/js/bubble-art.js';
import { GLOSS, FLAT_LIGHT, FLAT_DARK, lookFor } from '../web/games/bubbels/game.js';
import { RELEASE, TEST } from '../web/js/release.js';

// CIE76 ΔE in Lab with colour-blind vision simulated (Machado et al. 2009, severity 1), as tests/kermis.test.js
const CVD = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toLin = (hex) => [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
function lab([r, g, b]) {
  const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const Y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
const seen = (hex, m) => {
  const l = toLin(hex);
  return lab(m ? CVD[m].map((row) => Math.min(1, Math.max(0, row[0] * l[0] + row[1] * l[1] + row[2] * l[2]))) : l);
};
const dE = (a, b, m) => Math.hypot(...seen(a, m).map((x, i) => x - seen(b, m)[i]));
const closest = (cols, m) => {
  let min = Infinity;
  for (let i = 0; i < cols.length; i++) for (let j = i + 1; j < cols.length; j++) min = Math.min(min, dE(cols[i].base, cols[j].base, m));
  return min;
};
const lum = (hex) => toLin(hex).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

test('the flat bubbles are the same six: same order, names and symbols (a level means the same bubble in both looks)', () => {
  assert.deepEqual(FLAT_COLORS.map((c) => [c.name, c.symbol]), COLORS.map((c) => [c.name, c.symbol]));
  for (const c of FLAT_COLORS) for (const k of ['base', 'edge', 'mark', 'light', 'dark']) assert.match(c[k], /^#[0-9A-F]{6}$/, `${c.name}.${k}`);
});

test('the flat colours stay at least as far apart as the glossy ones, for every kind of vision', () => {
  for (const m of [null, 'protan', 'deutan', 'tritan']) {
    const flat = closest(FLAT_COLORS, m);
    const gloss = closest(COLORS, m);
    assert.ok(flat >= gloss, `${m || 'normal'}: the closest flat pair is ΔE ${flat.toFixed(1)}, the glossy ${gloss.toFixed(1)}`);
    assert.ok(flat >= 15, `${m || 'normal'}: ΔE ${flat.toFixed(1)} under 15`);
  }
});

test('every flat bubble stands out on the paper (3:1) and its symbol on the bubble (3:1)', () => {
  for (const c of FLAT_COLORS) {
    assert.ok(contrast(c.edge, FLAT_LIGHT.paper) >= 3, `${c.name}: outline ${contrast(c.edge, FLAT_LIGHT.paper).toFixed(2)}:1 on cream`);
    const dark = Math.max(contrast(c.edge, FLAT_DARK.paper), contrast(c.base, FLAT_DARK.paper));
    assert.ok(dark >= 3, `${c.name}: ${dark.toFixed(2)}:1 on the dark paper`);
    assert.ok(contrast(c.mark, c.base) >= 3, `${c.name}: symbol ${contrast(c.mark, c.base).toFixed(2)}:1 on the bubble`);
    // the ghost ring where the shot lands: col.dark on cream, col.light on the dark paper (solid in the house style)
    const blend = (hex, bg, a) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * a + parseInt(bg.slice(i, i + 2), 16) * (1 - a)).toString(16).padStart(2, '0')).join('');
    assert.ok(!FLAT_LIGHT.ghostLight && FLAT_DARK.ghostLight);
    assert.ok(contrast(blend(c.dark, FLAT_LIGHT.paper, 1), FLAT_LIGHT.paper) >= 3, `${c.name}: ghost ring on cream`);
    assert.ok(contrast(blend(c.light, FLAT_DARK.paper, 1), FLAT_DARK.paper) >= 3, `${c.name}: ghost ring on the dark paper`);
  }
});

test('the house style: cream paper and ink in the light look, the dark look its own paper and light ink', () => {
  assert.equal(FLAT_LIGHT.paper, '#fbf7f0');
  assert.equal(FLAT_LIGHT.ink, '#28245c');
  assert.ok(contrast(FLAT_LIGHT.ink, FLAT_LIGHT.paper) >= 4.5);
  assert.ok(contrast(FLAT_DARK.ink, FLAT_DARK.paper) >= 4.5);
  assert.ok(contrast(FLAT_LIGHT.hintInk, '#ffffff') >= 4.5);
  assert.ok(contrast(FLAT_DARK.hintInk, FLAT_DARK.hintBg) >= 4.5);
  for (const look of [FLAT_LIGHT, FLAT_DARK]) assert.ok(contrast(look.barrelTop, look.platTop) >= 3, 'the shooter stands out on its platform');
});

test("with the flag off the look is Bubbels' old one, colour for colour", () => {
  assert.equal(lookFor(false, false), GLOSS);
  assert.equal(lookFor(false, true), GLOSS, 'the dark look alone never changes the old board');
  assert.equal(lookFor(true, false), FLAT_LIGHT);
  assert.equal(lookFor(true, true), FLAT_DARK);
  assert.deepEqual(
    [GLOSS.hintInk, GLOSS.lidTop, GLOSS.lidBottom, GLOSS.platBottom, GLOSS.barrelTop, GLOSS.barrelBottom, GLOSS.ring, GLOSS.ringIn, GLOSS.ink, GLOSS.platBlur, GLOSS.guideDot],
    ['#3B2FA8', '#3B2FA8', '#6B5CF0', '#D9D2FF', '#8A7DFF', '#4A3CC9', '#5B4BDB', '#ECE8FF', '#5B4BDB', 14, '#ffffff'],
  );
  assert.deepEqual(GLOSS.inkRgb, [91, 75, 219], 'the warning blends from the old purple as before');
  // the glossy drawing and its palette are untouched (Slangetje and the home screen use them too)
  assert.deepEqual(COLORS.map((c) => c.base), ['#1E80D6', '#F29A0E', '#12AE7E', '#F5DF2E', '#D877B3', '#5CC2F2']);
  const src = readFileSync(new URL('../web/games/bubbels/game.js', import.meta.url), 'utf8');
  assert.match(src, /this\.look\.flat \? makeFlatBackground\(this\.k, this\.look\) : makeBackground\(this\.k\)/);
  assert.doesNotMatch(src, /(fillStyle|strokeStyle) = '#(5B4BDB|3B2FA8)'/, 'no old purple drawn outside GLOSS');
});

test("'bubbels-stijl' is live (true since Mark's \"alles mag live\", 15 Dec 2026), or false after a kill", () => {
  assert.ok(RELEASE['bubbels-stijl'] === true || RELEASE['bubbels-stijl'] === false);
  assert.notEqual(RELEASE['bubbels-stijl'], TEST, 'never back to test');
});
