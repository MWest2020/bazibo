// Planeten (Planets): the facts, pure data, real numbers only.
//
// Sources (checked 7 Dec 2026):
// - NASA, Planetary Fact Sheet - Metric (D. R. Williams, NSSDCA, NASA Goddard),
//   https://nssdc.gsfc.nasa.gov/planetary/factsheet/ : diameter (km), mean temperature (°C),
//   gravity (m/s²), distance from the Sun (10^6 km), orbital period (days).
// - Moon counts: NASA Science, "Planet Moons" / each planet's "Moons" page
//   (https://science.nasa.gov/solar-system/moons/), with the IAU Minor Planet Center's announcements:
//   Jupiter 97 and Saturn 274 (March 2025, 128 new small moons of Saturn), Uranus 29 (S/2025 U1,
//   found with JWST, August 2025), Neptune 16 (February 2024). New small moons are still being found,
//   so the game never asks for the exact count of a giant planet: it says "more than 90" / "more than
//   250" / "more than 25" / "more than 15" (a lower bound stays true when more are found), and asks the exact number only for Mercury (0), Venus (0), Earth (1) and Mars
//   (2), which do not change. ESA's planet pages (https://www.esa.int/Science_Exploration/Space_Science)
//   agree on all of these.
//
// Rounding for children (the strings say "about"): diameters to hundreds of km on the fact card, sizes
// as "times as wide as the Earth" (one decimal is too fine for 6-7: whole numbers from Uranus up);
// temperatures as on the fact sheet (it already rounds); the jump height to 5 cm.
//
// The jump (8-10): a jump is about speed at take-off, so the height scales with 1 / gravity:
// h = 50 cm × 9.8 / g. On the Earth a child jumps about 50 cm (a round number we state, not a fact we
// claim for every child). The four giant planets have no solid ground: the fact sheet gives their
// gravity at the level where the air pressure is that of the Earth's surface (1 bar), at the cloud
// tops; the game says plainly that you cannot stand there and "if you could stand on the clouds".
// Pluto is a dwarf planet since 2006 (IAU) and is not in the game. The Moon is no planet: it is in the game
// as a moon (below).
//
// The moons (6-7 drags them to their planets; 8-10 jumps on some; Mark, 8 Dec 2026: "Age 6-7 drag the
// moons? leuker" and "vooral als je hoger kan springen dan op aarde. lager hoeft niet"). Sources (checked
// 8 Dec 2026), the values typed as the fact sheets give them:
// - NASA Moon Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html : volumetric mean
//   radius 1737.4 km, surface gravity 1.62 m/s².
// - NASA Mars Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html : Phobos 13.0 x
//   11.4 x 9.1 km and Deimos 7.8 x 6.0 x 5.1 km (axis radii; the mean of the three, doubled, is the width).
// - NASA Jovian Satellite Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/joviansatfact.html :
//   radius (km) and mass (10^20 kg) of Io 1821.5 / 893.2, Europa 1560.8 / 480.0, Ganymede 2631.2 / 1481.9,
//   Callisto 2410.3 / 1075.9.
// - NASA Saturnian Satellite Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturniansatfact.html :
//   Titan radius 2575 km, mass 1345.5 x 10^20 kg; Enceladus 257 x 251 x 248 km.
// - NASA Neptunian Satellite Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/neptuniansatfact.html :
//   Triton mean radius 1353.4 km.
// - What each moon is known for (Io's volcanoes, the ocean likely under Europa's ice, Ganymede bigger than
//   Mercury, Callisto's craters, Titan's thick air, Enceladus's ice fountains, Triton's cold): NASA Science's
//   moon pages, https://science.nasa.gov/solar-system/moons/.
// Gravity where the sheet gives a mass: g = G·M / r² (G = 6.674 x 10^-11), e.g. Io 1.80 m/s².

export const EARTH_JUMP_CM = 50;
export const EARTH_G = 9.8;

/** The eight planets in order from the Sun. */
export const PLANET_IDS = Object.freeze(['mercurius', 'venus', 'aarde', 'mars', 'jupiter', 'saturnus', 'uranus', 'neptunus']);

/**
 * Per planet (NASA Planetary Fact Sheet, metric): diameter km, mean temperature °C, gravity m/s²,
 * distance from the Sun 10^6 km, orbital period in Earth days, moons (see above, as of 2025),
 * `kind`: 'rock', 'gas' (the gas giants Jupiter and Saturn) or 'ice' (the ice giants Uranus and Neptune:
 * mostly water, methane and ammonia under a gas atmosphere, as NASA calls them); the giants have no solid
 * surface (their gravity is at 1 bar). `moonsExact`: the count is settled and may be asked.
 */
export const PLANETS = Object.freeze({
  mercurius: Object.freeze({ diameter: 4879, temp: 167, gravity: 3.7, distance: 57.9, year: 88.0, moons: 0, moonsExact: true, kind: 'rock' }),
  venus: Object.freeze({ diameter: 12104, temp: 464, gravity: 8.9, distance: 108.2, year: 224.7, moons: 0, moonsExact: true, kind: 'rock' }),
  aarde: Object.freeze({ diameter: 12756, temp: 15, gravity: 9.8, distance: 149.6, year: 365.2, moons: 1, moonsExact: true, kind: 'rock' }),
  mars: Object.freeze({ diameter: 6792, temp: -65, gravity: 3.7, distance: 228.0, year: 687.0, moons: 2, moonsExact: true, kind: 'rock' }),
  jupiter: Object.freeze({ diameter: 142984, temp: -110, gravity: 23.1, distance: 778.5, year: 4331, moons: 97, moonsExact: false, kind: 'gas' }),
  saturnus: Object.freeze({ diameter: 120536, temp: -140, gravity: 9.0, distance: 1432.0, year: 10747, moons: 274, moonsExact: false, kind: 'gas' }),
  uranus: Object.freeze({ diameter: 51118, temp: -195, gravity: 8.7, distance: 2867.0, year: 30589, moons: 29, moonsExact: false, kind: 'ice' }),
  neptunus: Object.freeze({ diameter: 49528, temp: -200, gravity: 11.0, distance: 4515.0, year: 59800, moons: 16, moonsExact: false, kind: 'ice' }),
});

/** Whether you could stand on it (the giants, gas or ice, have no solid ground). */
export const hasGround = (id) => (PLANETS[id] ? PLANETS[id].kind === 'rock' : !!MOONS[id]);

/** How high a 50 cm Earth jump goes there (a planet or a moon): under a metre to 5 cm, from a metre up to
 *  10 cm (it is said in metres with one decimal, so it is rounded once: Io 272.7 cm is 2.7 m). */
export function jumpCm(id) {
  const raw = (EARTH_JUMP_CM * EARTH_G) / body(id).gravity;
  return raw >= 100 ? Math.round(raw / 10) * 10 : Math.round(raw / 5) * 5;
}

/** Gravity compared with the Earth's (one decimal, e.g. 0.4 for Mars, 2.4 for Jupiter). */
export const gravityRel = (id) => Math.round((PLANETS[id].gravity / EARTH_G) * 10) / 10;

/** How many times as wide as the Earth, rounded for children: whole numbers from 2 up, else one decimal. */
export function widthRel(id) {
  const r = PLANETS[id].diameter / PLANETS.aarde.diameter;
  return r >= 2 ? Math.round(r) : Math.round(r * 10) / 10;
}

/** The diameter rounded to hundreds of km (4879 -> 4900). */
export const diameterRounded = (id) => Math.round(PLANETS[id].diameter / 100) * 100;

/** A year there in Earth days (under two years) or Earth years (rounded), for the fact card. */
export function yearLength(id) {
  const d = PLANETS[id].year;
  return d < 730 ? { n: Math.round(d), unit: 'days' } : { n: Math.round(d / 365.25), unit: 'years' };
}

/** The value the game compares for a property. */
export function value(id, prop) {
  if (prop === 'jump') return jumpCm(id);
  const p = PLANETS[id];
  if (prop === 'size') return p.diameter;
  if (prop === 'temp') return p.temp;
  if (prop === 'moons') return p.moons;
  if (prop === 'distance') return p.distance;
  if (prop === 'year') return p.year;
  if (prop === 'jump') return jumpCm(id);
  throw new Error(`unknown property ${prop}`);
}

/**
 * How far apart two values must be before a child is asked which is bigger: never a question that
 * hangs on a few percent (Venus and the Earth are 5% apart in size, Uranus and Neptune 3%, and
 * Uranus and Neptune 5 °C in temperature). Relative for size, moons, distance and year; absolute
 * degrees for temperature; cm for the jump.
 */
export function clearlyApart(prop, a, b) {
  const [lo, hi] = a < b ? [a, b] : [b, a];
  if (prop === 'temp') return hi - lo >= 30;
  if (prop === 'jump') return hi - lo >= 20 && hi / lo >= 1.3;
  if (prop === 'moons') return hi > lo && (lo === 0 || hi / lo >= 1.5);
  return hi / lo >= 1.3;
}

// ---------- the moons ----------

const G = 6.674e-11;
const gOf = (mass20, radiusKm) => (G * mass20 * 1e20) / (radiusKm * 1000) ** 2;
const meanWidth = (a, b, c) => Math.round(((a + b + c) / 3) * 2);

/** The moons in the game: whose moon, width (km), gravity (m/s², only where we let you jump). */
export const MOONS = Object.freeze({
  maan: Object.freeze({ planet: 'aarde', diameter: Math.round(2 * 1737.4), gravity: 1.62 }),
  phobos: Object.freeze({ planet: 'mars', diameter: meanWidth(13.0, 11.4, 9.1) }),
  deimos: Object.freeze({ planet: 'mars', diameter: meanWidth(7.8, 6.0, 5.1) }),
  io: Object.freeze({ planet: 'jupiter', diameter: Math.round(2 * 1821.5), gravity: gOf(893.2, 1821.5) }),
  europa: Object.freeze({ planet: 'jupiter', diameter: Math.round(2 * 1560.8), gravity: gOf(480.0, 1560.8) }),
  ganymedes: Object.freeze({ planet: 'jupiter', diameter: Math.round(2 * 2631.2), gravity: gOf(1481.9, 2631.2) }),
  callisto: Object.freeze({ planet: 'jupiter', diameter: Math.round(2 * 2410.3), gravity: gOf(1075.9, 2410.3) }),
  titan: Object.freeze({ planet: 'saturnus', diameter: 2 * 2575, gravity: gOf(1345.5, 2575) }),
  enceladus: Object.freeze({ planet: 'saturnus', diameter: meanWidth(257, 251, 248) }),
  triton: Object.freeze({ planet: 'neptunus', diameter: Math.round(2 * 1353.4) }),
});
export const MOON_IDS = Object.freeze(Object.keys(MOONS));

/** The moons of planet p in the game (the giants: a few of the biggest of many). */
export const moonsOf = (p) => MOON_IDS.filter((m) => MOONS[m].planet === p);

/** The lower bound said for a giant's moons ("more than 90"): never an exact count that goes stale. */
export const MOONS_AT_LEAST = Object.freeze({ jupiter: 90, saturnus: 250, uranus: 25, neptunus: 15 });

/**
 * 8-10's jump: only where you jump higher than on the Earth, and clearly (Mark: "lager hoeft niet. beetje
 * anticlimax"): Mercury and Mars, the Moon and four big moons. Venus, Saturn and Uranus (55 cm) are only a
 * hair higher; the gas and ice giants have no ground.
 */
export const JUMP_BODIES = Object.freeze(['mercurius', 'mars', 'maan', 'io', 'europa', 'ganymedes', 'titan']);

/** A planet or a moon. */
export const body = (id) => PLANETS[id] || MOONS[id];
