// Wie hoort bij wie?: every round can be finished under the game's own rules (AGENTS.md: completability). A child who
// remembers every card it saw finishes in at most twice the pairs' turns (three stars are reachable); a child who
// turns cards at random also always finishes (nothing can be lost, no dead end).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIER_IDS, ROUNDS_PER_TIER, fixedRound, makeRound, startGame, flip, hide, mustHide, canFlip, familyOf, starsFor, rng } from '../web/games/wiebijwie/rules.js';

function rememberer(round) {
  let g = startGame(round);
  const seen = new Map(); // index -> animal
  let guard = 0;
  while (!g.over && guard++ < 500) {
    if (mustHide(g)) g = hide(g);
    // a known pair first
    let pair = null;
    for (const [i, a] of seen) for (const [j, b] of seen) if (i < j && !g.cards[i].found && !g.cards[j].found && familyOf(a) === familyOf(b)) pair = [i, j];
    if (pair) {
      g = flip(flip(g, pair[0]).game, pair[1]).game;
      continue;
    }
    const i = g.cards.findIndex((c, k) => !c.found && !seen.has(k));
    let r = flip(g, i);
    seen.set(i, g.cards[i].animal);
    g = r.game;
    const match = [...seen].find(([k, a]) => k !== i && !g.cards[k].found && familyOf(a) === familyOf(g.cards[i].animal));
    const j = match ? match[0] : g.cards.findIndex((c, k) => !c.found && k !== i && !seen.has(k));
    r = flip(g, j);
    seen.set(j, g.cards[j].animal);
    g = r.game;
  }
  return g;
}

test('every menu round: a child who remembers finishes, three stars reachable', () => {
  for (const tier of TIER_IDS) for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
    const round = fixedRound(`${tier}-${r}`);
    const g = rememberer(round);
    assert.ok(g.over, `${tier}-${r}`);
    assert.equal(starsFor(g.turns, round.cards.length / 2), 3, `${tier}-${r}: ${g.turns} turns`);
  }
});

test('300 seeds per tier: a child turning cards at random always finishes', () => {
  for (const tier of TIER_IDS) for (let seed = 1; seed <= 300; seed++) {
    const round = makeRound({ tier, seed });
    let g = startGame(round);
    const rand = rng(seed * 31);
    let n = 0;
    while (!g.over && n++ < 20000) {
      if (mustHide(g)) {
        g = hide(g);
        continue;
      }
      const free = g.cards.map((_, k) => k).filter((k) => canFlip(g, k));
      g = flip(g, free[Math.floor(rand() * free.length)]).game;
    }
    assert.ok(g.over, `${tier} seed ${seed}`);
  }
});
