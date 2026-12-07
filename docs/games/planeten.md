# Planeten (Planets)

A touchable solar system (proposed to Mark on 5 Dec 2026, his "Maak maar" of 7 Dec 2026), in
`web/games/planeten/` (id `planeten`, in Leren, ages 3-10; the facts in `facts.js`, the rounds in
`rules.js`, both pure and tested; the planets and the Sun drawn by agy from our brief in
`planet-art.js`, the rest in `art.js`; the screens in `planeten.js`). Behind the release flag
`planeten` (`'test'`: on the acceptance site and the PR previews, off for players until Mark says
live).

- **Het zonnestelsel** (free, every age): the Sun at the top (sideways: on the left) and the eight
  planets in order; a tap on a planet opens a card with its place from the Sun, its size, its
  temperature, its moons, a year there, rock or gas, and the jump. The planets looked at get a tick and
  a dot. The drawing is not to scale, and the screen says so.
- **3-5: zet de planeten op volgorde** (free). The eight places from the Sun each show the faint
  ghost of their planet (size and colour, a dashed edge), so a child who does not know the order yet
  finds the place by looking; the line names each planet. Drag a planet from the tray to its place,
  or tap it and then the place. Round 1 the four rocky planets, round 2 the four giants, then 4, 5, 6
  and all eight. A place that is for another planet: the planet rolls back, the line says who the
  place is for ("een grote planeet met een ring"), counted once per planet; after one try the right
  place glows.
- **6-7: groot of klein, warm of koud, hoeveel manen** (full version). Which of three planets is the
  biggest or smallest, the warmest or coldest, which has no moon or the most moons, and how many
  moons the Earth, Mars, Mercury or Venus have (0, 1 or 2).
- **8-10: springen en een quiz** (full version). "Op de aarde spring je 50 cm hoog. Hoe hoog spring
  je op Mars?" After the right answer Blokje (Disco's friend) jumps beside a pole with a mark every
  50 cm and the Earth's jump as a dashed line; where you jump the highest; the planet farthest from
  or nearest to the Sun, the fastest round the Sun, the most moons, the hottest (Venus, not Mercury:
  its thick clouds keep the heat in).
- Every right answer says a real fact about the planet; a choice that does not fit says the fact of
  what was chosen ("Mars is kleiner dan de aarde: ongeveer 6.800 km breed. Kijk nog eens."), greyed,
  counted once; after one try the right one glows. Questions wait for "Volgende vraag", so there is
  time to read. Stars count mistakes only. Rounds of 6 questions, 6 rounds per age.
- The Sun beside the line (a face like Disco's dancers) hops on a right answer, looks curious (round
  mouth, one brow up; never sad or cross) at one that does not fit, and has a party at the end. With
  reduced motion nothing moves: Blokje stands at the height it reached, the Sun's face still changes.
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
transfer round trip is tested. `tests/planeten.solvable.test.js`: every menu round and 300 seeded
rounds per round number played to the end. Smoke part `planeten` (`tests/smoke.py`).
