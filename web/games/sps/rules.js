// Steen, papier, schaar (Rock, Paper, Scissors): the rules, pure (tested in tests/sps.test.js). The
// game is old and belongs to everyone. The child plays a friendly animal: first to 2 wins (best of
// 3) or first to 3 (best of 5); a tie counts for nobody and is simply played again. Every outcome
// is explained by a picture (`why`: the stone blunts the scissors, the paper wraps the stone, the
// scissors cut the paper), so a child who cannot read sees who won and why.
//
// The friends each have a habit (`pick`, seeded): the otter picks at random, the owl loves the stone
// (half of the time), the frog copies what the child played last. An older child who spots the
// habit wins more often; that is the whole trick, and the only thing to learn.

export const HANDS = Object.freeze(['steen', 'papier', 'schaar']);
// what beats what, and the picture that tells it
export const BEATS = Object.freeze({ steen: 'schaar', papier: 'steen', schaar: 'papier' });
export const WHY = Object.freeze({ steen: 'blunts', papier: 'wraps', schaar: 'cuts' });
export const FRIENDS = Object.freeze(['otter', 'uil', 'kikker']);
export const BEST = Object.freeze([3, 5]);

export const winsNeeded = (best) => Math.floor(best / 2) + 1;

/** 'win', 'lose' or 'tie', for the child's hand against the friend's. */
export function outcome(kid, friend) {
  if (!HANDS.includes(kid) || !HANDS.includes(friend)) throw new Error(`no hand ${kid} / ${friend}`);
  if (kid === friend) return 'tie';
  return BEATS[kid] === friend ? 'win' : 'lose';
}

/** The picture that explains a round: { winner, verb, loser } (null for a tie). */
export function why(kid, friend) {
  if (kid === friend) return null;
  const winner = BEATS[kid] === friend ? kid : friend;
  const loser = winner === kid ? friend : kid;
  return { winner, verb: WHY[winner], loser };
}

export function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The friend's hand, from its habit; `history` is the rounds so far ([{ kid, friend }]). */
export function pick(friend, history, r) {
  const x = r();
  if (friend === 'uil') return x < 0.5 ? 'steen' : x < 0.75 ? 'papier' : 'schaar';
  if (friend === 'kikker' && history.length) {
    // copies the child's last hand, now and then a surprise
    if (x < 0.8) return history[history.length - 1].kid;
    return HANDS[Math.floor(r() * 3)];
  }
  return HANDS[Math.min(2, Math.floor(x * 3))];
}

/** A match: { best, friend, history, kid (wins), friendWins, done, winner }. */
export function newMatch(friend, best) {
  if (!FRIENDS.includes(friend) || !BEST.includes(best)) throw new Error(`no match ${friend} ${best}`);
  return { friend, best, history: [], kid: 0, them: 0, done: false, winner: null };
}

/** One round: the child's hand and the friend's. Ties count for nobody. */
export function play(match, kid, friend) {
  if (match.done) return match;
  const o = outcome(kid, friend);
  const m = { ...match, history: [...match.history, { kid, friend, o }] };
  if (o === 'win') m.kid += 1;
  if (o === 'lose') m.them += 1;
  const need = winsNeeded(match.best);
  if (m.kid >= need || m.them >= need) {
    m.done = true;
    m.winner = m.kid >= need ? 'kid' : 'friend';
  }
  return m;
}
