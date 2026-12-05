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
