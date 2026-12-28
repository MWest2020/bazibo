# Disco

A little disco to dance in, in `web/games/disco/` (id `disco`; the songs, moves and lights in
`songs.js`, pure and tested; every drawing in `art.js`; the screen in `disco.js`). Mark asked for it
on 1 Dec 2026 ("I dance cube", issue #136), and the same day said what he meant: "een disco die wat
liedjes afspeelt", a disco that plays a few songs, not a copy-the-moves game. So it is free play:
nothing to win or lose, no score, no timers, nothing spoken.

- **The room:** a disco ball with slow sparkles, two soft spotlights and a floor of six tiles that
  changes colour on every beat. Three dancers of our own: Blokje the cube in the middle (the main
  dancer), Bol the ball and Punt the triangle. They bob on the beat while a song plays. Nothing comes
  from an existing dance game.
- **Dancing:** a tap on a dancer makes that one dance its next move (jump, spin, arms up, wiggle, in
  turn). The four move buttons make all three dance together. A move's sound (a boing, a whoop, a
  clap, a shaker) comes on the next half beat while a song plays, so it is always in time.
- **Lights and confetti:** "Andere lichtjes" goes round three soft colour schemes; the confetti
  button lets confetti fall. The lights change at most once a beat with a soft fade (under 2.2 times a
  second at the fastest song), never a strobe. With reduced motion they stand still and every move is
  shown as its pose.
- **Songs:** four songs written for this app (Blokjesdans, De discobal, Sterretjes, Robotje), 8 bars
  in C major or A minor at 100-126 beats a minute, synthesised on the device (`web/js/music.js`, the
  beat clock in `web/js/beat.js`). The play button starts the last song again.
- **Sound:** follows the app's sound setting; kid-safe loud (the master volume is lower than
  Drumstel's, with a limiter and a soft clipper). The music stops when the child leaves and when the
  app goes to the background, and the audio context sleeps.
- Free: the whole disco with Blokjesdans and De discobal (`meta.freeSongs`). The full version adds
  Sterretjes and Robotje. The song buttons are part of the play screen, a tool like Papegaai's voices:
  the locked songs come after the free ones, not in a fold.
- Saved under `games.disco`: the last song (`lastSong`).

**The friend from Aankleden:** Each dancer wears the outfit it has in [Aankleden](aankleden.md) (Mark, 5 Dec 2026), drawn in the same moving groups, so every move still works; with nothing on it is the plain dancer.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Music and rhythm: dancing to songs on the beat.
- **Secondary:** Cause and effect: a tap makes a dancer move.
- **EF:** not trained (music): free play with songs, nothing to win or remember; Mark wanted no copy-the-moves game.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Disco (id `disco`; Mark, 1 Dec 2026: "I dance cube", then "een disco die wat liedjes afspeelt", so
free play, never a copy-the-moves game): a room drawn in code (a disco ball, two soft spotlights, a
floor of six tiles) with three dancers of our own (`art.js`: Blokje the cube in the middle, Bol the
ball, Punt the triangle; different by shape and colour, tested; nothing from any dance game or
franchise; arms and legs are groups CSS moves). A tap on a dancer: its next move in turn
(`nextMove`); the move buttons: all three; a move's sound on the next half beat while a song plays
(`moveBeat`). The lights (`LIGHTS`, soft colours) change at most once a beat with a fade, never a
strobe (tested: under 2.2 Hz at the fastest song), and stand still with reduced motion, where a move
shows as its pose. The songs are data in `songs.js`, written for this app (8 bars in C major or A
minor; every bar's melody starts on a chord note, tested), played by `web/js/music.js`. The music
stops on leaving and in the background (the context suspended; smoke-tested). Free: two songs
(`meta.freeSongs`); the song buttons are a tool on the play screen like Papegaai's voices (the locked
ones after the free ones, no fold). Saved: `lastSong`.

The music of both lives in `web/js/music.js` (its own audio context as in Drumstel's `sound.js`; a
lookahead player on `beat.js`'s clock; instruments synthesised in code, no samples; `VOLUME` 0.5,
lower than Drumstel's, a limiter `LIMIT` and the shell's soft clipper; follows the sound setting;
`stopAll` and `suspend` for the background). `sanitizePayload` takes up to `MAX_GAMES` (96) game
sections since batches 1 and 2 made 36 (it was 32: a 33rd game would have been dropped on transfer).
