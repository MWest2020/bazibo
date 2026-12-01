// Steen, papier, schaar (Rock, Paper, Scissors): every outcome and its picture, best of 3 and 5,
// ties counting for nobody, and the friends' habits (seeded).
import test from 'node:test';
import assert from 'node:assert/strict';
import { HANDS, BEATS, FRIENDS, outcome, why, winsNeeded, newMatch, play, pick, rng } from '../web/games/sps/rules.js';
import { meta } from '../web/games/sps/meta.js';
import { sanitizePayload } from '../web/js/transfer.js';

test('all nine outcomes: stone beats scissors, scissors beat paper, paper beats stone', () => {
  const want = {
    'steen steen': 'tie', 'steen papier': 'lose', 'steen schaar': 'win',
    'papier steen': 'win', 'papier papier': 'tie', 'papier schaar': 'lose',
    'schaar steen': 'lose', 'schaar papier': 'win', 'schaar schaar': 'tie',
  };
  for (const a of HANDS) for (const b of HANDS) assert.equal(outcome(a, b), want[`${a} ${b}`], `${a} vs ${b}`);
  // every hand beats exactly one and loses to exactly one
  for (const a of HANDS) {
    assert.equal(HANDS.filter((b) => outcome(a, b) === 'win').length, 1);
    assert.equal(HANDS.filter((b) => outcome(a, b) === 'lose').length, 1);
  }
  assert.throws(() => outcome('steen', 'putje'));
});

test('the picture names the winning hand, what it does and the losing hand, the same both ways round', () => {
  assert.deepEqual(why('steen', 'schaar'), { winner: 'steen', verb: 'blunts', loser: 'schaar' });
  assert.deepEqual(why('steen', 'papier'), { winner: 'papier', verb: 'wraps', loser: 'steen' });
  assert.deepEqual(why('papier', 'schaar'), { winner: 'schaar', verb: 'cuts', loser: 'papier' });
  for (const a of HANDS) {
    assert.equal(why(a, a), null);
    for (const b of HANDS) if (a !== b) assert.deepEqual(why(a, b), why(b, a));
  }
  for (const [w, l] of Object.entries(BEATS)) assert.equal(why(w, l).loser, l);
});

test('best of 3 ends at 2 wins, best of 5 at 3; a tie counts for nobody', () => {
  assert.equal(winsNeeded(3), 2);
  assert.equal(winsNeeded(5), 3);
  let m = newMatch('otter', 3);
  m = play(m, 'steen', 'steen');
  assert.deepEqual([m.kid, m.them, m.done], [0, 0, false]);
  m = play(m, 'steen', 'schaar');
  m = play(m, 'steen', 'papier');
  assert.deepEqual([m.kid, m.them, m.done], [1, 1, false]);
  m = play(m, 'schaar', 'papier');
  assert.deepEqual([m.kid, m.them, m.done, m.winner], [2, 1, true, 'kid']);
  assert.equal(play(m, 'steen', 'schaar'), m, 'a finished match stays finished');
  let five = newMatch('uil', 5);
  for (let k = 0; k < 3; k++) five = play(five, 'schaar', 'steen');
  assert.deepEqual([five.them, five.done, five.winner], [3, true, 'friend']);
  assert.equal(five.history.length, 3);
  assert.throws(() => newMatch('otter', 4));
});

test('the habits: the otter is fair, the owl loves the stone, the frog copies the last hand', () => {
  const r = rng(12345);
  const count = (friend, hist = []) => {
    const c = { steen: 0, papier: 0, schaar: 0 };
    for (let k = 0; k < 3000; k++) c[pick(friend, hist, r)]++;
    return c;
  };
  const o = count('otter');
  for (const h of HANDS) assert.ok(o[h] > 850 && o[h] < 1150, `otter ${h} ${o[h]}`);
  const u = count('uil');
  assert.ok(u.steen > 1350 && u.steen < 1650, `owl stone ${u.steen}`);
  const k = count('kikker', [{ kid: 'papier', friend: 'steen' }]);
  assert.ok(k.papier > 2300, `frog copies papier ${k.papier}`);
  for (const f of FRIENDS) for (let s = 1; s <= 200; s++) assert.ok(HANDS.includes(pick(f, [{ kid: 'schaar' }], rng(s))));
  // a child who plays what beats its own last hand wins most rounds against the frog
  let wins = 0;
  let losses = 0;
  const rr = rng(7);
  let m = newMatch('kikker', 5);
  let last = 'steen';
  for (let n = 0; n < 2000; n++) {
    const mine = Object.keys(BEATS).find((h) => BEATS[h] === last);
    const theirs = pick('kikker', m.history, rr);
    const res = outcome(mine, theirs);
    if (res === 'win') wins++;
    if (res === 'lose') losses++;
    m = { ...m, history: [...m.history, { kid: mine, friend: theirs }] };
    last = mine;
  }
  assert.ok(wins > 2.5 * losses, `spotting the frog's habit wins ${wins} to ${losses}`);
});

test('the free part: the otter, first to 2; the full version adds the owl, the frog and best of 5', () => {
  assert.equal(meta.group, 'board');
  assert.equal(meta.isLocked({ friend: 'otter', best: 3 }, false), false);
  assert.equal(meta.isLocked({ friend: 'uil', best: 3 }, false), true);
  assert.equal(meta.isLocked({ friend: 'otter', best: 5 }, false), true);
  assert.equal(meta.isLocked({ best: 5 }, false), true);
  assert.equal(meta.isLocked({ friend: 'kikker', best: 5 }, true), false);
  const out = sanitizePayload(JSON.parse('{"games":{"sps":{"stars":{"wins-otter":4},"lastFriend":"uil","best":5,"count":false}}}'));
  assert.deepEqual(out.games.sps, { stars: { 'wins-otter': 4 }, lastFriend: 'uil', best: 5, count: false });
});
