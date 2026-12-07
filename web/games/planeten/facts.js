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
// Pluto is a dwarf planet since 2006 (IAU) and is not in the game; neither is the Moon, which is no
// planet.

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
export const hasGround = (id) => PLANETS[id].kind === 'rock';

/** How high a 50 cm Earth jump goes there, rounded to 5 cm. */
export function jumpCm(id) {
  const g = PLANETS[id].gravity;
  return Math.round((EARTH_JUMP_CM * EARTH_G) / g / 5) * 5;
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
  if (prop === 'jump') return hi - lo >= 20;
  if (prop === 'moons') return hi > lo && (lo === 0 || hi / lo >= 1.5);
  return hi / lo >= 1.3;
}
