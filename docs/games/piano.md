# Piano

A toy piano, in `web/games/piano/` (the keyboards, the songs and playing along in `songs.js`, pure
and tested; the pictures in `art.js`; the screen in `piano.js`). The sound is synthesised in
`web/js/audio.js` (`pianoNote`), so it follows the sound setting. No voice, no recordings.

- Two pianos by age, picked at the top of the song list and kept: 4-6 has 8 coloured keys and 5
  black keys; 7-10 has two octaves, 15 coloured keys with their names on them and 10 black keys.
  When the 15 keys do not all fit 44 px wide (an upright phone) it shows a window of 7 to 14 of
  them, a little map of the whole keyboard above it moves the window, and a line asks to turn the
  phone.
- **Vrij spelen / Free play:** every key sounds; two fingers play two keys; sliding a finger plays
  the keys it passes. The tile opens free play straight away, so a toddler is one tap from the keys.
- **Liedjes / Songs:** play along: the next key glows and the strip above shows the notes to come in
  the colours of their keys; "Luister" / "Listen" plays the song with the keys lighting up. A wrong
  key never moves a song on; stars count wrong keys only, never time.
- Free: free play on both pianos and the first song of each level (Vader Jacob; the whole Ode to
  Joy). The full version adds the other songs.
- Saved under `games.piano`: stars per song played to the end (only ever raised) and the piano
  picked (`small` or `big`).

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Music: free play and playing along with songs.
- **Secondary:** Listening: "Luister" plays the song first.
- **EF:** not trained (music): play-along follows the glowing key, so nothing is held in mind.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Piano: two levels by age, picked with two segments at the top of the song list and saved as
`games.piano.level` (`small` or `big`; a new player gets `small`, the tile always opens free play).
The keyboards, the songs and playing along are pure in `web/games/piano/songs.js` (tested). 4-6
(`SMALL`, unchanged since PR #42): 8 coloured keys C to the high C and 5 black ones, sounding
C5-C6; its songs stay on the coloured keys in whole 4/4 bars. 7-10 (`BIG`): C4-C6, 15 coloured
keys (every C red, the same colours per note name) with their names on them and 10 black keys;
when the coloured keys do not all fit 44 px wide (46 with the gap; 42 at 320 px) it shows a
window of 7 to 14 of them: the map of the whole keyboard above the keys moves it (fingers on the
keys only ever play), playing along and Listen move it with `followView` (pure, tested: the key to
press is always in sight, every 7-10 song played through on 7, 8 and 12 keys), and an upright
phone gets a line asking to turn it; sideways on a phone all 15 fit. The window never moves under a
finger: following waits until every finger is up (a wrong key brings the glowing key back then), and a
finger that was down when the map moved plays nothing more until lifted. The window is `overflow: clip`
and only its transform moves the keys (a tap focuses a key, and a browser scrolls a hidden overflow to it). A song is a string of notes
with lengths in beats: the toy piano's notation (`C D:2 C'`) or, for 7-10, note and octave
(`F#5:.5 Bb4`), with `R:.5` rests folded into the note before (`rest`, so Listen lets go in time).
New 7-10 songs must be public domain and checked note for note against a real score; say which in
a comment (the five now: Wikipedia's and the Mutopia Project's LilyPond sources), leaving out only
grace notes and trills. A wrong key never moves a song on; `starsFor` counts wrong keys only,
gently, never time (also for 7-10: the song waits for the key, so there is no rhythm to judge).
The sound is `pianoNote` in `web/js/audio.js` (synthesised, follows the sound setting); no voice
and no recordings. Pointers are handled on the whole keyboard (`elementFromPoint`), so several
fingers and slides work; keep `touch-action: none` there and on the map. New songs go at the end
of their level in `RAW`/`RAW_BIG` with a unique id (stars are per id) and a name
`piano.song.<id>` in both languages. Free: free play on both pianos and the first song of each
level (Vader Jacob; the whole Ode to Joy in D, with F#: `meta.freeSongs`); the full version adds
the other songs (4-6: Kortjakje, Au clair de la lune, Ode to Joy; 7-10: Wilhelmus, In the Hall of
the Mountain King, the Rondo alla turca opening, Für Elise). Saved: stars per song and the level.
