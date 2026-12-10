// Writes web/css/groot.css: the large-screen tier (docs/reference/large-screens.md). On a classroom
// display (1080p or 4K, seen from 2 to 3 metres) the whole app is drawn larger by one factor,
// --bz-ui (1.5 on 1920x1080, 2 on 2560x1440, 3 on 3840x2160; set in the tiers below), as if the screen
// were a 1280x720 laptop: every px length of style.css and of every game's stylesheet comes again
// here as calc(<px> * var(--bz-ui)), and the root font size grows by the same factor, so rem and em
// follow. Unlike CSS zoom, the layout stays in real CSS pixels, so getBoundingClientRect, clientWidth,
// pointer coordinates and canvas sizes keep agreeing in every WebView (old ones too).
//
// Every rule sits behind `html.groot-scherm`, which main.js sets only while the release flag
// 'groot-scherm' is on and the screen matches LARGE_QUERY (web/js/groot.js): phones and tablets
// never match, so for them nothing changes. The selectors are wrapped in :where(), so each rule
// keeps its own specificity, and for every property family that has a px length somewhere, every
// rule that sets that family comes again here in its own order (px scaled, the rest as it was):
// the cascade between them is the same as in the original sheets, only larger.
//
// Run: node tools/gen-groot-css.mjs (also `npm run groot`); tests/groot.test.js fails when the file
// is stale. Then `npm run stamp`.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TIERS, LARGE_QUERY } from '../web/js/groot.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'web', 'css', 'groot.css');

/** The stylesheets in the order index.html loads them (style.css first, then each game's). */
export function sheets(html = readFileSync(join(ROOT, 'web', 'index.html'), 'utf8')) {
  return [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+\.css)"[^>]*data-app-styles/g)].map((m) => join(ROOT, 'web', m[1]));
}

/** CSS text without comments (strings kept). */
function stripComments(css) {
  let out = '';
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    if (c === '"' || c === "'") {
      const j = endOfString(css, i);
      out += css.slice(i, j + 1);
      i = j;
    } else if (c === '/' && css[i + 1] === '*') {
      const j = css.indexOf('*/', i + 2);
      i = j < 0 ? css.length : j + 1;
    } else out += c;
  }
  return out;
}

function endOfString(s, i) {
  const q = s[i];
  for (let j = i + 1; j < s.length; j++) {
    if (s[j] === '\\') j++;
    else if (s[j] === q) return j;
  }
  return s.length - 1;
}

/** Splits `s` on `sep` at the top level (not inside brackets, parentheses or strings). */
export function splitTop(s, sep) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '"' || c === "'") i = endOfString(s, i);
    else if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
    else if (c === sep && depth === 0) {
      parts.push(s.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(s.slice(start));
  return parts.map((p) => p.trim()).filter(Boolean);
}

/** The rules of a stylesheet, in order: { at: [@media/@supports/@container preludes], selector, decls: [[prop, value]] }.
 *  @keyframes and @font-face are left out (an animation keeps its own px). */
export function parse(css) {
  const text = stripComments(css);
  const rules = [];
  const walk = (s, at) => {
    let i = 0;
    while (i < s.length) {
      const open = nextBrace(s, i);
      if (open < 0) break;
      const head = s.slice(i, open).trim();
      const close = matching(s, open);
      const body = s.slice(open + 1, close);
      if (head.startsWith('@')) {
        if (/^@(media|supports|container)\b/.test(head)) walk(body, [...at, head]);
        // @keyframes, @font-face, @page: not scaled
      } else if (head) {
        const decls = splitTop(body, ';').map((d) => {
          const k = d.indexOf(':');
          return k < 0 ? null : [d.slice(0, k).trim(), d.slice(k + 1).trim()];
        }).filter(Boolean);
        rules.push({ at, selector: head.replace(/\s+/g, ' '), decls });
      }
      i = close + 1;
    }
  };
  walk(text, []);
  return rules;
}

function nextBrace(s, i) {
  for (let j = i; j < s.length; j++) {
    if (s[j] === '"' || s[j] === "'") j = endOfString(s, j);
    else if (s[j] === '{') return j;
  }
  return -1;
}

function matching(s, open) {
  let depth = 0;
  for (let j = open; j < s.length; j++) {
    if (s[j] === '"' || s[j] === "'") j = endOfString(s, j);
    else if (s[j] === '{') depth++;
    else if (s[j] === '}' && --depth === 0) return j;
  }
  return s.length;
}

/** A property's family: the longhands a shorthand resets belong to it (padding-left to padding),
 *  so a rule that sets one of them comes again in the same order. */
export function family(prop) {
  const p = prop.toLowerCase();
  if (p.startsWith('--')) return p;
  if (/^(top|right|bottom|left|inset)(-|$)/.test(p)) return 'inset';
  if (/^(row-gap|column-gap|gap|grid-gap|grid-row-gap|grid-column-gap)$/.test(p)) return 'gap';
  if (/^(min|max|line|letter|word|text|box|flex|scroll|border-spacing|outline-offset|background-size|background-position|mask|transform|translate)/.test(p)) {
    if (p.startsWith('flex')) return 'flex';
    if (p.startsWith('background')) return 'background';
    if (p.startsWith('mask')) return 'mask';
    if (p.startsWith('scroll-padding')) return 'scroll-padding';
    if (p.startsWith('scroll-margin')) return 'scroll-margin';
    return p;
  }
  if (p.startsWith('border') && p.includes('radius')) return 'border-radius';
  if (p === 'font' || p === 'font-size') return 'font';
  return p.split('-')[0];
}

const PX = /(-?\d*\.?\d+)px\b/g;
const hasPx = (v) => /\d(\.\d+)?px\b/.test(v.replace(/url\([^)]*\)/g, ''));

/** The value with every px length scaled by var(--bz-ui) (url() contents left alone). */
export function scale(value) {
  const urls = [];
  const v = value.replace(/url\([^)]*\)/g, (u) => `\u0000${urls.push(u) - 1}\u0000`);
  const scaled = v.replace(PX, (m, n) => (Number(n) === 0 ? m : `calc(${n}px * var(--bz-ui))`));
  return scaled.replace(/\u0000(\d+)\u0000/g, (_, k) => urls[Number(k)]);
}

/** `sel` behind html.groot-scherm, its specificity unchanged. */
export function scope(sel) {
  return splitTop(sel, ',').map((s) => {
    const m = s.match(/^(html|:root)((?:[.:#[][^\s>+~]*)?)(.*)$/);
    if (m) return `${m[1]}${m[2]}:where(.groot-scherm)${m[3]}`;
    return `:where(html.groot-scherm) ${s}`;
  }).join(', ');
}

export { TIERS, LARGE_QUERY };

export function generate(files = sheets()) {
  return generateFrom(files.map((f) => ({ name: relative(join(ROOT, 'web'), f), css: readFileSync(f, 'utf8') })));
}

/** groot.css from the sheets' texts, in their order: [{ name, css }]. */
export function generateFrom(sources) {
  const all = sources.map(({ name, css }) => ({ name, rules: parse(css) }));
  const families = new Set();
  for (const { rules } of all) for (const r of rules) for (const [p, v] of r.decls) if (hasPx(v)) families.add(family(p));
  const out = [
    '/* Generated by tools/gen-groot-css.mjs from style.css and the games\' stylesheets, do not edit: the large-screen tier (docs/reference/large-screens.md), only while js/groot.js sets html.groot-scherm. */',
  ];
  for (const t of TIERS) out.push(`@media ${t.query} { :root:where(.groot-scherm) { --bz-ui: ${t.ui}; } }`);
  out.push(':root:where(.groot-scherm) { font-size: calc(100% * var(--bz-ui, 1)); }');
  let n = 0;
  for (const { name, rules } of all) {
    out.push(`/* ${name} */`);
    for (const r of rules) {
      const decls = r.decls.filter(([p]) => families.has(family(p)));
      if (!decls.length) continue;
      const body = decls.map(([p, v]) => `${p}: ${scale(v)}`).join('; ');
      let rule = `${scope(r.selector)} { ${body}; }`;
      for (const at of [...r.at].reverse()) rule = `${at} { ${rule} }`;
      out.push(rule);
      n++;
    }
  }
  return { css: `${out.join('\n')}\n`, rules: n };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { css, rules } = generate();
  writeFileSync(OUT, css);
  console.log(`wrote ${relative(ROOT, OUT)}: ${rules} rules, ${(css.length / 1024).toFixed(0)} KB`);
}
