// Beweegdisco (web/games/beweeg/): every move is safe for 3-10 and has a picture and words in both
// languages; a session has its warm-up and cool-down, never the same move twice in a row, never two
// bouncy moves in a row, no jumping in the calm mode, a freeze in the active one, and lasts 2 to 5
// minutes at every song's tempo; where a session is at a beat; the free part; what is saved.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MOVES, MOVE_IDS, LENGTHS, LENGTH_IDS, MODES, WARM_UP, COOL_DOWN, BEATS_PER_MOVE, PREVIEW_BEATS, CALM_BPM, makeSession, durationSec, bpmFor, positionAt, startOf } from '../web/games/beweeg/plan.js';
import { MOVE_ART, moveSvg, tileSvg, howSvg } from '../web/games/beweeg/art.js';
import { meta } from '../web/games/beweeg/meta.js';
import { SONGS, SONG_IDS } from '../web/games/disco/songs.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/beweeg/strings.js';
import '../web/games/disco/strings.js';
import { sanitizePayload } from '../web/js/transfer.js';

// Moves that need nothing but room around you; never a headstand, a roll, a chair, a partner or a ball.
const SAFE = new Set(['march', 'arms', 'tall', 'toes', 'breathe', 'sway', 'clap', 'spin', 'shake', 'freeze', 'jump', 'star', 'hop']);

test('every move: safe, a calm, lively or bouncy energy, a picture, a word and a line in both languages', () => {
  const s = allStrings();
  for (const id of MOVE_IDS) {
    assert.ok(SAFE.has(id), `${id} is not on the safe list`);
    assert.ok([1, 2, 3].includes(MOVES[id].energy));
    assert.ok(MOVE_ART[id], `${id} has a picture`);
    assert.ok(!/\sid=|url\(#|style=|<text|NaN|undefined/.test(moveSvg(id)), `${id}: a clean picture`);
    for (const l of ['nl', 'en', 'de']) assert.ok(s[l][`beweeg.move.${id}`] && s[l][`beweeg.how.${id}`], `${id} in ${l}`);
  }
  assert.equal(new Set(MOVE_IDS.map((id) => MOVE_ART[id])).size, MOVE_IDS.length, 'every picture is different');
  for (const id of [...WARM_UP, ...COOL_DOWN]) assert.equal(MOVES[id].energy, 1, `${id} warms up or cools down calmly`);
  assert.ok(!/\sid=|url\(#|style=|<text/.test(tileSvg() + howSvg()));
});

for (const length of LENGTH_IDS) {
  for (const mode of MODES) {
    test(`${length} ${mode}: 200 sessions with a warm-up and cool-down, no move twice in a row, 2 to 5 minutes`, () => {
      for (let seed = 1; seed <= 200; seed++) {
        const s = makeSession({ length, mode, seed });
        assert.equal(s.length, LENGTHS[length].moves);
        assert.deepEqual(s.slice(0, WARM_UP.length).map((m) => m.move), [...WARM_UP]);
        assert.deepEqual(s.slice(-COOL_DOWN.length).map((m) => m.move), [...COOL_DOWN]);
        assert.ok(s.every((m) => m.beats === BEATS_PER_MOVE && MOVES[m.move]));
        for (let k = 1; k < s.length; k++) {
          assert.notEqual(s[k].move, s[k - 1].move, `seed ${seed}: ${s[k].move} twice in a row`);
          assert.ok(!(MOVES[s[k].move].energy === 3 && MOVES[s[k - 1].move].energy === 3), `seed ${seed}: two bouncy moves in a row`);
          assert.ok(!(s[k].move === 'spin' && ['shake', 'freeze'].includes(s[k - 1].move)), `seed ${seed}: a turn right after ${s[k - 1].move}`);
          assert.ok(!(s[k - 1].move === 'spin' && MOVES[s[k].move].energy === 3), `seed ${seed}: a jump right after a turn`);
        }
        if (mode === 'calm') assert.ok(s.every((m) => MOVES[m.move].energy < 3), `seed ${seed}: jumping in the calm mode`);
        else assert.ok(s.some((m) => m.move === 'freeze'), `seed ${seed}: no freeze`);
        const middle = s.filter((m) => m.part === 'move');
        assert.ok(MOVES[middle[0].move].energy < 3 && MOVES[middle[middle.length - 1].move].energy < 3, `seed ${seed}: a bouncy move right after the warm-up or before the cool-down`);
        for (const song of SONGS) {
          const min = durationSec(s, bpmFor(song.bpm, mode)) / 60;
          assert.ok(min >= 2 && min <= 5, `${length} ${mode} at ${song.id}: ${min.toFixed(1)} minutes`);
        }
        assert.deepEqual(makeSession({ length, mode, seed }), s, 'the same seed, the same session');
      }
    });
  }
}

test('the calm mode is slower than every song; where a session is at a beat', () => {
  for (const song of SONGS) assert.ok(bpmFor(song.bpm, 'calm') < song.bpm || song.bpm <= CALM_BPM);
  assert.equal(bpmFor(112, 'active'), 112);
  const s = makeSession({ length: 'short', mode: 'active', seed: 3 });
  assert.deepEqual(positionAt(s, 0), { index: 0, phase: 'move', beat: 0, count: 1, left: 0, done: false });
  assert.deepEqual(positionAt(s, 7), { index: 0, phase: 'move', beat: 7, count: 8, left: 0, done: false });
  assert.deepEqual(positionAt(s, 8), { index: 0, phase: 'move', beat: 8, count: 1, left: 0, done: false });
  assert.deepEqual(positionAt(s, BEATS_PER_MOVE), { index: 0, phase: 'next', beat: BEATS_PER_MOVE, count: 0, left: PREVIEW_BEATS, done: false });
  assert.equal(positionAt(s, BEATS_PER_MOVE + PREVIEW_BEATS - 1).left, 1);
  assert.equal(positionAt(s, BEATS_PER_MOVE + PREVIEW_BEATS).index, 1);
  assert.equal(positionAt(s, startOf(s, 5) + 3).index, 5);
  assert.equal(positionAt(s, startOf(s, s.length)).done, true);
  assert.equal(positionAt(s, -4).index, 0);
  assert.throws(() => makeSession({ length: 'forever' }));
});

test('it goes by itself (Mark: "moet vanzelf gaan"): beat by beat, every move danced, then its preview, to the end', () => {
  for (const length of LENGTH_IDS) {
    for (const mode of MODES) {
      const s = makeSession({ length, mode, seed: 11 });
      const seen = [];
      let b = 0;
      for (; b < 10000; b++) {
        const p = positionAt(s, b);
        if (p.done) break;
        const key = `${p.index}:${p.phase}`;
        if (seen[seen.length - 1] !== key) seen.push(key);
      }
      const want = s.flatMap((m, i) => (m.next ? [`${i}:move`, `${i}:next`] : [`${i}:move`]));
      assert.deepEqual(seen, want, `${length} ${mode}: every move and every preview in order, without a tap`);
      assert.equal(b, s.reduce((n, m) => n + m.beats + m.next, 0));
      assert.equal(s[s.length - 1].next, 0, 'no preview after the last move');
      assert.ok(s.slice(0, -1).every((m) => m.next === PREVIEW_BEATS && m.beats === BEATS_PER_MOVE));
    }
  }
});

test('free: the short session to two songs; the long one and the other songs in the full version; the choices travel', () => {
  assert.equal(meta.group, 'action');
  assert.ok(!meta.isLocked({ length: 'short' }, false));
  assert.ok(meta.isLocked({ length: 'long' }, false));
  for (const id of SONG_IDS) assert.equal(meta.isLocked({ song: id }, false), !meta.freeSongs.includes(id));
  assert.ok(!meta.isLocked({ length: 'long' }, true));
  const out = sanitizePayload({ games: { beweeg: { lastLength: 'long', lastMode: 'calm', lastSong: 'robotje', howSeen: { how: true } } } });
  assert.deepEqual(out.games.beweeg, { lastLength: 'long', lastMode: 'calm', lastSong: 'robotje', howSeen: { how: true } });
});
