// What the shell needs to know about the Rusttafel (Calm Table, id `rusttafel`), without loading the game: one tile in
// Creatief that opens five calm activities (docs/plans/designs-2026-12.md part 3, the defaults of #513: one tile inside
// Creatief). Free: the Zandtafel's Strooien with its first four colours, and the Vijver. The full version (the one
// app-wide purchase) adds the other four colours, the toverlepel and the bottles in Strooien, the Zandtafel's Graven en
// bouwen, Lichtjes and Kleurenwind.
export const ACTIVITIES = Object.freeze(['strooien', 'graven', 'vijver', 'lichtjes', 'kleurenwind']);
export const FREE_ACTIVITIES = Object.freeze(['strooien', 'vijver']);
export const FREE_SAND_COLOURS = 4; // sand.js SAND_COLOURS: the first four
export const FULL_TOOLS = Object.freeze(['lepel', 'fles']);

export const meta = Object.freeze({
  id: 'rusttafel',
  titleKey: 'games.rusttafel',
  group: 'creative', // the section on the home screen (GROUPS in js/games.js): calm free play, after Speelplek
  /** Is this choice (`{ activity }`, `{ colour }` index, `{ tool }`) behind the full version? */
  isLocked(choice, owned) {
    if (owned) return false;
    if (choice.activity !== undefined && !FREE_ACTIVITIES.includes(choice.activity)) return true;
    if (choice.colour !== undefined && !(choice.colour >= 0 && choice.colour < FREE_SAND_COLOURS)) return true;
    if (choice.tool !== undefined && FULL_TOOLS.includes(choice.tool)) return true;
    return false;
  },
});
