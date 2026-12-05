# Beweegdisco (Move Disco)

Disco's fitness variant, in `web/games/beweeg/` (id `beweeg`, in Actie; the moves and a session in
`plan.js`, pure and tested; the move pictures in `art.js`; the screens in `beweeg.js`). Mark, 1 Dec
2026: "misschien disco een fitness variant maken? dat kinderen leren bewegen. mag onder actie".

- **How it works:** Blokje, Disco's cube, shows a move to one of Disco's songs, big in the disco room,
  and the child does it in the room. Under it a card with a picture of a child doing the move, the
  move's name in big letters and eight dots that count along on the beat ("tel mee tot 8"). It goes
  by itself (Mark, 1 Dec 2026: "moet vanzelf gaan, niet tussendoor naar next klikken"): two counts
  of eight, then one bar in which the card shows the next move ("Straks: ...", the dots counting
  down, Blokje resting on the beat), then the next move. A big pause button stops the music and
  keeps the place; a small skip button is there but never needed. No camera, no microphone, nothing
  measured: only start and pause. Nothing is spoken; the picture and Blokje show every move, so children who do not read
  can follow.
- **A session:** a warm-up (marching, arms up), the moves, and a cool-down (stretch up tall, breathe
  deeply). Short is 14 moves (about 2 to 3 minutes), long 22 (about 3.5 to 4.5, nearly 5 in the calm mode). Never the same move twice
  in a row, never two jumping moves in a row, never a turn right after shaking or a freeze or a jump right after a turn, never a jump straight after the warm-up or before the
  cool-down, and a "dance and freeze" in every lively session (four beats dancing, four beats still as
  a statue). The end is a happy card ("Goed bewogen! Drink een slokje water.") with confetti and no
  score, stars or competition.
- **Rustig (calm):** every song slower (88 beats a minute) and no jumping or hopping.
- **The moves** (all safe for 3-10 and needing nothing but room): marching, arms up, stretch up tall,
  touch your toes (or knees), breathe deeply, sway like a tree, clap, turn round slowly, shake it out,
  dance and freeze, little jumps, star jumps, hopping on one foot. No headstands, rolls, chairs,
  equipment or partners.
- **Music:** Disco's songs on `web/js/music.js` (kid-safe loud, follows the sound setting); it stops
  when the child leaves, pauses, or the app goes to the background.
- Free: the short session, lively or calm, to Blokjesdans and De discobal (`meta.freeLengths`,
  `meta.freeSongs`). The full version adds the long session and Disco's other two songs.
- Saved under `games.beweeg`: the last length, mode and song, and the how-to card seen.

## For parents

The menu says it too, in one line. Give your child room to move: nothing to bump into, no slippery socks on a smooth floor. Hopping on
one foot can wobble; holding on to something is fine. Stop whenever your child is tired or out of
breath, and have some water ready. The calm mode is slower and has no jumping.

**The friend from Aankleden:** Blokje wears the outfit it has in [Aankleden](aankleden.md) (Mark, 5 Dec 2026), drawn in the same moving groups, so every move still shows.
