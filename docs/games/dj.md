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
- **The scratch record and the toetjes** (Mark, 1 Dec 2026: "dj set is supercool ... maar ook een
  scratch plaat en paar toetjes als het kan"): the record button in the top bar swaps the pads for a
  turntable, five sound pads and five keys (the loops keep playing). A finger on the record turns it:
  how fast and which way set the speed and direction of the scratch (`scratch.js`, pure:
  `scratchRate`, one turn per bar is normal speed, never above 3x), scrubbing a short sample made on
  the device (a sung-like "aah" from harmonics and a drum hit, forwards and backwards; nobody's
  recording). Let go and it glides back to the beat, then turns a quarter on every beat while the
  music plays. The pads (after Mark's playtest, 1 Dec 2026: "extra snare zijn leuk", "toets 3,4,5
  zijn leuk 1 en 2 niet", "ik mis een fader en een ow yeah"): a snare roll that builds up, a drum
  roll (on the next beat while the music plays), a laser, a ta-da and "oh yeah!", all synthesised;
  "oh yeah!" is our own voice made from formants (a buzz through three vowel filters gliding from
  "oh" to "yeah"), nobody's recording or catchphrase. The five keys are C major pentatonic and play
  the sound of the pad tapped last ("misschien de toetsen de ingeladen 3 4 en 5 doen": that pad's
  sign shows on the keys; a drum pad loads a tom; before any pad a bell), so they always fit. A
  **crossfader** across the top (a pads sign left, a record right) fades from the loops to the
  record and the pads the way a DJ's does: both full in the middle (where it starts), one side fading towards its end, never quite silent. On short phones the record
  view takes the whole screen (the tempo and the record buttons wait on the pads view). The scratch is quiet (`SCRATCH_GAIN` 0.45, then the limiter), and it stops when
  the child lets go, leaves or the app goes to the background. They are not recorded in a set. Free,
  like the sliders.
- **Sound:** synthesised on the device (`web/js/music.js`, shared with Disco: drums, bass, pluck,
  bell, lead and funny sounds), follows the sound setting, kid-safe loud. Everything stops when the
  child leaves and when the app goes to the background (a recording is kept up to there).
- Free: the first two loops of every track, every slider and recording (`meta.freeLoops`). The full
  version adds the third loop of every track. The pads are a tool like Tekenen's: a locked pad stays
  in its row with a padlock and offers the full version.
- Saved under `games.dj`: the recorded set (`set`) and the last tempo (`bpm`).
