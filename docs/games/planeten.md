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
**Third round of Mark's feedback** (his mail of 7 Dec 2026, 23:11: "Begint leuk te worden, maar voor age 3-5
de zon op de achtergrond. weten ze gelijk dat die veel groter is en indien mogelijk, langzaam draaien rond de
zon als de puzzle opgelost is. Age 6-7 drag the moons? leuker. Achtergrond hemel met sterren. Zon mag ook getoond
worden in age 8-10. Het springen ook tonen. en vooral als je hoger kan springen dan op aarde. lager hoeft niet.
beetje anticlimax."):

- **A night sky with stars** behind the whole play area (every age): two layers of small white stars on a dark
  blue, still (a twinkle kept the page drawing all the time and made touch input lag on slow devices); the line, the dots and the small print turn
  light on it.
- **3-5: a big Sun** in the middle (`BIG_SUN` in `orbit.js`: its disc 0.29 of the half square, at least 1.6 times
  as wide as Jupiter on its spot and about 2.5 times the Earth, with a soft glow; its rays end inside its clear
  zone), the three or four spots still 48 px or more. **When every planet is on its orbit, they go slowly round
  the Sun** (`showSpeeds`: the innermost about 20° a second, the others slower as in the real solar system, speed
  ∝ 1 / r^1.5; planets may pass each other then, nothing is touched any more) for `SHOW_MS` (3.6 s), the Sun
  glowing, and they keep going behind the end card. With reduced motion nothing moves: the Sun glows and the end
  card comes after 1.6 s.
- **6-7: the moons** instead of a part of the solar system (below).
- **8-10: a bigger Sun** too (`SUN_DISC` 0.22 instead of 0.15, still clear of Mercury's ring), and the jump only
  where you jump clearly higher than on the Earth (below); **Blokje really jumps**: three jumps from the ground up
  to the height and back (1.4 s each), the height marked with a line, the place you jump on drawn in the sky of the
  scene (still at the height with reduced motion).

- **3-5: sleep de planeten naar hun plek** (free). Three or four planets that look nothing alike
  (`T1_SETS`: the Earth, Mars, Saturn and Jupiter, in some rounds Mercury, or Neptune without the Earth;
  never Venus or Uranus, which look too much like the Earth, Saturn or Neptune), big in the tray and on big spots. Every empty
  spot glows softly and shows the faint ghost of its planet (its colour and size, a dashed edge), so no
  reading and no knowing is needed: only looking. After one try the right spot glows stronger. When all are
  on their orbit, the end card.
- **6-7: sleep de manen naar hun planeet** (full version; Mark, 8 Dec 2026: "drag the moons? leuker"). Two or
  three planets, each in a row with its picture, its name and how many moons it has ("1 maan", "2 manen", for a
  giant "4 van de meer dan 90 manen", a lower bound), and a spot per moon of the round beside it, every spot
  with the faint ghost of its moon (`MOON_ROUNDS`: the Earth and Mars; the Earth and Jupiter; Mars and Saturn;
  Jupiter and Neptune; the Earth, Mars and Saturn; Mars and Jupiter: at most six moons, every moon in some
  round). The child drags each moon from the tray to its spot (or taps it, then the spot); the same rules as the
  planets (`dropNear`, the spots measured on the screen: near its own spot it snaps in, right on another it is a
  try, counted once, then its own spot glows). Each moon placed says what it is known for (NASA Science): the
  Moon about 3,500 km wide, Phobos a rock of 22 km "een beetje zoals een aardappel", Deimos 13 km, Io's
  volcanoes, the sea likely under Europa's ice, Ganymede the biggest moon and wider than Mercury, Callisto full
  of craters, Titan the only moon with thick air, Enceladus's fountains of ice, Triton one of the coldest
  places we know. Nothing turns here. Then "Naar de vragen" and three of the questions of before: which of three planets is the biggest or smallest, the
  warmest or coldest, which has no moon or the most moons, and how many moons the Earth, Mars, Mercury or
  Venus have (0, 1 or 2). These questions were made for 6-7 and fit them, so they stay with 6-7, after the
  dragging.
- **8-10: het hele zonnestelsel** (full version). All eight planets on their orbits (rings only, the glow
  after two tries), then four questions: every round starts with the jump ("Op de aarde spring je 50 cm
  hoog. Hoe hoog spring je op Mars?"), asked only where you jump clearly higher (`JUMP_BODIES`: Mercury and
  Mars 1.3 m, the Moon 3 m, Io 2.7 m, Europa 3.7 m, Ganymede 3.4 m, Titan 3.6 m, rounded once: from a metre up to 10 cm; never Venus, Saturn or Uranus
  at 55 cm, never a giant), the heights offered never under the Earth's 50 cm (`JUMP_CHOICES` 50 cm, 2, 5 and
  8 m); after the right answer Blokje, Disco's friend (about 1.2 m tall in the scene), jumps beside a pole of 4 m
  with a mark every 50 cm and the Earth's jump as a dashed line; then where you jump the highest (three of
  `JUMP_BODIES`), the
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

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Science knowledge: the planets in order, big and small, warm and cold (NASA).
- **Secondary:** Comparing quantities: which is bigger, warmer, further.
- **EF:** not trained (knowledge): facts to explore; nothing to hold, switch or hold back.

## The facts and where they come from

The moons (`MOONS` in `facts.js`, checked against a second copy in the test): NASA's fact sheets, typed as they
give them. Width = twice the (mean) radius; gravity = G·M / r² where the sheet gives a mass.

| Moon | Planet | Width (km) | Gravity (m/s²) | Jump | Source |
| --- | --- | --- | --- | --- | --- |
| Maan (Moon) | Aarde | 3,475 | 1.62 | 300 cm | [Moon Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html) |
| Phobos | Mars | 22 | | | [Mars Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html) (13.0 x 11.4 x 9.1 km) |
| Deimos | Mars | 13 | | | same (7.8 x 6.0 x 5.1 km) |
| Io | Jupiter | 3,643 | 1.80 | 270 cm | [Jovian Satellite Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/joviansatfact.html) |
| Europa | Jupiter | 3,122 | 1.31 | 370 cm | same |
| Ganymedes (Ganymede) | Jupiter | 5,262 | 1.43 | 340 cm | same |
| Callisto | Jupiter | 4,821 | 1.24 | | same |
| Titan | Saturnus | 5,150 | 1.35 | 360 cm | [Saturnian Satellite Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturniansatfact.html) |
| Enceladus | Saturnus | 504 | | | same (257 x 251 x 248 km) |
| Triton | Neptunus | 2,707 | | | [Neptunian Satellite Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/neptuniansatfact.html) |

What each is known for: NASA Science's moon pages (https://science.nasa.gov/solar-system/moons/). The moons are
drawn by us in the planets' style (`MOON_ART` in `art.js`), in the order of their real widths, not to scale.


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
- Eight planets: Pluto is a dwarf planet since 2006 (IAU) and is not in the game; the Moon is no planet
  and is in the game only as a moon (6-7, and the jump for 8-10).

Free: Het zonnestelsel and 3-5 (`meta.freeTiers`); the full version adds 6-7 and 8-10. Saved under
`games.planeten`: stars per round, `howSeen`, `lastTier` and `seen` (the planets looked at); a
transfer round trip is tested. `tests/planeten.test.js` also checks the geometry at every degree (no two
spots overlap, every spot inside the square and on its orbit, a drop anywhere on the right spot always
snaps in, right on another spot is a try there, the coasting capped and gone within a second, none with
reduced motion). `tests/planeten.solvable.test.js`: every menu round and 300 seeded rounds per round
number played to the end through `dropSpot`, turned to a random angle before every drop, wrong spots
first. Smoke part `planeten` (`tests/smoke.py`: real drags and turns by a finger from the tile to the win
card at 390x844 under the real CSP, the free part ending with only OK, 6-7 and 8-10 with their
questions, the big Sun and the planets going round it when done (not with reduced motion), the moons of 6-7, the calm turning with and without reduced motion, five sizes; screenshots `shots/planeten-*`).

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Planeten (Planets, id `planeten`, in Leren; proposed 5 Dec 2026, Mark's "Maak maar" of 7 Dec 2026; release
flag `planeten`, `'test'`): every number is in `facts.js` (pure) from NASA's Planetary Fact Sheet, the moons
from NASA Science as of 2025, sources in its header and in `docs/games/planeten.md`; `tests/planeten.test.js`
checks them against a second copy. Real facts only, rounded for children: the giants' moons said as "meer
dan 90 / 250 / 25 / 15 bekende manen", a lower bound (new ones keep being found) and never asked as a number;
the jump is 50 cm × 9.8 / g to 5 cm, and for the giants the game says there is no solid ground ("als je op de
wolken kon staan"); eight planets (no Pluto; the Moon only as a moon); never a question that hangs on a few percent
(`clearlyApart`: not Venus against the Earth in size, not Uranus against Neptune). A new fact needs its
source. Every round starts with a solar system that turns a little (Mark, 7 Dec 2026: "Planeten is zo veel te
moeilijk voor 3-5. kunnen we een zonnestelsel maken dat een beetje te draaien is en dat de kleuter de planeten
sleept?"): the Sun in the middle, a round orbit per planet, the child drags each planet from the tray to its
spot (or taps it, then the spot; real buttons with names, the arrow keys turn it). The geometry is pure in
`orbit.js`: `LAYOUTS` per number of planets (spot size, angles found by a search: no two spots closer than
`SPACING` at any angle, all inside the square, clear of the Sun), `dropSpot` (near its own spot it snaps in,
right on another empty spot it is a try, anywhere else nothing), the turn follows the finger (`turnBy`) and
coasts a little on letting go (`releaseSpin`, capped at `MAX_SPIN`, gone within a second by `coast`), with
reduced motion not at all; it never turns by itself. A try floats the planet gently back (at once with reduced
motion), counted once per planet; after `ORBIT_TRIES` (counted per planet) its own spot glows stronger and shows its ghost; while a child carries or holds a planet, only that planet's own spot may glow stronger. The
rounds are pure in `rules.js`: t1 (3-5) three or four planets that look nothing alike (`T1_SETS`), every spot
glowing with its planet's ghost, round a big Sun clearly bigger than every planet (`BIG_SUN`; Mark, 8 Dec 2026:
"de zon op de achtergrond. weten ze gelijk dat die veel groter is"), and when all are placed the planets go slowly
round it, the inner ones faster (`showSpeeds`, `SHOW_MS`; with reduced motion nothing moves and the Sun glows); t2
(6-7) the moons (Mark: "Age 6-7 drag the moons? leuker"): two or three planets in rows, a spot per moon beside each
(`MOON_ROUNDS`, `MOONS` in `facts.js` from NASA's satellite fact sheets: the Moon, Phobos, Deimos, the four big
moons of Jupiter, Titan, Enceladus, Triton; countable, a giant says "4 van de meer dan 90 manen"), each spot with
its moon's ghost, dropped by `dropNear` on the spots as measured on screen, then three questions of three options
(big or small, warm or cold, moons); t3 (8-10) all eight round a bigger Sun (`SUN_DISC`), then four questions
starting with the jump, only where you jump clearly higher than on the Earth (`JUMP_BODIES`: Mercury, Mars, the
Moon, Io, Europa, Ganymede, Titan; Mark: "lager hoeft niet"), Blokje jumping three times up to the height; every question exactly one clearly right, tested over 200 seeds per tier,
every round played to the end at random angles in `tests/planeten.solvable.test.js`. The planets and the Sun
are agy's drawings from our brief (`planet-art.js`, checked by hand); the Sun has Disco's kind of face and is
never sad; Blokje jumps in the 8-10 scene (still under reduced motion). The play area is a calm night sky with
stars, still (no twinkle: it kept the page drawing and made input lag), its text light. A question waits for "Volgende
vraag" (time to read the fact), no timers. Free: Het zonnestelsel and t1. Saved: stars, `howSeen`,
`lastTier`, `seen`. Smoke part `planeten`.
