// Completability (AGENTS.md, Hard rules; #148): every Slangetje round can be eaten up. Every level of
// levels.json (both languages, upright and sideways, full and compact boards) and 60 random rounds
// per kind, tier and language from the generator (generate.js) are played through the game's own
// rules (turn, step) by a careful child (pathDirection) without a single mistake or bump. The
// letters rounds are played until every word of every tier has been eaten at least once.
//
// Slangetje: can every round be eaten up, and does every round end? The completability proof
// (AGENTS.md, Hard rules; #146): every level in levels.json and SOLVABLE_SEEDS random rounds per kind
// and age, in both languages, upright and sideways, full and compact, are eaten up to the end through
// the game's own rules (rules.js turn and step). The two young tiers wrap round and pass through
// themselves, so the game's own guide (pathDirection) does it; the oldest tier has walls and bumping
// into yourself ends the round, and there the test's guide goes for the next thing only when it can
// still reach its own tail afterwards, and else follows its tail the long way round.
//
// Always finishable (Mark, 3 Dec 2026: "games moeten altijd uitspeelbaar zijn"): for an action game
// that means no round that never ends. A bump in the oldest tier is a clear end with a try-again
// card; losing like that is fine. So random children steer every level and random round, and after
// every step the round is over, or the thing to eat now lies on the board where the head can get to
// it (no wall cuts it off), and every round ends, won or bumped, within a step budget. The young
// tiers never bump at all, and from wherever a random child left the snake the guide still eats the
// round up.
//
// SOLVABLE_SEEDS=200 node --test tests/slang.solvable.test.js for a bigger run.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DIRS, OPPOSITE, MODES, START_LENGTH, createRound, turn, step, nextCell, expected, isCorrect, total, pathDirection, canCompact } from '../web/games/slang/rules.js';
import { randomLevel, RANDOM_TIERS, WORDS_BY_TIER, mulberry32 } from '../web/games/slang/generate.js';

const LEVELS = JSON.parse(readFileSync(new URL('../web/games/slang/levels.json', import.meta.url), 'utf8'));
const SEEDS = Number(process.env.SOLVABLE_SEEDS) || 20;
const LANGS = ['nl', 'en'];
const NAMES = Object.keys(DIRS);
const key = (r, c) => `${r},${c}`;
const seedOf = (i) => Math.imul(i + 1, 2654435761) >>> 0 || 1;

/** Every board a level is played on: upright and sideways, full and (for the big boards) compact. */
function* boards(level) {
  for (const landscape of [false, true]) for (const compact of [false, true]) if (!compact || canCompact(level)) yield { landscape, compact };
}

/**
 * The cells of a shortest way from `from` to a cell where `goal` holds, over cells without a wall,
 * past the body as it moves on (the cell k from the tail is free after k + 1 steps), never through a
 * cell in `avoid` (but the goal); the directions, or null.
 */
function way(s, body, from, goal, avoid) {
  const n = body.length;
  const at = new Map(body.map((c, i) => [key(...c), i]));
  const prev = new Map([[key(...from), null]]);
  let todo = [from];
  for (let dist = 1; todo.length; dist++) {
    const next = [];
    for (const c of todo) {
      for (const d of NAMES) {
        const nx = nextCell(s, c, d);
        if (!nx) continue;
        const k = key(...nx);
        if (prev.has(k) || s.walls.has(k) || (avoid.has(k) && !goal(nx))) continue;
        const i = at.get(k);
        if (i !== undefined && i < n - dist) continue; // still body when the head gets there
        prev.set(k, [c, d]);
        if (goal(nx)) {
          const out = [];
          for (let cur = k; prev.get(cur); cur = key(...prev.get(cur)[0])) out.unshift(prev.get(cur)[1]);
          return out;
        }
        next.push(nx);
      }
    }
    todo = next;
  }
  return null;
}

/** The body after walking `dirs` (growing by one on the last step when `grow`). */
function walked(s, body, dirs, grow) {
  const b = body.map((x) => x.slice());
  dirs.forEach((d, i) => {
    b.unshift(nextCell(s, b[0], d));
    if (!(grow && i === dirs.length - 1)) b.pop();
  });
  return b;
}

const tailFree = (s, body) => {
  const tail = body[body.length - 1];
  return way(s, body, body[0], (c) => c[0] === tail[0] && c[1] === tail[1], new Set()) !== null;
};

/**
 * The guide for the oldest tier (walls, bumping into yourself): to the next thing when the snake can
 * still reach its own tail after eating it (or that was the last one), around wrong things when it
 * can and through one (an oops, never an end) when it must; else after its tail, the long way round.
 */
function carefulDirection(s) {
  if (!s.selfHit) return pathDirection(s);
  const body = s.snake;
  const head = body[0];
  const facing = s.queue.length ? s.queue[s.queue.length - 1] : s.dir;
  const wrong = new Set(s.items.filter((it) => !isCorrect(s, it)).map((it) => key(it.r, it.c)));
  const goal = new Set(s.items.filter((it) => isCorrect(s, it)).map((it) => key(it.r, it.c)));
  const legal = NAMES.filter((d) => {
    if (d === OPPOSITE[facing]) return false;
    const nx = nextCell(s, head, d);
    if (!nx || s.walls.has(key(...nx))) return false;
    const i = body.findIndex((b) => b[0] === nx[0] && b[1] === nx[1]);
    return i < 0 || i === body.length - 1;
  });
  if (!legal.length) return null;
  for (const avoid of [wrong, new Set()]) {
    const w = way(s, body, head, (c) => goal.has(key(...c)), avoid);
    if (w && legal.includes(w[0]) && (s.idx + 1 >= total(s) || tailFree(s, walked(s, body, w, true)))) return w[0];
  }
  let best = null;
  for (const d of legal) {
    const after = walked(s, body, [d], false);
    const tail = after[after.length - 1];
    const back = way(s, after, after[0], (c) => c[0] === tail[0] && c[1] === tail[1], new Set());
    const score = (back ? 1000 + back.length : 0) - (wrong.has(key(...after[0])) ? 500 : 0);
    if (!best || score > best.score) best = { d, score };
  }
  return best.d;
}

/** Eat the round up with the guide; returns how it ended. */
function eatUp(s, rng, budget = 6000) {
  let steps = 0;
  while (!s.over && steps < budget) {
    const d = carefulDirection(s);
    if (!d) break;
    turn(s, d) || (s.started = true);
    step(s, rng);
    steps++;
  }
  return { over: s.over, steps };
}

/** Can the head get to the thing to eat now, around the walls (the body moves out of the way)? */
function reachable(s) {
  const want = s.items.find((it) => it.value === expected(s));
  if (!want) return 'the thing to eat now is not on the board';
  const seen = new Set([key(...s.snake[0])]);
  let todo = [s.snake[0]];
  while (todo.length) {
    const next = [];
    for (const c of todo) {
      if (c[0] === want.r && c[1] === want.c) return null;
      for (const d of NAMES) {
        const nx = nextCell(s, c, d);
        if (!nx) continue;
        const k = key(...nx);
        if (seen.has(k) || s.walls.has(k)) continue;
        seen.add(k);
        next.push(nx);
      }
    }
    todo = next;
  }
  return `${want.value} at ${want.r},${want.c} is walled off`;
}

const randomLevels = () => {
  const out = [];
  for (const mode of MODES) for (const tier of RANDOM_TIERS) for (let i = 0; i < SEEDS; i++) out.push(randomLevel(mode, tier, seedOf(i)));
  return out;
};

test(`every level in levels.json, both languages, every board: eaten up to the end by the guide`, () => {
  let rounds = 0;
  for (const l of LEVELS) {
    for (const lang of LANGS) {
      for (const { landscape, compact } of boards(l)) {
        for (const seed of [1, 2, 3, 4, 5]) {
          const rng = mulberry32(l.id * 1000 + seed);
          const s = createRound(l, { lang, rng, landscape, compact });
          const r = eatUp(s, rng);
          assert.equal(r.over, 'done', `level ${l.id} ${lang} ${landscape ? 'sideways' : 'upright'}${compact ? ' compact' : ''} seed ${seed}: ${r.over} after ${r.steps} steps (${s.idx}/${total(s)})`);
          assert.equal(s.idx, total(s));
          rounds++;
        }
      }
    }
  }
  console.log(`slang: ${rounds} rounds of the ${LEVELS.length} levels eaten up`);
});

for (const tier of RANDOM_TIERS) {
  test(`${tier}: ${SEEDS} random rounds per kind, both languages, every board: eaten up to the end by the guide`, () => {
    let most = 0;
    for (const l of randomLevels().filter((x) => x.tier === tier)) {
      for (const lang of LANGS) {
        for (const { landscape, compact } of boards(l)) {
          const rng = mulberry32(l.seed ^ 0x5bd1e995);
          const s = createRound(l, { lang, rng, landscape, compact });
          const r = eatUp(s, rng);
          assert.equal(r.over, 'done', `${l.id} ${lang} ${landscape ? 'sideways' : 'upright'}${compact ? ' compact' : ''}: ${r.over} after ${r.steps} steps (${s.idx}/${total(s)})`);
          most = Math.max(most, r.steps);
        }
      }
    }
    console.log(`slang ${tier}: every random round eaten up, the longest in ${most} steps`);
  });
}

/**
 * A child steering at random (now and then towards the next thing, now and then any way, often not
 * at all) until the round ends. After every step: the next thing to eat is on the board and the head
 * can get to it. Returns how the round ended and the state.
 */
function randomChild(l, lang, landscape, compact, seed, budget) {
  const rng = mulberry32(seed);
  const s = createRound(l, { lang, rng, landscape, compact });
  const where = `${l.id} ${lang} ${landscape ? 'sideways' : 'upright'}${compact ? ' compact' : ''} child ${seed}`;
  turn(s, s.dir);
  let steps = 0;
  while (!s.over && steps < budget) {
    const x = rng();
    if (x < 0.3) {
      const d = pathDirection(s);
      if (d) turn(s, d);
    } else if (x < 0.5) turn(s, NAMES[Math.floor(rng() * 4)]);
    step(s, rng);
    steps++;
    if (!s.over) assert.equal(reachable(s), null, `${where} after ${steps} steps`);
  }
  return { s, steps, where, rng };
}

const CHILDREN = Math.max(2, Math.round(SEEDS / 10));
test(`random children on every level and random round: the next thing is always on the board and reachable, and every round ends`, () => {
  const tally = { done: 0, crash: 0 };
  for (const l of [...LEVELS, ...randomLevels()]) {
    for (const { landscape, compact } of boards(l)) {
      for (let c = 0; c < (typeof l.id === 'number' ? CHILDREN * 2 : 1); c++) {
        const lang = LANGS[(c + (typeof l.id === 'number' ? l.id : l.seed) + (landscape ? 1 : 0)) % 2];
        const { s, steps, where } = randomChild(l, lang, landscape, compact, (typeof l.id === 'number' ? l.id * 7919 : l.seed) + c * 104729 + (landscape ? 13 : 0) + (compact ? 29 : 0), 40000);
        assert.ok(s.over, `${where}: the round did not end in ${steps} steps (${s.idx}/${total(s)})`);
        // a bump ends the round only where bumping is part of the game: walls, an edge without wrap, the body
        if (s.over === 'crash') assert.ok(s.selfHit || !s.wrap || s.walls.size, `${where}: a bump on a board that wraps, without walls`);
        if (!s.selfHit && s.wrap) assert.equal(s.over, 'done', `${where}: the young tiers never end in a bump`);
        tally[s.over]++;
      }
    }
  }
  console.log(`slang: random children ate ${tally.done} rounds up and bumped in ${tally.crash} (then the try-again card)`);
});

test('the young tiers: from wherever a random child left the snake, the guide eats the round up', () => {
  for (const l of [...LEVELS, ...randomLevels()].filter((x) => x.tier !== 'big')) {
    for (const { landscape, compact } of boards(l)) {
      const id = typeof l.id === 'number' ? l.id : l.seed;
      const lang = LANGS[(id + (compact ? 1 : 0)) % 2];
      const { s, where, rng } = randomChild(l, lang, landscape, compact, id * 31 + 7, 15 + (id % 60));
      if (s.over) continue;
      const r = eatUp(s, rng);
      assert.equal(r.over, 'done', `${where}: from step 25 the guide ended ${r.over} (${s.idx}/${total(s)})`);
      assert.ok(s.snake.length >= 2 && s.snake.length <= START_LENGTH + total(s));
    }
  }
});

// ---------- every level, random round and word without a mistake (#179) ----------

const RANDOM = 60;

function eatUpCarefully(level, { lang, landscape = false, compact = false, seed = 1 }, where) {
  const rng = mulberry32(seed);
  const s = createRound(level, { lang, rng, landscape, compact });
  assert.ok(s.items.length > 0, `${where}: nothing on the board`);
  let steps = 0;
  while (!s.over && steps < 4000) {
    const d = pathDirection(s);
    assert.ok(d, `${where}: no safe move at step ${steps}`);
    turn(s, d) || (s.started = true);
    step(s, rng);
    steps++;
  }
  assert.equal(s.over, 'done', `${where}: ended ${s.over} after ${steps} steps (${s.idx}/${total(s)})`);
  assert.equal(s.mistakes, 0, `${where}: mistakes`);
  assert.equal(s.snake.length, START_LENGTH + total(s), `${where}: one longer per bite`);
}

test('every level of levels.json can be eaten up, in both languages, both orientations, full and compact', () => {
  for (const l of LEVELS) {
    for (const lang of LANGS) {
      for (const [landscape, compact] of [[false, false], [true, false], [false, true], [true, true]]) {
        if (compact && !canCompact(l)) continue;
        eatUpCarefully(l, { lang, landscape, compact, seed: l.id }, `level ${l.id} ${lang} ${landscape ? 'side' : 'up'}${compact ? ' compact' : ''}`);
      }
    }
  }
});

for (const mode of MODES) {
  test(`${mode}: ${RANDOM} random rounds per tier and language can be eaten up`, () => {
    for (const tier of RANDOM_TIERS) {
      for (const lang of LANGS) {
        for (let k = 1; k <= RANDOM; k++) {
          const seed = k * 2654435761;
          eatUpCarefully(randomLevel(mode, tier, seed), { lang, landscape: k % 2 === 0, seed: k }, `${lang} ${mode} ${tier} random ${k}`);
        }
      }
    }
  });
}

test('letters: every word of every tier is asked by some random round, and that round can be eaten up', () => {
  for (const tier of RANDOM_TIERS) {
    const left = new Set(WORDS_BY_TIER[tier]);
    for (let k = 1; left.size && k <= 3000; k++) {
      const level = randomLevel('letters', tier, k * 40503);
      if (!level.words.some((w) => left.has(w))) continue;
      for (const lang of LANGS) eatUpCarefully(level, { lang, landscape: k % 2 === 0, seed: k }, `${lang} letters ${tier} seed ${k}`);
      for (const w of level.words) left.delete(w);
    }
    assert.deepEqual([...left], [], `${tier}: words no round asked`);
  }
});
