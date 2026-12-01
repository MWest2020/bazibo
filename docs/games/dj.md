# DJ-set (DJ Set)

A kids' DJ desk, in `web/games/dj/` (id `dj`; the loops, the mix and a recorded set in `mix.js`,
pure and tested; the drawings in `art.js`; the screen in `dj.js`). Mark, 1 Dec 2026: "Djset" (issue
#136). Nothing to win or lose, no timers on screen, nothing spoken.

- **Four rows of pads:** beat, bass, melody and funny sounds, three loops each, all written for this
  app. A tap switches a loop on, the same pad again switches it off, another pad of the row takes
  over. Every switch lands on the next half beat and every loop runs on one beat clock, so whatever
  the child taps, it stays in step. The pitched loops keep to C major pentatonic on the beat, so any
  mix sounds good.
- **Sliders:** a volume per track (a slider of our own with a 44 px thumb, upright in its column,
  across on short sideways phones) and one tempo slider for everything, from 80 to 140 beats a minute,
  with a turtle and a hare at its ends.
- **Record your set:** the red button records the mix at the start and every change after it (pads,
  volumes, tempo), by beat, up to 256 beats; the square stops it. The record button plays it back,
  with the pads and sliders following; a tap on a pad takes over from there. "Alles uit" stops
  everything.
- **Stored locally, never uploaded:** the set is a short text in the save (`games.dj.set`, made by
  `setText`, checked strictly by `isSetText`). It never leaves the device except through Voortgang
  overzetten, which takes it only in its exact shape.
- **Sound:** synthesised on the device (`web/js/music.js`, shared with Disco: drums, bass, pluck,
  bell, lead and funny sounds), follows the sound setting, kid-safe loud. Everything stops when the
  child leaves and when the app goes to the background (a recording is kept up to there).
- Free: the first two loops of every track, every slider and recording (`meta.freeLoops`). The full
  version adds the third loop of every track. The pads are a tool like Tekenen's: a locked pad stays
  in its row with a padlock and offers the full version.
- Saved under `games.dj`: the recorded set (`set`) and the last tempo (`bpm`).
