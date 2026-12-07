# Planeten (Planets)

A touchable solar system (proposed to Mark on 5 Dec 2026, his "Maak maar" of 7 Dec 2026), in
`web/games/planeten/` (id `planeten`, in Leren, ages 3-10; the facts in `facts.js`, the rounds in
`rules.js` and the turning solar system's geometry in `orbit.js`, all pure and tested; the planets and
the Sun drawn by agy from our brief in `planet-art.js`, the rest in `art.js`; the screens in
`planeten.js`). Behind the release flag `planeten` (`'test'`: on the acceptance site and the PR
previews, off for players until Mark says live).

**Dragging into a turning solar system** (Mark's mail of 7 Dec 2026, after the first version: "Planeten
is zo veel te moeilijk voor 3-5. kunnen we een zonnestelsel maken dat een beetje te draaien is en dat de
kleuter de planeten sleept? Oudere ages kan het wel, een compleet of deel van een zonnestelsel, maar zou
ze ook slepen. het hele zonnestelsel is denk ik wel 8-10?"). Every round now starts with the solar system
seen from above: the Sun in the middle, a thin round orbit per planet of the round, and on each orbit the
spot where its planet goes. The child drags each planet from the tray to its spot, or taps the planet and
then the spot; keyboards and screen readers get the same as real buttons with names ("Plek 4, leeg: een
kleine rode planeet"), and the arrow keys turn it.

- **Turning it**: a finger dragged on the solar system turns it, following the finger exactly (the angle
  round the Sun; nothing happens inside the Sun, where it would jump). On letting go it coasts a little and
  slows down within a second, never faster than about 50° a second and never more than about 11°
  (`MAX_SPIN`, `SPIN_FADE_MS` in `orbit.js`); with reduced motion it does not coast at all, so it only ever
  moves under the finger, and nothing loops. It never turns by itself otherwise. Turning is never needed to
  finish a round (every spot can be reached at every angle); it is there to play with.
- **The spots** (`LAYOUTS` in `orbit.js`): for 3 to 8 planets a spot size (fewer planets, bigger spots) and
  an angle per spot, found once by a search so that no two spots ever come closer than 1.12 times their
  width at any angle (the whole system turns as one) and every spot stays inside the square, clear of the
  Sun. The solar system is a square as big as its room allows, so a spot is 48 px or more on every phone
  (smoke-tested at five sizes, also after a turn).
- **A drop** (`dropSpot`): near its own spot (up to 1.6 spot radii from its centre) a planet snaps in;
  right on another empty spot it is a try there: the planet floats gently back to the tray (at once with
  reduced motion), the line says who that spot is for, it counts once per planet, and after a try (two
  for 8-10) the planet's own spot glows stronger and shows its ghost. A drop anywhere else floats back and
  counts nothing. Never "wrong", no timers; stars count mistakes only.

The ages:

- **Het zonnestelsel** (free, every age, unchanged): the Sun at the top (sideways: on the left) and the
  eight planets in order; a tap on a planet opens a card with its place from the Sun, its size, its
  temperature, its moons, a year there, rock or gas, and the jump. The planets looked at get a tick and a
  dot. The drawing is not to scale, and the screen says so.
- **3-5: sleep de planeten naar hun plek** (free). Three or four planets that look nothing alike
  (`T1_SETS`: the Earth, Mars, Saturn and Jupiter, in some rounds Mercury, or Neptune without the Earth;
  never Venus or Uranus, which look too much like the Earth, Saturn or Neptune), big in the tray and on big spots. Every empty
  spot glows softly and shows the faint ghost of its planet (its colour and size, a dashed edge), so no
  reading and no knowing is needed: only looking. After one try the right spot glows stronger. When all are
  on their orbit, the end card.
- **6-7: een deel van het zonnestelsel** (full version). Five planets in a row from the Sun (rounds 1-3;
  round 1 Mercury to Jupiter) or six (rounds 4-6), the spots only a dashed ring the size of their planet:
  less help, knowing the order helps; after one try the right spot glows and shows its ghost. Then "Naar de
  vragen" and three of the questions of before: which of three planets is the biggest or smallest, the
  warmest or coldest, which has no moon or the most moons, and how many moons the Earth, Mars, Mercury or
  Venus have (0, 1 or 2). These questions were made for 6-7 and fit them, so they stay with 6-7, after the
  dragging.
- **8-10: het hele zonnestelsel** (full version). All eight planets on their orbits (rings only, the glow
  after two tries), then four questions: every round starts with the jump ("Op de aarde spring je 50 cm
  hoog. Hoe hoog spring je op Mars?"; after the right answer Blokje, Disco's friend, jumps beside a pole
  with a mark every 50 cm and the Earth's jump as a dashed line), then where you jump the highest, the
  planet farthest from or nearest to the Sun, the fastest round the Sun, the most moons, the hottest
  (Venus, not Mercury: its thick clouds keep the heat in).
- Every right answer says a real fact about the planet; a choice that does not fit says the fact of
  what was chosen ("Mars is kleiner dan de aarde: ongeveer 6.800 km breed. Kijk nog eens."), greyed,
  counted once; after one try the right one glows. Questions wait for "Volgende vraag", so there is
  time to read. Stars count mistakes only (the dragging and the questions together). 6 rounds per age.
- The Sun beside the line (a face like Disco's dancers) hops on a right answer, looks curious (round
  mouth, one brow up; never sad or cross) at one that does not fit, and has a party at the end. With
  reduced motion nothing moves by itself: no coasting, no floating back, no glow pulsing; Blokje stands at
  the height it reached, the Sun's face still changes.
- No timers, no voice, no network; the shell's sounds.

## The facts and where they come from

All numbers are in `facts.js`, with the sources in its header, and checked again in
`tests/planeten.test.js` against a second copy of the fact sheet's values.

| Planet | Diameter (km) | Mean temp. (°C) | Gravity (m/s²) | From the Sun (10⁶ km) | Year (Earth days) | Moons (2025) | Jump |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Mercurius | 4,879 | 167 | 3.7 | 57.9 | 88 | 0 | 130 cm |
| Venus | 12,104 | 464 | 8.9 | 108.2 | 224.7 | 0 | 55 cm |
| Aarde | 12,756 | 15 | 9.8 | 149.6 | 365.2 | 1 | 50 cm |
| Mars | 6,792 | -65 | 3.7 | 228.0 | 687 | 2 | 130 cm |
| Jupiter | 142,984 | -110 | 23.1 | 778.5 | 4,331 | 97 ("meer dan 90") | 20 cm* |
| Saturnus | 120,536 | -140 | 9.0 | 1,432 | 10,747 | 274 ("meer dan 250") | 55 cm* |
| Uranus | 51,118 | -195 | 8.7 | 2,867 | 30,589 | 29 ("meer dan 25") | 55 cm* |
| Neptunus | 49,528 | -200 | 11.0 | 4,515 | 59,800 | 16 ("meer dan 15") | 45 cm* |

- Diameter, temperature, gravity, distance and year: NASA Planetary Fact Sheet (metric),
  https://nssdc.gsfc.nasa.gov/planetary/factsheet/.
- Moons: NASA Science (https://science.nasa.gov/solar-system/moons/) and the IAU Minor Planet
  Center's announcements (Saturn's 128 new moons in March 2025; Uranus's S/2025 U1 in August 2025;
  Neptune's two in February 2024). New small moons are still being found, so the game never asks
  the exact count of a giant: it says "meer dan 90 / 250 / 25 / 15 bekende manen", a lower bound that stays true.
- The jump: 50 cm on the Earth (a round number, said as such), scaled by 9.8 / gravity and rounded
  to 5 cm. *The giants have no solid ground: the fact sheet's gravity is at the cloud tops (1 bar), so
  the game says "geen vaste grond" and "als je op de wolken kon staan".
- Rounded for children: sizes as "keer zo breed als de aarde" from Uranus up (whole numbers), smaller
  ones in km to the hundred; distances in millions of km, or billions with one decimal; a year in
  days under two Earth years, else in years.
- Never a question that hangs on a few percent (`clearlyApart`): Venus and the Earth (5% apart in
  size) or Uranus and Neptune (3% in size, 5 °C in temperature) are never the two to choose between.
- Jupiter and Saturn are gas giants, Uranus and Neptune ice giants (NASA's terms); none of the four has
  solid ground. Temperatures say °C; a year says "aardse dagen" or "aardse jaren"; every jump is said
  together with the 50 cm on the Earth it is compared with.
- Eight planets: Pluto is a dwarf planet since 2006 (IAU) and the Moon is no planet; neither is in
  the game.

Free: Het zonnestelsel and 3-5 (`meta.freeTiers`); the full version adds 6-7 and 8-10. Saved under
`games.planeten`: stars per round, `howSeen`, `lastTier` and `seen` (the planets looked at); a
transfer round trip is tested. `tests/planeten.test.js` also checks the geometry at every degree (no two
spots overlap, every spot inside the square and on its orbit, a drop anywhere on the right spot always
snaps in, right on another spot is a try there, the coasting capped and gone within a second, none with
reduced motion). `tests/planeten.solvable.test.js`: every menu round and 300 seeded rounds per round
number played to the end through `dropSpot`, turned to a random angle before every drop, wrong spots
first. Smoke part `planeten` (`tests/smoke.py`: real drags and turns by a finger from the tile to the win
card at 390x844 under the real CSP, the free part ending with only OK, 6-7 and 8-10 with their
questions, the calm turning with and without reduced motion, five sizes; screenshots `shots/planeten-*`).
