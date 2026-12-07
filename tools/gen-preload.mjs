// The home screen's modules as <link rel="modulepreload"> in web/index.html, so the browser asks for
// all of them at once instead of discovering them import by import (each level of imports costs a
// round trip; on a slow phone network that is half a second each). The list is every module main.js
// imports statically, all the way down: what the home screen needs (docs/reference/first-load.md).
// The games' own code is not in it: that comes on demand (web/js/game-loaders.js).
// `npm test` (tests/tile-art.test.js) fails when the list in index.html differs; run `npm run tiles`
// (this tool and gen-tile-art.mjs), then `npm run stamp`.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const WEB = fileURLToPath(new URL('../web/', import.meta.url));
const INDEX = resolve(WEB, 'index.html');
export const START = '<!-- modulepreload: written by tools/gen-preload.mjs (npm run tiles), the home screen\'s modules -->';
export const END = '<!-- /modulepreload -->';

/** Every module main.js imports statically (not `import()`), in the order they are first met. */
export function homeModules() {
  const seen = [];
  const walk = (file) => {
    if (seen.includes(file)) return;
    seen.push(file);
    const src = readFileSync(file, 'utf8');
    const re = /(?:^|\n)\s*(?:import|export)\s[^;'"]*?from\s*['"]([^'"]+)['"]|(?:^|\n)\s*import\s*['"]([^'"]+)['"]/g;
    for (let m = re.exec(src); m; m = re.exec(src)) {
      const spec = m[1] || m[2];
      if (spec.startsWith('.')) walk(resolve(dirname(file), spec));
    }
  };
  walk(resolve(WEB, 'js/main.js'));
  return seen.map((f) => relative(WEB, f).split('\\').join('/'));
}

/** The block for index.html (main.js itself is loaded by its own script tag, and preloaded first). */
export function preloadBlock() {
  return [START, ...homeModules().map((m) => `  <link rel="modulepreload" href="${m}">`), `  ${END}`].join('\n');
}

export function withPreload(html) {
  const a = html.indexOf(START);
  const b = html.indexOf(END);
  if (a < 0 || b < a) throw new Error('web/index.html: no modulepreload block');
  return html.slice(0, a) + preloadBlock() + html.slice(b + END.length);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const html = readFileSync(INDEX, 'utf8');
  const out = withPreload(html);
  if (out !== html) writeFileSync(INDEX, out);
  console.log(`web/index.html: ${homeModules().length} modules preloaded${out === html ? ' (unchanged)' : ''}`);
}
