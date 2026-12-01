// Disco's songs and moves, pure (tested in tests/disco.test.js). Every song is written for this
// app (MWest2020 with Claude Code, MIT; see CREDITS.md): no melody, name or arrangement of an
// existing song. All of them are in C major or A minor, in 4/4, 8 bars that go round and round.
//
// A song is data: the tempo, the chords (one per bar, or two: 'F G'), the melody as a note line
// (beat.js parseLine), a drum pattern of one bar (16 steps per instrument, beat.js parseSteps) and
// the bass style:
//   octave  disco: the root on every eighth, low and high in turn
//   pump    the root on every beat, the fifth on the last eighth of a bar
//   bounce  the root on 1 and 3, the fifth on the "and" of 2 and 4
// `events(song, from, to)` turns it into the notes in a window of beats, for the music player.
import { parseLine, parseSteps, midiOf, loopEvents } from '../../js/beat.js';

export const BARS = 8;
export const LOOP_BEATS = BARS * 4;

/** The chords the songs use: their notes from the root up (MIDI), the bass root below. */
const CHORDS = {
  C: ['C', [0, 4, 7]],
  Dm: ['D', [0, 3, 7]],
  Em: ['E', [0, 3, 7]],
  F: ['F', [0, 4, 7]],
  G: ['G', [0, 4, 7]],
  Am: ['A', [0, 3, 7]],
};
export const CHORD_IDS = Object.freeze(Object.keys(CHORDS));

const RAW = [
  {
    id: 'blokjes', // Blokjesdans / Cube Dance: the cube's own song
    bpm: 112,
    chords: ['C', 'Am', 'F', 'G', 'C', 'Am', 'F G', 'C'],
    melody: 'E5 G5 G5 E5 | A5 G5 E5:2 | F5 A5 A5 F5 | G5 F5 D5:2 | E5 G5 C6 G5 | A5 G5 E5 C5 | F5 A5 G5 B4 | C5:3 R:1',
    drums: { kick: 'x...x...x...x...', clap: '....x.......x...', hat: '..x...x...x...x.' },
    bass: 'octave',
    lead: 'lead',
  },
  {
    id: 'discobal', // De discobal / The Disco Ball
    bpm: 120,
    chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'G', 'Am'],
    melody:
      'A4:.5 C5:.5 E5 E5:.5 D5:.5 C5 | F5 E5:.5 D5:.5 C5:2 | E5:.5 G5:.5 C6 B5:.5 A5:.5 G5 | D5 G5 B4:2 | A4:.5 C5:.5 E5 E5:.5 D5:.5 C5 | F5 A5 G5:.5 F5:.5 E5 | D5 B4:.5 C5:.5 D5 G5 | A4:3 R:1',
    drums: { kick: 'x...x...x...x...', snare: '....x.......x...', ohat: '..x...x...x...x.', hat: 'o.o.o.o.o.o.o.o.' },
    bass: 'octave',
    lead: 'lead',
  },
  {
    id: 'sterretjes', // Sterretjes / Little Stars (a gentle one)
    bpm: 100,
    chords: ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'C'],
    melody:
      'G4:.5 C5:.5 E5:.5 G5:.5 E5 C5 | B4:.5 D5:.5 G5 D5 B4 | C5:.5 E5:.5 A5 G5:.5 E5:.5 C5 | A4:.5 C5:.5 F5 E5 C5 | G4:.5 C5:.5 E5:.5 G5:.5 E5 C5 | B4:.5 D5:.5 G5 A5 B5 | C6 A5 F5 A5 | G5:2 C5:2',
    drums: { kick: 'x.......x.......', snare: '....o.......o...', shaker: 'x.o.x.o.x.o.x.o.' },
    bass: 'bounce',
    lead: 'bell',
  },
  {
    id: 'robotje', // Robotje / Little Robot (a funky one)
    bpm: 126,
    chords: ['Am', 'G', 'F', 'G', 'Am', 'G', 'F', 'G'],
    melody:
      'A4:.5 A4:.5 C5:.5 A4:.5 E5:.5 D5:.5 C5 | B4:.5 B4:.5 D5:.5 B4:.5 G5:.5 F5:.5 D5 | A4:.5 A4:.5 C5:.5 A4:.5 F5:.5 E5:.5 C5 | D5 B4 G4:2 | A4:.5 A4:.5 C5:.5 A4:.5 E5:.5 D5:.5 C5 | B4:.5 B4:.5 D5:.5 B4:.5 G5:.5 F5:.5 D5 | A4:.5 A4:.5 C5:.5 A4:.5 F5:.5 E5:.5 C5 | D5 G5 B4 G4',
    drums: { kick: 'x..x..x.x..x..x.', clap: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', cowbell: '..........x.....' },
    bass: 'pump',
    lead: 'pluck',
  },
];

function chordOf(name) {
  const c = CHORDS[name];
  if (!c) throw new Error(`disco: unknown chord ${name}`);
  const root = midiOf(`${c[0]}2`);
  return { name, root, notes: c[1].map((d) => root + 24 + d) };
}

/** The bass of one bar (or half a bar when two chords share it): [{ at, midi, len }]. */
function bassFor(style, chord, start, beats) {
  const out = [];
  const r = chord.root;
  for (let k = 0; k < beats * 2; k++) {
    const at = start + k / 2;
    if (style === 'octave') out.push({ at, midi: k % 2 ? r + 12 : r, len: 0.45 });
    else if (style === 'pump') {
      if (k % 2 === 0) out.push({ at, midi: r, len: 0.8 });
      else if (k === beats * 2 - 1) out.push({ at, midi: r + 7, len: 0.4 });
    } else if (k === 0 || k === 4) out.push({ at, midi: r, len: 1.4 });
    else if (k === 3 || k === 7) out.push({ at, midi: r + 7, len: 0.45 });
  }
  return out;
}

function make(raw) {
  const mel = parseLine(raw.melody);
  if (mel.beats !== LOOP_BEATS) throw new Error(`disco: ${raw.id} melody is ${mel.beats} beats, not ${LOOP_BEATS}`);
  if (raw.chords.length !== BARS) throw new Error(`disco: ${raw.id} needs ${BARS} bars of chords`);
  const events = [];
  const chords = [];
  raw.chords.forEach((bar, b) => {
    const names = bar.split(' ');
    const beats = 4 / names.length;
    names.forEach((name, k) => {
      const ch = chordOf(name);
      const at = b * 4 + k * beats;
      chords.push({ at, len: beats, ...ch });
      for (const n of bassFor(raw.bass, ch, at, beats)) events.push({ ...n, inst: 'bass', vol: 0.9 });
      events.push({ at, inst: 'pad', chord: ch.notes, midi: ch.notes[0], len: beats, vol: 0.8 });
    });
  });
  for (const n of mel.notes) events.push({ ...n, inst: raw.lead, vol: 0.9 });
  for (const [inst, line] of Object.entries(raw.drums)) {
    const hits = parseSteps(line);
    for (let b = 0; b < BARS; b++) for (const h of hits) events.push({ at: b * 4 + h.at, inst, len: 0.25, vol: h.vol });
  }
  events.sort((a, b) => a.at - b.at);
  return Object.freeze({ id: raw.id, bpm: raw.bpm, lead: raw.lead, bass: raw.bass, chords: Object.freeze(chords), melody: Object.freeze(mel.notes), events: Object.freeze(events) });
}

export const SONGS = Object.freeze(RAW.map(make));
export const SONG_IDS = Object.freeze(SONGS.map((s) => s.id));
export const songById = (id) => SONGS.find((s) => s.id === id) || null;

/** The notes of a song in the window [from, to) of beats (the song goes round every 32 beats). */
export function events(song, from, to) {
  return loopEvents(song.events, LOOP_BEATS, from, to);
}

/** The chord sounding at a beat (the tests check the melody against it). */
export function chordAt(song, beat) {
  const b = ((beat % LOOP_BEATS) + LOOP_BEATS) % LOOP_BEATS;
  return song.chords.find((c) => b >= c.at && b < c.at + c.len) || null;
}

// ---------- the dancers and their moves ----------

/**
 * The dancers, all ours: Blokje the cube (the main dancer, in the middle), Bol the ball and Punt
 * the triangle. Shapes and colours differ (tested), so they are told apart without reading.
 */
export const DANCERS = Object.freeze(['bol', 'blokje', 'punt']);
/**
 * The moves: each lasts `beats` beats and has a sound of its own, put on the next half beat when
 * the music plays (so it is always in time) and at once when it does not.
 */
export const MOVES = Object.freeze({
  jump: Object.freeze({ beats: 1, sound: 'boing' }),
  spin: Object.freeze({ beats: 2, sound: 'whoop' }),
  arms: Object.freeze({ beats: 2, sound: 'clap' }),
  wiggle: Object.freeze({ beats: 2, sound: 'shaker' }),
});
export const MOVE_IDS = Object.freeze(Object.keys(MOVES));

/** The move a tap on a dancer starts: the next one in turn, so every tap looks different. */
export function nextMove(last) {
  const k = MOVE_IDS.indexOf(last);
  return MOVE_IDS[(k + 1) % MOVE_IDS.length];
}

/** When a move's sound goes on: the next half beat while the music plays (`beat` its beat now). */
export function moveBeat(beat, grid = 0.5) {
  return Math.ceil(beat / grid - 1e-6) * grid;
}

/** The light schemes ("Lichtjes" goes round them): the floor's colours, soft and never a strobe. */
export const LIGHTS = Object.freeze({
  party: Object.freeze(['#ff8fb1', '#ffd166', '#7bdff2', '#b8f2a0', '#c3a6ff']),
  sea: Object.freeze(['#7bdff2', '#5fb8e8', '#a0e7e5', '#b4f8c8', '#8ec5ff']),
  sunset: Object.freeze(['#ffb26b', '#ff8fb1', '#ffd166', '#f49cbb', '#ffc8a2']),
});
export const LIGHT_IDS = Object.freeze(Object.keys(LIGHTS));

/** The floor's tiles on a beat: tile k gets colour (k + beat) of the scheme. */
export function floorColours(scheme, beat, tiles) {
  const cols = LIGHTS[scheme] || LIGHTS.party;
  const out = [];
  for (let k = 0; k < tiles; k++) out.push(cols[(((k * 2 + beat) % cols.length) + cols.length) % cols.length]);
  return out;
}

/** The lowest and highest tempo of the songs: the lights change at most once a beat (under 2.2 Hz). */
export const MAX_BPM = Math.max(...SONGS.map((s) => s.bpm));
