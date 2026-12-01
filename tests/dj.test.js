// DJ-set (web/games/dj/): the loops fit the bar and the key, a switch lands on the next half beat and
// the old loop plays until then (never a note twice or out of step), a recorded set round-trips
// through its text and plays back exactly the mix it recorded, the text check refuses anything odd,
// the set travels through Voortgang overzetten only in its exact shape, and the free part.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TRACK_IDS, LOOPS, LOOP_IDS, loopById, LOOPS_PER_TRACK, emptyMix, tapLoop, switchLoop, setVolume, mixEvents, anyOn, newSet, record, endSet, setText, parseSet, isSetText, startMix, playSet, MAX_SET_BEATS, MAX_SET_EVENTS, MIN_BPM, MAX_BPM } from '../web/games/dj/mix.js';
import { TRACK_LOOK, trackSvg, padSvg, turtleSvg, hareSvg, recSvg, setSvg, tileSvg } from '../web/games/dj/art.js';
import { meta } from '../web/games/dj/meta.js';
import { angleOf, deltaAngle, normalSpeed, scratchRate, smooth, restAngle, FX, KEYS, fillEvents, MAX_RATE, TURN_BEATS, keySound, keyNote, crossfade, FADER_FLOOR } from '../web/games/dj/scratch.js';
import { recordSvg, fxSvg, KEY_COLOURS } from '../web/games/dj/art.js';
import { INSTRUMENT_IDS, PITCHED } from '../web/js/music.js';
import { sanitizePayload, mergeTransfer } from '../web/js/transfer.js';

const PENTA = new Set([0, 2, 4, 7, 9]); // C D E G A
const key = (e) => `${e.beat}:${e.inst}:${e.midi ?? ''}:${e.ch}`;

test('the loops: 4 tracks of 3, whole bars, playable, the pitched ones on C major pentatonic on the beat', () => {
  assert.deepEqual(TRACK_IDS, ['beat', 'bass', 'melody', 'fun']);
  assert.equal(LOOP_IDS.length, 12);
  for (const tr of TRACK_IDS) {
    assert.equal(LOOPS[tr].length, LOOPS_PER_TRACK);
    for (const l of LOOPS[tr]) {
      assert.ok(l.len === 4 || l.len === 8, `${l.id}: ${l.len} beats`);
      assert.equal(loopById(l.id), l);
      assert.ok(l.events.length > 0);
      for (const e of l.events) {
        assert.ok(e.at >= 0 && e.at < l.len, `${l.id}: at ${e.at}`);
        assert.ok(INSTRUMENT_IDS.includes(e.inst), `${l.id}: ${e.inst}`);
        if (PITCHED.includes(e.inst)) {
          assert.ok(e.midi >= 28 && e.midi <= 96);
          if (Number.isInteger(e.at)) assert.ok(PENTA.has(e.midi % 12), `${l.id}: ${e.midi} on beat ${e.at} is off the pentatonic`);
          assert.ok([0, 2, 4, 5, 7, 9, 11].includes(e.midi % 12), `${l.id}: ${e.midi} is not in C major`);
        }
      }
    }
  }
  assert.equal(loopById('beat4'), null);
  assert.equal(loopById('nope1'), null);
});

test('a tap switches on the next half beat: the old loop until then, the new one from then; the same pad again turns it off', () => {
  let mix = emptyMix();
  assert.ok(!anyOn(mix));
  mix = tapLoop(mix, 'beat', 1, 0);
  assert.deepEqual([mix.beat.n, mix.beat.since], [1, 0]);
  mix = tapLoop(mix, 'beat', 2, 5.2);
  assert.deepEqual([mix.beat.n, mix.beat.since, mix.beat.was, mix.beat.until], [2, 5.5, 1, 5.5]);
  const ev = mixEvents(mix, 4, 8);
  for (const e of ev) {
    if (e.beat < 5.5) assert.ok(LOOPS.beat[0].events.some((x) => x.inst === e.inst && (e.beat % 4) === x.at), `before 5.5 only loop 1 (${e.beat} ${e.inst})`);
    else assert.ok(LOOPS.beat[1].events.some((x) => x.inst === e.inst && (e.beat % 4) === x.at), `from 5.5 only loop 2 (${e.beat} ${e.inst})`);
  }
  mix = tapLoop(mix, 'beat', 2, 9);
  assert.equal(mix.beat.n, 0, 'the same pad again: off');
  assert.ok(!anyOn(mix));
  assert.equal(switchLoop(mix, 'beat', 9, 0), mix, 'no such loop');
  assert.equal(setVolume(mix, 'bass', 14).bass.vol, 10);
  assert.equal(setVolume(mix, 'bass', -3).bass.vol, 0);
});

test('everything stays in step: loops switched on at different moments play on one grid, windows never double a note', () => {
  let mix = emptyMix();
  mix = tapLoop(mix, 'beat', 1, 0);
  mix = tapLoop(mix, 'bass', 2, 3.3);
  mix = tapLoop(mix, 'melody', 3, 6.9);
  mix = tapLoop(mix, 'fun', 1, 10.1);
  const whole = mixEvents(mix, 0, 32).map(key);
  for (const step of [0.04, 0.33, 1.7]) {
    const parts = [];
    for (let a = 0; a < 32; a += step) parts.push(...mixEvents(mix, a, Math.min(32, a + step)).map(key));
    assert.deepEqual(parts, whole, `windows of ${step}`);
  }
  for (const e of mixEvents(mix, 0, 32)) {
    const l = LOOPS[e.ch][mix[e.ch].n - 1];
    assert.ok(l.events.some((x) => x.inst === e.inst && Math.abs((((e.beat % l.len) + l.len) % l.len) - x.at) < 1e-9), `${e.ch} at ${e.beat} is at its loop's own place`);
  }
});

test('a recorded set: its text round-trips and plays back exactly the mix that was recorded', () => {
  // live: beat on, then bass, a volume change, the tempo, melody, then the beat off
  let live = setVolume(emptyMix(), 'fun', 3);
  live = tapLoop(live, 'beat', 1, 0);
  const set = newSet(live, 112);
  const at0 = 0;
  const changes = [
    [2.5, 'loop', 'bass', 2],
    [4, 'vol', 'beat', 6],
    [8, 'bpm', null, 120],
    [9, 'loop', 'melody', 1],
    [16, 'loop', 'beat', 0],
  ];
  for (const [b, kind, tr, v] of changes) {
    if (kind === 'loop') live = switchLoop(live, tr, v, b);
    else if (kind === 'vol') live = setVolume(live, tr, v);
    assert.ok(record(set, b - at0, kind, tr, v));
  }
  endSet(set, 24);
  const text = setText(set);
  assert.ok(isSetText(text), text);
  const back = parseSet(text);
  assert.deepEqual(back, set);
  // play it back in small windows: the notes are the live mix's notes, beat for beat
  let mix = startMix(back, 0);
  const played = [];
  let bpms = [];
  let ended = false;
  for (let a = 0; a < 30 && !ended; a += 0.3) {
    const r = playSet(back, mix, 0, a, a + 0.3);
    mix = r.mix;
    played.push(...r.notes.map(key));
    if (r.bpm) bpms.push(r.bpm);
    ended = r.ended;
  }
  assert.ok(ended);
  assert.deepEqual(bpms, [120]);
  assert.deepEqual(played, mixEvents(live, 0, 24).map(key));
  assert.equal(mix.beat.vol, 6);
  assert.equal(mix.fun.vol, 3);
});

test('a set is never longer than MAX_SET_BEATS or MAX_SET_EVENTS, and changes stay in order', () => {
  const set = newSet(emptyMix(), 300);
  assert.equal(set.bpm, MAX_BPM);
  let n = 0;
  while (record(set, n / 4, 'vol', 'beat', n % 11)) n++;
  assert.equal(set.events.length, MAX_SET_EVENTS);
  assert.ok(!record(set, MAX_SET_BEATS + 1, 'loop', 'beat', 1));
  const late = newSet(emptyMix(), 100);
  assert.ok(!record(late, MAX_SET_BEATS + 1, 'loop', 'beat', 1));
  assert.ok(!record(late, 1, 'loop', 'drums', 1), 'no such track');
  endSet(late, 9999);
  assert.equal(late.length, MAX_SET_BEATS * 4);
  assert.ok(isSetText(setText(set)));
});

test('the text check refuses anything that is not a set we made', () => {
  const ok = 'D1|110|1020|8888|64|0:l11,8:v35,16:t120,32:l00';
  assert.ok(isSetText(ok));
  for (const bad of [
    null,
    42,
    '',
    'D2|110|1020|8888|64|',
    'D1|200|1020|8888|64|', // tempo out of range
    'D1|110|1040|8888|64|', // no loop 4
    'D1|110|1020|888b|64|',
    'D1|110|1020|8888|64|8:l11,0:l20', // out of order
    'D1|110|1020|8888|64|80:l11', // past the end
    'D1|110|1020|8888|64|0:l41', // no track 4
    'D1|110|1020|8888|64|0:t300',
    'D1|110|1020|8888|64|0:l11,',
    'D1|110|1020|8888|9999|',
    `D1|110|1020|8888|64|${'0:l11,'.repeat(MAX_SET_EVENTS)}0:l11`,
    `${ok}<script>`,
  ]) assert.equal(isSetText(bad), false, String(bad).slice(0, 60));
  assert.equal(parseSet('nope'), null);
  assert.equal(MIN_BPM, 80);
});

test('the set travels with Voortgang overzetten only in its exact shape, only in DJ-set', () => {
  const set = `D1|110|1020|8888|64|${Array.from({ length: 12 }, (_, k) => `${k * 4}:l1${(k % 3) + 1}`).join(',')}`;
  assert.ok(isSetText(set) && set.length > 64);
  let out = sanitizePayload({ games: { dj: { set, bpm: 118 }, disco: { set } } });
  assert.equal(out.games.dj.set, set);
  assert.equal(out.games.dj.bpm, 118);
  assert.equal(out.games.disco.set, undefined, 'a long text elsewhere is dropped');
  out = sanitizePayload({ games: { dj: { set: 'D1|110|1020|8888|64|0:l11,<b>' } } });
  assert.equal(out.games.dj.set, undefined);
  // merge: this device's own set stays, a missing one is taken
  const stored = { version: 1, games: { dj: { set: 'D1|100|0000|8888|4|' } }, settings: {}, purchase: { owned: false } };
  const merged = mergeTransfer(stored, sanitizePayload({ games: { dj: { set } } }));
  assert.equal(merged.games.dj.set, 'D1|100|0000|8888|4|');
  const fresh = mergeTransfer({ version: 1, games: {}, settings: {}, purchase: { owned: false } }, sanitizePayload({ games: { dj: { set } } }));
  assert.equal(fresh.games.dj.set, set);
});

test('more than 32 games travel (36 since 1 Dec 2026)', () => {
  const games = {};
  for (let k = 0; k < 40; k++) games[`g${k}`] = { stars: { a: 1 } };
  assert.equal(Object.keys(sanitizePayload({ games }).games).length, 40);
});

test('the drawings: every track its own colour and sign, no ids, url(#), styles or text', () => {
  assert.equal(new Set(TRACK_IDS.map((tr) => TRACK_LOOK[tr].pad)).size, 4);
  const all = [...TRACK_IDS.map(trackSvg), ...TRACK_IDS.flatMap((tr) => [1, 2, 3].map((n) => padSvg(tr, n))), turtleSvg(), hareSvg(), recSvg(true), recSvg(false), setSvg(true), setSvg(false), tileSvg()];
  for (const s of all) assert.ok(!/\sid=|url\(#|style=|<text/.test(s), s.slice(0, 80));
  assert.notEqual(padSvg('beat', 1), padSvg('beat', 2), 'the loops of a track differ by their dots');
});

test('the scratch record: angles, the short way round, the speed and direction of a finger, back to the beat', () => {
  assert.equal(angleOf(0, 0, 0, -10), 0, 'up');
  assert.equal(angleOf(0, 0, 10, 0), 90, 'right');
  assert.equal(angleOf(0, 0, 0, 10), 180);
  assert.equal(angleOf(0, 0, -10, 0), 270);
  assert.equal(deltaAngle(350, 10), 20, 'over the top, clockwise');
  assert.equal(deltaAngle(10, 350), -20);
  assert.equal(deltaAngle(0, 180), 180);
  assert.equal(normalSpeed(120), 180, 'a turn a bar: 180 degrees a second at 120');
  assert.deepEqual(scratchRate(180, 120), { rate: 1, dir: 1 });
  assert.deepEqual(scratchRate(-90, 120), { rate: 0.5, dir: -1 });
  assert.deepEqual(scratchRate(5, 120), { rate: 0, dir: 1 }, 'a resting finger is still');
  assert.equal(scratchRate(99999, 120).rate, MAX_RATE, 'never faster than MAX_RATE');
  assert.equal(smooth(0, 100), 35);
  assert.deepEqual([0, 1, 2, 3, 4, 5, -1].map(restAngle), [0, 90, 180, 270, 0, 90, 270]);
  assert.equal(TURN_BEATS, 4);
});

test('the toetjes: five pads of our own sounds, five keys in C major pentatonic, a fill of one beat on the grid', () => {
  assert.deepEqual([...FX], ['rush', 'fill', 'laser', 'tada', 'ohyeah'], 'the horn and the rewind are gone (Mark: "1 en 2 niet")');
  for (const id of ['horn', 'rewind']) assert.ok(!INSTRUMENT_IDS.includes(id));
  // the keys play the loaded pad's sound, on the five notes; a drum pad loads a tom two octaves down
  assert.equal(keySound('none'), 'bell');
  for (const id of FX) assert.ok(INSTRUMENT_IDS.includes(keySound(id)), `${id} loads a playable sound`);
  assert.equal(keySound('fill'), 'tom');
  assert.equal(keyNote('tom', 0), KEYS[0] - 24);
  assert.equal(keyNote('laser', 2), KEYS[2]);
  // the crossfader: both full in the middle (nothing quieter than before), one side fading to its end, never silent
  assert.deepEqual(crossfade(0.5), { loops: 1, fx: 1 });
  assert.deepEqual(crossfade(0), { loops: 1, fx: FADER_FLOOR });
  assert.deepEqual(crossfade(1), { loops: FADER_FLOOR, fx: 1 });
  assert.deepEqual(crossfade(-3), crossfade(0));
  for (let x = 0; x <= 1.0001; x += 0.1) {
    const c = crossfade(x);
    assert.ok(c.loops <= 1 && c.fx <= 1 && c.loops >= FADER_FLOOR && c.fx >= FADER_FLOOR, 'never louder than full, never silent');
  }
  assert.ok(crossfade(0.2).fx < crossfade(0.4).fx, 'the pads come up as the fader goes right');
  for (const id of FX) if (id !== 'fill') assert.ok(INSTRUMENT_IDS.includes(id), `${id} is an instrument`);
  assert.equal(KEYS.length, KEY_COLOURS.length);
  for (const m of KEYS) assert.ok(PENTA.has(m % 12), `key ${m} is in the pentatonic`);
  const f = fillEvents(8);
  assert.ok(f.every((e) => e.beat >= 8 && e.beat <= 9 && INSTRUMENT_IDS.includes(e.inst)));
  for (const s of [recordSvg(), ...FX.map(fxSvg)]) assert.ok(!/\sid=|url\(#|style=|<text/.test(s));
});

test('free: two loops per track, the sliders and recording; the third loop in the full version', () => {
  assert.equal(meta.group, 'creative');
  for (let n = 1; n <= 3; n++) {
    assert.equal(meta.isLocked(n, false), n > 2);
    assert.equal(meta.isLocked(n, true), false);
  }
});
