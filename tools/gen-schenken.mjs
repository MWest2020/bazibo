#!/usr/bin/env node
// Limonade's menu levels (Mark, 2 Dec 2026: "van level 1 en 11 in dezelfde categorie iets moeilijker
// worden" and "kleurveranderingen"): picks, for every menu level, the seed and the kinds of lemonade,
// and writes them to web/games/schenken/levels.js. Run it after changing TIERS or the generator in
// rules.js; the output is the same every run.
//
//   node tools/gen-schenken.mjs
//
// The curve: TIERS[].colours already grows from level 1 to 12; within the same number of kinds, the
// shortest way (minMoves) goes from easy to hard, never shorter than the level before. Level 1 of
// every age is the easiest of its pool. The kinds: a set whose closest pair a colour-blind child still
// tells apart (APART in tools/colour-vision.mjs), as different from the level before as can be, the
// least used kinds of the age first, so every level looks fresh.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { TIERS, TIER_IDS, LEVELS_PER_TIER, makeLevel, minMoves, levelSeed } from '../web/games/schenken/rules.js';
import { FLAVOURS } from '../web/games/schenken/art.js';
import { closestPair, APART } from './colour-vision.mjs';

const OUT = fileURLToPath(new URL('../web/games/schenken/levels.js', import.meta.url));
const POOL = { t1: 200, t2: 160, t3: 60 }; // seeds tried per level

/** Every set of `c` kinds that is far enough apart, in a fixed order. */
function palettesOf(c) {
  const out = [];
  for (let m = 0; m < 1 << FLAVOURS.length; m++) {
    const s = FLAVOURS.map((_, i) => i).filter((i) => (m >> i) & 1);
    if (s.length === c && closestPair(s.map((i) => FLAVOURS[i].colour)) >= APART[c]) out.push(s);
  }
  return out;
}

const quantile = (sorted, q) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(q * (sorted.length - 1))))];

const result = {};
for (const tier of TIER_IDS) {
  const t = TIERS[tier];
  const picks = [];
  const used = new Array(FLAVOURS.length).fill(0);
  let prevMin = 0;
  for (let n = 1; n <= LEVELS_PER_TIER; n++) {
    const id = `${tier}-${n}`;
    const c = t.colours[n - 1];
    // where this level sits among the levels with the same number of kinds
    const group = t.colours.map((x, i) => [x, i]).filter(([x]) => x === c).map(([, i]) => i);
    const i = group.indexOf(n - 1);
    const lo = n === 1 ? 0 : 0.15;
    const q = group.length > 1 ? lo + ((0.95 - lo) * i) / (group.length - 1) : 0.5;
    const pool = [];
    for (let k = 0; k < POOL[tier]; k++) {
      let lv;
      try {
        lv = makeLevel({ colours: c, cap: t.cap, empty: t.empty, seed: levelSeed(id, k) });
      } catch {
        continue;
      }
      const min = minMoves(lv.glasses, t.cap);
      if (min === null) throw new Error(`${id} seed ${k}: minMoves ran out of budget; raise it rather than drop hard levels`);
      pool.push({ k, min });
    }
    if (!pool.length) throw new Error(`${id}: no level made from ${POOL[tier]} seeds`);
    const target = Math.max(prevMin, quantile(pool.map((p) => p.min).sort((a, b) => a - b), q));
    const fit = pool.filter((p) => p.min >= target).sort((a, b) => a.min - b.min || a.k - b.k);
    const best = fit[0] || pool.sort((a, b) => b.min - a.min || a.k - b.k)[0];
    if (best.min < prevMin) throw new Error(`${id}: nothing as hard as the level before (${prevMin})`);
    prevMin = best.min;
    // the kinds: least like the level before, then the least used, then a rotation
    const prev = picks[n - 2]?.palette || [];
    const before = picks.slice(-2).map((p) => p.palette.join());
    const options = palettesOf(c);
    const score = (s) => [s.filter((f) => prev.includes(f)).length, before.includes(s.join()) ? 1 : 0, s.reduce((a, f) => a + used[f], 0)];
    const lexLess = (a, b) => {
      for (let x = 0; x < a.length; x++) if (a[x] !== b[x]) return a[x] < b[x];
      return false;
    };
    let palette = null;
    let bestScore = null;
    options.forEach((s, j) => {
      const sc = [...score(s), (j - n * 5 + options.length * 99) % options.length];
      if (!bestScore || lexLess(sc, bestScore)) [palette, bestScore] = [s, sc];
    });
    for (const f of palette) used[f]++;
    // the order inside the level: shift so the first kind is not always the same
    const shift = n % palette.length;
    palette = [...palette.slice(shift), ...palette.slice(0, shift)];
    picks.push({ k: best.k, palette, min: best.min });
    console.log(`${id}: ${c} kinds, shortest way ${best.min} (seed ${best.k}), ${palette.map((f) => FLAVOURS[f].id).join(' ')}`);
  }
  result[tier] = picks;
}

const body = TIER_IDS.map((tier) => `  ${tier}: Object.freeze([\n${result[tier].map((p) => `    Object.freeze({ k: ${p.k}, palette: Object.freeze([${p.palette.join(', ')}]), min: ${p.min} }),`).join('\n')}\n  ]),`).join('\n');
writeFileSync(
  OUT,
  `// Limonade's menu levels, written by tools/gen-schenken.mjs (do not edit by hand): for every level its
// seed (levelSeed(id, k) in rules.js), its kinds of lemonade (FLAVOURS indexes, colour k of the level
// is palette[k]) and the fewest pours that finish it (min, checked by tests/schenken.test.js).
export const LEVELS = Object.freeze({
${body}
});
`,
);
