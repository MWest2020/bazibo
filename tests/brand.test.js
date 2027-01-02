// The brand in the app is the brand in design/brand/ (round 3, Mark 24 Nov 2026): the logo
// paths in web/js/logo.js match the SVG files, the colour tokens in web/css/style.css match
// tokens.json, and the contrast rules of AGENTS.md hold for them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { markSvg, wordmarkSvg, WORDMARK_LETTERS } from '../web/js/logo.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const GROUPS = ['learning', 'puzzles', 'board', 'creative', 'action'];

// every <path>'s d and fill, in order (title, desc and comments left out)
function paths(svg) {
  return [...svg.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<path\b([^>]*)>/g)].map(([, attrs]) => ({
    d: /\bd="([^"]*)"/.exec(attrs)[1],
    fill: (/\bfill="([^"]*)"/.exec(attrs) || [])[1]?.toLowerCase(),
  }));
}

test('the mark and every group mark draw exactly the paths and colours of design/brand/logo/', () => {
  assert.deepEqual(paths(markSvg()), paths(read('design/brand/logo/mark.svg')));
  for (const g of GROUPS) assert.deepEqual(paths(markSvg(g)), paths(read(`design/brand/logo/mark-${g}.svg`)), g);
});

test('the wordmark draws the letters of design/brand/logo/wordmark.svg, placed the same way', () => {
  const src = read('design/brand/logo/wordmark.svg');
  const ours = wordmarkSvg();
  for (const { d } of paths(src)) assert.ok(ours.includes(`d="${d}"`), `missing path ${d.slice(0, 30)}`);
  const uses = [...src.matchAll(/<use href="#wordmark-(\w+)" transform="([^"]*)"/g)].map(([, id, tf]) => [id, tf]);
  const letters = uses.filter(([id]) => id !== 'bead');
  assert.deepEqual(WORDMARK_LETTERS.map(([l, tf]) => [l, tf]), letters);
  const bead = uses.find(([id]) => id === 'bead');
  assert.ok(ours.includes(`transform="${bead[1]}"`) && ours.includes('fill="#d9663f"'), 'the bead');
});

test('the inline logo keeps to the CSP and the page: no ids, no url(#), no style, hidden from screen readers', () => {
  for (const svg of [markSvg(), ...GROUPS.map(markSvg), wordmarkSvg()]) {
    assert.doesNotMatch(svg, /\sid=|url\(#|style=|<use|href=/);
    assert.match(svg, /aria-hidden="true"/);
  }
  assert.doesNotMatch(read('web/js/logo.js'), /Bazibo['"]/, 'the brand name lives in brand.js');
});

// ---- colour ----

function tokens() {
  const css = read('web/css/style.css');
  const root = css.slice(css.indexOf(':root {'), css.indexOf('\n}', css.indexOf(':root {')));
  const out = {};
  for (const [, name, val] of root.matchAll(/--bz-([\w-]+):\s*(#[0-9a-fA-F]{6})\b/g)) out[name] = val.toLowerCase();
  return out;
}
function lum(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('the colour tokens are the brand palette of design/brand/tokens.json', () => {
  const brand = JSON.parse(read('design/brand/tokens.json')).color;
  const t = tokens();
  assert.equal(t.base, brand.base);
  assert.equal(t.ink, brand.ink);
  assert.equal(t['ink-soft'], brand['ink-soft']);
  assert.equal(t.brand, brand.brand);
  for (const g of GROUPS) {
    const want = brand.groups[g];
    assert.deepEqual([t[`${g}-acc`], t[`${g}-tint`], t[`${g}-ink`]], [want.accent, want.tint, want.text], g);
  }
});

test('AGENTS.md contrast: accents 3:1 on white and the page, group ink 4.5:1 on its tint, text 4.5:1 on the page', () => {
  const t = tokens();
  for (const g of GROUPS) {
    for (const bg of ['#ffffff', t.base]) assert.ok(ratio(t[`${g}-acc`], bg) >= 3, `${g} accent on ${bg}: ${ratio(t[`${g}-acc`], bg).toFixed(2)}`);
    for (const bg of [t[`${g}-tint`], '#ffffff', t.base]) assert.ok(ratio(t[`${g}-ink`], bg) >= 4.5, `${g} ink on ${bg}`);
  }
  for (const k of ['ink', 'ink-soft', 'ink-quiet', 'brand', 'brand-dark']) {
    for (const bg of ['#ffffff', t.base, t['brand-tint']]) assert.ok(ratio(t[k], bg) >= 4.5, `${k} on ${bg}: ${ratio(t[k], bg).toFixed(2)}`);
  }
  assert.ok(ratio('#ffffff', t.brand) >= 4.5, 'white on the brand button');
  assert.ok(ratio(t.ink, t.accent) >= 4.5, 'ink on the accent button');
});

test("Boekenplank's mark (SHELF_MARK in main.js, no scrap of the logo's ring) keeps the drawing rules and the brand's colours", () => {
  const src = read('web/js/main.js');
  const m = /const SHELF_MARK = ([\s\S]*?);\n/.exec(src);
  assert.ok(m, 'SHELF_MARK in main.js');
  const svg = [...m[1].matchAll(/'([^']*)'/g)].map((x) => x[1]).join('');
  assert.match(svg, /^<svg [^>]*aria-hidden="true"/);
  assert.doesNotMatch(svg, /\sid=|url\(#|style=|<use|href=|<text/);
  const tokens = read('web/css/style.css');
  const allowed = new Set(['#fbf7f0', ...[...tokens.matchAll(/--bz-(?:brand|brand-dark|learning-acc|creative-acc):\s*(#[0-9a-f]{6})/g)].map((x) => x[1])]);
  for (const [, c] of svg.matchAll(/fill="(#[0-9a-f]{6})"/g)) assert.ok(allowed.has(c), `${c} is no brand colour`);
});

test("Tekenen (flag 'sectie-tekenen') wears the creative family's pink, as the sections plan of December 2026 has it", () => {
  const css = read('web/css/style.css');
  assert.match(css, /\[data-group="tekenen"\] \{ --bz-group-acc: var\(--bz-creative-acc\); --bz-group-tint: var\(--bz-creative-tint\); --bz-group-ink: var\(--bz-creative-ink\); \}/);
});

test("Tekenen's mark (PENCIL_MARK in main.js, the plan's pencil cut in three pieces) keeps the drawing rules and the brand's colours; the logo's ring is unchanged", () => {
  const src = read('web/js/main.js');
  const m = /const PENCIL_MARK = ([\s\S]*?);\n/.exec(src);
  assert.ok(m, 'PENCIL_MARK in main.js');
  const svg = [...m[1].matchAll(/'([^']*)'/g)].map((x) => x[1]).join('');
  assert.match(svg, /^<svg [^>]*aria-hidden="true"/);
  assert.doesNotMatch(svg, /\sid=|url\(#|style=|<use|href=|<text/);
  const plan = JSON.parse(read('docs/design/mockups-2026-12-sections/design.json')).sections.find((s) => s.id === 'tekenen');
  assert.equal(svg, plan.mark, "the plan's mark, as it is");
  const css = read('web/css/style.css');
  const allowed = new Set(['#fbf7f0', ...[...css.matchAll(/--bz-(?:brand|brand-dark|learning-acc|creative-acc):\s*(#[0-9a-f]{6})/g)].map((x) => x[1])]);
  for (const [, c] of svg.matchAll(/(?:fill|stroke)="(#[0-9a-f]{6})"/g)) assert.ok(allowed.has(c), `${c} is no brand colour`);
  assert.throws(() => markSvg('tekenen'), /no such group/, 'no b of its own: the ring stays the five groups');
});

test("'secties-v2': every section's mark is design.json's (the sections plan), keeps the drawing rules and its own accent", async () => {
  const { V2_MARKS, V2_MARKS_DARK } = await import('../web/js/section-marks.js');
  const plan = JSON.parse(read('docs/design/mockups-2026-12-sections/taxonomy.json')).aanbevolen.map(([id]) => id);
  const design = Object.fromEntries(JSON.parse(read('docs/design/mockups-2026-12-sections/design.json')).sections.map((s) => [s.id, s]));
  assert.deepEqual(Object.keys(V2_MARKS), plan, 'one mark per section, in the plan order');
  for (const id of plan) {
    assert.equal(V2_MARKS[id], design[id].mark, `${id}: the plan's mark, as it is`);
    for (const svg of [V2_MARKS[id], V2_MARKS_DARK[id]].filter(Boolean)) {
      assert.match(svg, /^<svg [^>]*aria-hidden="true"/);
      assert.doesNotMatch(svg, /\sid=|url\(#|style=|<use|href=|<text|class=/, id);
      const colours = new Set([...svg.matchAll(/(?:fill|stroke)="(#[0-9a-f]{6})"/g)].map((x) => x[1]));
      for (const c of colours) assert.ok(c === '#fbf7f0' || c === design[id].light.acc || c === '#7a6ee6', `${id}: ${c} is its accent or the cream`);
    }
  }
  assert.equal(V2_MARKS_DARK.books, design.books.markDark, "Boekenplank's lighter scrap in the dark look");
  assert.deepEqual(Object.keys(V2_MARKS_DARK), ['books']);
  assert.throws(() => markSvg('rekenen'), /no such group/, "the logo's ring stays the five groups");
});

test("'secties-v2': the new sections' colours are design.json's in both looks, with the contrast rules", () => {
  const css = read('web/css/style.css');
  const design = Object.fromEntries(JSON.parse(read('docs/design/mockups-2026-12-sections/design.json')).sections.map((s) => [s.id, s]));
  const t = tokens();
  const darkRoot = css.slice(css.indexOf(':root[data-theme="dark"] {'), css.indexOf('\n}', css.indexOf(':root[data-theme="dark"] {')));
  const dark = Object.fromEntries([...darkRoot.matchAll(/--bz-([\w-]+):\s*(#[0-9a-fA-F]{6})\b/g)].map(([, n, v]) => [n, v.toLowerCase()]));
  for (const id of ['taal', 'wereld', 'ik', 'muziek', 'vrij']) {
    const { light, dark: d } = design[id];
    assert.deepEqual([t[`${id}-acc`], t[`${id}-tint`], t[`${id}-ink`]], [light.acc, light.tint, light.ink], `${id} light`);
    assert.deepEqual([dark[`${id}-acc`], dark[`${id}-tint`], dark[`${id}-ink`]], [d.acc, d.tint, d.ink], `${id} dark`);
    for (const bg of ['#ffffff', t.base]) assert.ok(ratio(light.acc, bg) >= 3, `${id} accent on ${bg}: ${ratio(light.acc, bg).toFixed(2)}`);
    assert.ok(ratio(light.ink, light.tint) >= 4.5, `${id} ink on its tint`);
    assert.ok(ratio(d.ink, d.tint) >= 4.5, `${id} dark ink on its tint`);
    assert.ok(ratio(d.acc, dark.base) >= 3, `${id} dark accent on the base`);
    assert.match(css, new RegExp(`\\[data-group="${id}"\\] \\{ --bz-group-acc: var\\(--bz-${id}-acc\\); --bz-group-tint: var\\(--bz-${id}-tint\\); --bz-group-ink: var\\(--bz-${id}-ink\\); \\}`));
    assert.match(css, new RegExp(`:root\\[data-theme="dark"\\] \\[data-group="${id}"\\] \\{ --bz-paper-acc: ${light.acc}; --bz-paper-tint: ${light.tint}; --bz-paper-ink: ${light.ink}; \\}`));
  }
  // Rekenen and Tekenen keep their family's exact colour (the family base), so do the sections that stay
  assert.deepEqual([design.rekenen.light.acc, design.rekenen.dark.acc], [t['learning-acc'], dark['learning-acc']]);
  assert.deepEqual([design.tekenen.light.acc, design.tekenen.dark.acc], [t['creative-acc'], dark['creative-acc']]);
  assert.match(css, /\[data-group="rekenen"\] \{ --bz-group-acc: var\(--bz-learning-acc\);/);
});

test("Buitenspelen (flag 'sectie-buitenspelen'): colours keep contrast in light and dark, and BUITEN_MARK keeps the drawing rules", () => {
  const css = read('web/css/style.css');
  const t = tokens();
  const darkRoot = css.slice(css.indexOf(':root[data-theme="dark"] {'), css.indexOf('\n}', css.indexOf(':root[data-theme="dark"] {')));
  const dark = Object.fromEntries([...darkRoot.matchAll(/--bz-([\w-]+):\s*(#[0-9a-fA-F]{6})\b/g)].map(([, n, v]) => [n, v.toLowerCase()]));
  for (const bg of ['#ffffff', t.base]) assert.ok(ratio(t['buiten-acc'], bg) >= 3, `buiten light acc on ${bg}`);
  assert.ok(ratio(t['buiten-ink'], t['buiten-tint']) >= 4.5, 'buiten light ink on tint');
  assert.ok(ratio(dark['buiten-acc'], dark.base) >= 3, 'buiten dark acc on base');
  assert.ok(ratio(dark['buiten-ink'], dark['buiten-tint']) >= 4.5, 'buiten dark ink on tint');
  assert.match(css, /\[data-group="buiten"\] \{ --bz-group-acc: var\(--bz-buiten-acc\); --bz-group-tint: var\(--bz-buiten-tint\); --bz-group-ink: var\(--bz-buiten-ink\); \}/);
  const main = read('web/js/main.js');
  const m = /const BUITEN_MARK = ([\s\S]*?);\n/.exec(main);
  assert.ok(m, 'BUITEN_MARK in main.js');
  const svg = [...m[1].matchAll(/'([^']*)'/g)].map((x) => x[1]).join('');
  assert.match(svg, /^<svg [^>]*aria-hidden="true"/);
  assert.doesNotMatch(svg, /\sid=|url\(#|style=|<use|href=|<text/);
});
