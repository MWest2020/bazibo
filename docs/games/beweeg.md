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

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Gross motor skills: safe moves to the music, from warm-up to cool-down.
- **Secondary:** Inhibitory control (EF): the "dance and freeze" move in every lively session: four beats dancing, four beats still as a statue.

## For parents

The menu says it too, in one line. Give your child room to move: nothing to bump into, no slippery socks on a smooth floor. Hopping on
one foot can wobble; holding on to something is fine. Stop whenever your child is tired or out of
breath, and have some water ready. The calm mode is slower and has no jumping.

**The friend from Aankleden:** Blokje wears the outfit it has in [Aankleden](aankleden.md) (Mark, 5 Dec 2026), drawn in the same moving groups, so every move still shows.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Beweegdisco (Move Disco, id `beweeg`, in Actie; Mark, 1 Dec 2026: "misschien disco een fitness variant maken? dat kinderen leren bewegen. mag onder actie"): Blokje shows a move to one of Disco's songs, the child does it in the room; a picture of a child doing it (`MOVE_ART`), the word big and eight dots counting on the beat; by itself (Mark, 1 Dec 2026: "moet vanzelf gaan, niet tussendoor naar next klikken"): two counts of eight (`BEATS_PER_MOVE`), then one bar showing the next move (`PREVIEW_BEATS`, the dots counting down), then the next; a small optional skip button. The moves and a session are pure in `plan.js` (tested over 200 seeds per length and mode: only the safe moves (`MOVES`; no headstands, rolls, chairs, equipment or partners), the warm-up and cool-down always calm, never the same move twice in a row, never two bouncy ones in a row or one next to the warm-up or cool-down, no jumping in the calm mode (`CALM_BPM`), a freeze in the lively one, 2 to 5 minutes at every song's tempo). No camera, microphone, score, stars, timer on screen or competition; nothing spoken. The music (Disco's songs on `music.js`) stops on pause, leaving and in the background (the session waits). The parents' note (room around the child, stop when tired) is in `docs/games/beweeg.md`. Free: the short session with Disco's two free songs (`meta.freeLengths`, `meta.freeSongs`). Saved: `lastLength`, `lastMode`, `lastSong`, `howSeen`.

## Art polish ('kunst-polish')

Behind the release flag `'kunst-polish'` ([art audit](../design/art-audit.md), Mark's mail of 11 Dec 2026): standing tall, the hands stay inside the picture.
