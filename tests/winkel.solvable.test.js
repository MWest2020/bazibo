// Winkeltje (Little Shop) can always be finished (AGENTS.md, Hard rules: every level can be finished).
// Every round the game ships or generates, in both currencies (euro, and US dollars behind the
// release flag winkel-dollar) and with and without the notes (winkel-briefjes): every fixed round of
// the menu and 200 random rounds per tier. For every question a child is played through with the
// game's own rules: the right money laid one piece at a time from the purse (or the till) is judged
// right; a child who lays too little is shown pieces that are in the purse and make it right; a
// child who lays too much is shown what to take back; a budget always has a pair that fits. And
// every piece in a purse is money of that currency.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TIERS,
  TIER_IDS,
  ROUNDS_PER_TIER,
  ROUND_LEN,
  CURRENCIES,
  CURRENCY_IDS,
  ITEMS,
  hashSeed,
  makeRound,
  kindsFor,
  total,
  left,
  lay,
  takeBack,
  judge,
  judgeBasket,
  fittingPairs,
  countUp,
} from '../web/games/winkel/rules.js';

const SEEDS = 200;
const seedOf = (i) => (Math.imul(i + 1, 2654435761) >>> 0) || 1;

/** Lay `pieces` one by one from the purse; fails the test when one is not there. */
function layAll(q, laid, pieces, label) {
  let out = laid;
  for (const d of pieces) {
    const next = lay(q, out, d);
    assert.ok(next, `${label}: ${d} is not in the purse (${JSON.stringify(left(q.wallet, out))})`);
    out = next;
  }
  return out;
}

/** Apply what `judge` showed (take `back`, lay `ghosts`, or take `extra` back) and judge again. */
function followHelp(q, laid, res, label) {
  let out = laid;
  if (res.why === 'over' && res.extra) {
    for (const i of [...res.extra].sort((a, b) => b - a)) out = takeBack(out, i);
  } else {
    for (const i of [...(res.back || [])].sort((a, b) => b - a)) out = takeBack(out, i);
    out = layAll(q, out, res.ghosts || [], `${label} (help)`);
  }
  return out;
}

/** One question played through: right first time, too little then helped, too much then helped. */
function playQuestion(q, tier, currency, label) {
  for (const it of q.items) {
    const item = ITEMS.find((i) => i.id === it.id);
    assert.ok(item && it.price >= item.lo && it.price <= item.hi, `${label}: ${it.id} for ${it.price}`);
  }
  assert.equal(q.cur, currency, `${label}: the question's currency`);
  if (q.ask === 'basket') {
    const fits = fittingPairs(q.items, q.budget);
    assert.ok(fits.length >= 1, `${label}: no pair fits ${q.budget}`);
    assert.ok(judgeBasket(q, q.best).ok, `${label}: the shown pair does not fit`);
    return;
  }
  const money = new Set([...CURRENCIES[currency].coins, ...CURRENCIES[currency].notes]);
  for (const d of Object.keys(q.wallet)) assert.ok(money.has(Number(d)), `${label}: ${d} is not ${currency} money`);
  assert.equal(total(q.solution), q.target, `${label}: the solution adds up`);
  // the child pays it right, one piece at a time
  const right = layAll(q, [], q.solution, label);
  assert.deepEqual(judge(q, right), { ok: true }, `${label}: the right money is not judged right`);
  if (q.ask === 'change') assert.equal(countUp(q.price, q.solution).at(-1), q.paid, `${label}: counting up ends on what was paid`);
  // too little (all but the biggest piece): the help makes it right with what is in the purse
  const short = right.slice(1);
  const res = judge(q, short);
  assert.equal(res.why, 'short', label);
  assert.deepEqual(judge(q, followHelp(q, short, res, label)), { ok: true }, `${label}: too little, then the help`);
  // too much (the right money and one more piece, if the purse has one): the help makes it right
  const extra = Object.keys(q.wallet).map(Number).find((d) => left(q.wallet, right)[d] > 0);
  if (extra) {
    const over = [...right, extra];
    const r2 = judge(q, over);
    assert.equal(r2.why, 'over', label);
    assert.deepEqual(judge(q, followHelp(q, over, r2, label)), { ok: true }, `${label}: too much, then the help`);
  }
  if (tier === 't1') {
    assert.equal(q.target % 100, 0, `${label}: whole ${currency}`);
    assert.ok(q.target <= 900, `${label}: up to 9`);
  }
  if (tier === 't2') assert.ok(q.target <= 2000, `${label}: up to 20`);
  if (tier === 't3') assert.ok(q.target < 2000, label);
}

for (const currency of CURRENCY_IDS) {
  for (const notes of [false, true]) {
    test(`every round can be finished: ${currency}${notes ? ' with the notes' : ''}, the fixed rounds and ${SEEDS} random per tier`, () => {
      let n = 0;
      for (const tier of TIER_IDS) {
        const rounds = [];
        for (let k = 1; k <= ROUNDS_PER_TIER; k++) rounds.push([`${tier}-${k}`, makeRound({ tier, seed: hashSeed(`winkel:${tier}-${k}`), round: k, currency, notes })]);
        for (let s = 0; s < SEEDS; s++) rounds.push([`${tier} seed ${seedOf(s)}`, makeRound({ tier, seed: seedOf(s), currency, notes })]);
        for (const [label, qs] of rounds) {
          assert.equal(qs.length, ROUND_LEN, label);
          qs.forEach((q, i) => {
            playQuestion(q, tier, currency, `${currency}${notes ? '+notes' : ''} ${label} q${i + 1} ${q.kind}`);
            n++;
          });
        }
      }
      assert.equal(n, TIER_IDS.length * (ROUNDS_PER_TIER + SEEDS) * ROUND_LEN);
    });
  }
}

test('the kinds of question per currency: dollars never ask for a 2, the notes bring the note of 5 to 3-5', () => {
  for (const tier of TIER_IDS) {
    for (let r = 0; r <= ROUNDS_PER_TIER; r++) {
      assert.ok(!kindsFor(tier, r, { currency: 'usd' }).includes('twos'), `${tier} ${r}: twos in dollars`);
      assert.ok(!kindsFor(tier, r, { currency: 'usd', notes: true }).includes('twos'));
      assert.ok(!kindsFor(tier, r).includes('notes'), `${tier} ${r}: notes without the flag`);
      assert.equal(kindsFor(tier, r).length, ROUND_LEN);
    }
  }
  assert.ok(kindsFor('t1', 2, { notes: true }).includes('notes'));
  assert.ok(kindsFor('t1', 0, { notes: true }).includes('notes'));
  assert.ok(kindsFor('t1', 1, { notes: true }).every((k) => k === 'count'), 'round 1 of 3-5 stays counting');
  // the note of 5 is always needed: the price is more than the ones in the purse make
  for (const currency of CURRENCY_IDS) {
    for (let s = 0; s < SEEDS; s++) {
      for (const q of makeRound({ tier: 't1', seed: seedOf(s), currency, notes: true }).filter((x) => x.kind === 'notes')) {
        assert.ok(q.solution.includes(500), `${currency}: ${q.target} without the note`);
        assert.ok(q.target > (q.wallet[100] || 0) * 100);
      }
    }
  }
  // with the notes, change is sometimes for a note of 20, and the till can give it
  const paid = new Set();
  for (const currency of CURRENCY_IDS) for (let s = 0; s < SEEDS; s++) for (const q of makeRound({ tier: 't3', seed: seedOf(s), currency, notes: true })) if (q.ask === 'change') {
    paid.add(q.paid);
    if (q.paid === 2000) assert.ok(q.price >= 1000 && q.target < 1000, `${currency}: ${q.price} for a note of 20`);
  }
  assert.deepEqual([...paid].sort((a, b) => a - b), [500, 1000, 2000]);
  for (let s = 0; s < SEEDS; s++) for (const q of makeRound({ tier: 't3', seed: seedOf(s) })) if (q.ask === 'change') assert.ok(q.paid !== 2000, 'a note of 20 without the flag');
  assert.ok(TIERS.t1 && TIERS.t3);
});
