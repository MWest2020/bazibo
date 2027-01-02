import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { LANGS, allStrings, pickLang, setLang, t, getLang, addStrings } from '../web/js/i18n.js';
// the test build's words live outside web/ (tools/test-build.on.js; main.js adds them only there)
import { TEST_BUILD as TEST_BUILD_ON } from '../tools/test-build.on.js';
import '../web/games/bubbels/strings.js';
import '../web/games/dogudoku/strings.js';
import '../web/games/picturedoku/strings.js';
import '../web/games/memory/strings.js';
import { THEMES as MEMORY_THEMES, THEME_IDS as MEMORY_THEME_IDS } from '../web/games/memory/art.js';
import '../web/games/legpuzzel/strings.js';
import { PICTURE_IDS as PUZZEL_PICTURES } from '../web/games/legpuzzel/pictures.js';
import '../web/games/vier/strings.js';
import '../web/games/dammen/strings.js';
import '../web/games/baghchal/strings.js';
import '../web/games/kamertje/strings.js';
import '../web/games/weetjes/strings.js';
import '../web/games/uitleg/strings.js';
import '../web/games/schaak/strings.js';
import '../web/games/ganzen/strings.js';
import '../web/games/pachisi/strings.js';
import { LOOKS as PACHISI_LOOKS } from '../web/games/pachisi/art.js';
import '../web/games/kwartet/strings.js';
import { SETS as KWARTET_SETS } from '../web/games/kwartet/art.js';
import '../web/games/slang/strings.js';
import '../web/games/kleuren/strings.js';
import { PICTURES } from '../web/games/kleuren/pictures.js';
import { PALETTE } from '../web/games/kleuren/art.js';
import '../web/games/tekenen/strings.js';
import { STAMPS } from '../web/games/tekenen/drawing.js';
import { HUES as TEKEN_HUES, SHADES as TEKEN_SHADES } from '../web/games/tekenen/colours.js';
import '../web/games/klok/strings.js';
import { SLEEPERS as KLOK_SLEEPERS } from '../web/games/klok/time.js';
import '../web/games/letters/strings.js';
import '../web/games/verstop/strings.js';
import { SCENE_IDS as VZ_SCENES, ANIMAL_IDS as VZ_ANIMALS, CREATURE_IDS as VZ_CREATURES, FEATURE_IDS as VZ_FEATURES, SPOT_KINDS as VZ_SPOTS, TIER_IDS as VZ_TIERS } from '../web/games/verstop/rules.js';
import '../web/games/kangoeroe/strings.js';
import '../web/games/tafels/strings.js';
import '../web/games/tekenles/strings.js';
import { LESSON_IDS as TEKENLES_IDS, SAYS as TEKENLES_SAYS } from '../web/games/tekenles/lessons.js';
import { TIER_IDS as KANGOEROE_TIERS } from '../web/games/kangoeroe/hops.js';
import '../web/games/winkel/strings.js';
import { TIER_IDS as WINKEL_TIERS, ITEM_IDS as WINKEL_ITEMS, LINE_KEYS as WINKEL_LINES } from '../web/games/winkel/rules.js';
import '../web/games/kaart/strings.js';
import { PACK_IDS as KAART_PACKS } from '../web/games/kaart/packs.js';
import '../web/games/doolhof/strings.js';
import '../web/games/keuken/strings.js';
import '../web/games/kermis/strings.js';
import { TIER_IDS as KERMIS_TIERS, LINE_KEYS as KERMIS_LINES, PLAYER_COUNTS as KERMIS_COUNTS, MODES as KERMIS_MODES } from '../web/games/kermis/rules.js';
import { TIER_IDS as KEUKEN_TIERS, LINE_KEYS as KEUKEN_LINES } from '../web/games/keuken/rules.js';
import { INGREDIENT_IDS as KEUKEN_INGS, DISH_IDS as KEUKEN_DISHES, SOURCE_IDS as KEUKEN_SOURCES, ORIGIN_IDS as KEUKEN_ORIGINS, GROUP_IDS as KEUKEN_GROUPS, RECIPES as KEUKEN_RECIPES } from '../web/games/keuken/dishes.js';
import '../web/games/treintje/strings.js';
import '../web/games/codeer/strings.js';
import '../web/games/puntjes/strings.js';
import { SHAPE_IDS as PUNTJES_SHAPES, SET_IDS as PUNTJES_SETS } from '../web/games/puntjes/pictures.js';
import { pageOf as puntjesPage, partKey as puntjesPart } from '../web/games/puntjes/rules.js';
import '../web/games/schuif/strings.js';
import '../web/games/xylofoon/strings.js';
import { NOTE_NAMES as XY_NOTES, INSTRUMENT_IDS as XY_INS } from '../web/games/xylofoon/bars.js';
import '../web/games/stapeltjes/strings.js';
import '../web/games/verschillen/strings.js';
import { AGE_IDS as VERSCHILLEN_AGES } from '../web/games/verschillen/rules.js';
import { THING_NAMES as VERSCHILLEN_THINGS } from '../web/games/verschillen/strings.js';
import { AGE_IDS as SCHUIF_AGES } from '../web/games/schuif/rules.js';
import { AGES as ST_AGES, AGE_IDS as ST_AGE_IDS } from '../web/games/stapeltjes/rules.js';
import '../web/games/elastiek/strings.js';
import { AGE_IDS as TREINTJE_AGES } from '../web/games/treintje/generate.js';
import '../web/games/blokken/strings.js';
import '../web/games/glijhockey/strings.js';
import '../web/games/flipperkast/strings.js';
import '../web/games/rusttafel/strings.js';
import { AGE_IDS as BLOKKEN_AGES } from '../web/games/blokken/rules.js';
import '../web/games/mollen/strings.js';
import { AGE_IDS as MOLLEN_AGES } from '../web/games/mollen/rules.js';
import '../web/games/groei/strings.js';
import '../web/games/sps/strings.js';
import { HANDS as SPS_HANDS, FRIENDS as SPS_FRIENDS, BEST as SPS_BEST, WHY as SPS_WHY } from '../web/games/sps/rules.js';
import '../web/games/verf/strings.js';
import { TIER_IDS as VERF_TIERS, THING_IDS as VERF_THINGS } from '../web/games/verf/rules.js';
import { HUES as VERF_HUES, TONES as VERF_TONES, POT_IDS as VERF_POTS } from '../web/games/verf/mix.js';
import '../web/games/kralen/strings.js';
import '../web/games/planeten/strings.js';
import '../web/games/verhalen/strings.js';
import { STORIES as VH_STORIES, SHELVES as VH_SHELVES } from '../web/games/verhalen/stories.js';
import { TIER_IDS as KRALEN_TIERS, COLOUR_IDS as KRALEN_COLOURS, SHAPES as KRALEN_SHAPES, SIZES as KRALEN_SIZES } from '../web/games/kralen/rules.js';
import '../web/games/piano/strings.js';
import { SONG_IDS as PIANO_SONGS, KEY_IDS as PIANO_KEYS } from '../web/games/piano/songs.js';
import '../web/games/drums/strings.js';
import { RHYTHM_IDS as DRUM_RHYTHMS, PAD_IDS as DRUM_PADS, LEVELS as DRUM_LEVELS } from '../web/games/drums/kit.js';
import '../web/games/papegaai/strings.js';
import '../web/games/lachspiegel/strings.js';
import { VOICE_IDS as PARROT_VOICES } from '../web/games/papegaai/effects.js';
import '../web/games/disco/strings.js';
import { SONG_IDS as DISCO_SONGS, MOVE_IDS as DISCO_MOVES, DANCERS as DISCO_DANCERS } from '../web/games/disco/songs.js';
import '../web/games/dj/strings.js';
import { TRACK_IDS as DJ_TRACKS } from '../web/games/dj/mix.js';
import '../web/games/afval/strings.js';
import '../web/games/voeren/strings.js';
import '../web/games/eieren/strings.js';
import '../web/games/wiebijwie/strings.js';
import '../web/games/geluiden/strings.js';
import { ANIMALS as WB_ANIMALS, FAMILY_IDS as WB_FAMILIES, TIER_IDS as WB_TIERS } from '../web/games/wiebijwie/rules.js';
import { ANIMALS as GL_ANIMALS, TIER_IDS as GL_TIERS, SET as GL_SET } from '../web/games/geluiden/rules.js';
import '../web/games/moestuin/strings.js';
import '../web/games/trekker/strings.js';
import '../web/games/reis/strings.js';
import { TIER_IDS as RS_TIERS } from '../web/games/reis/rules.js';
import { STORY_IDS as RS_STORIES, TALES as RS_TALES } from '../web/games/reis/stories.js';
import { VEGGIES as MS_VEG, STAGES as MS_STAGES, TOOLS as MS_TOOLS, LIFE as MS_LIFE, TIER_IDS as MS_TIERS, HOW_KEY as MS_HOW } from '../web/games/moestuin/rules.js';
import { THINGS as TK_THINGS, PRODUCTS as TK_PRODUCTS } from '../web/games/trekker/rules.js';
import { KIND_IDS as EG_KINDS, TIER_IDS as EG_TIERS, CIJFERS as EG_CIJFERS } from '../web/games/eieren/rules.js';
import { ANIMALS as VO_ANIMALS, FOODS as VO_FOODS, UNITS as VO_UNITS, TIER_IDS as VO_TIERS } from '../web/games/voeren/data.js';
import { askableFoods as voAskable } from '../web/games/voeren/rules.js';
import { ITEM_IDS as AFVAL_ITEMS, BIN_IDS as AFVAL_BINS, TIER_IDS as AFVAL_TIERS } from '../web/games/afval/items.js';
import '../web/games/schenken/strings.js';
import { TIER_IDS as SCHENKEN_TIERS } from '../web/games/schenken/rules.js';
import { FLAVOURS as SCHENKEN_FLAVOURS } from '../web/games/schenken/art.js';
import '../web/games/beweeg/strings.js';
import '../web/games/kleurvanger/strings.js';
import { COLOUR_IDS as KLV_COLOURS, LENGTH_IDS as KLV_LENGTHS, PACE_IDS as KLV_PACES } from '../web/games/kleurvanger/plan.js';
import '../web/games/woordzoeker/strings.js';
import { TIER_IDS as WZ_TIERS } from '../web/games/woordzoeker/rules.js';
import '../web/games/zweeds/strings.js';
import '../web/games/aankleden/strings.js';
import '../web/games/tuintje/strings.js';
import '../web/games/speelplek/strings.js';
import { SCENES as SP_SCENES } from '../web/games/speelplek/rules.js';
import '../web/games/gevoelens/strings.js';
import { TIER_IDS as GV_TIERS, FEELINGS as GV_FEELINGS, FRIENDS as GV_FRIENDS, STORY_IDS as GV_STORIES, HELPER_IDS as GV_HELPERS, MIXED_IDS as GV_MIXED, STEP_IDS as GV_STEPS, LEVELS as GV_LEVELS, METERS as GV_METERS } from '../web/games/gevoelens/rules.js';
import { ITEM_IDS as TJ_ITEMS, TABS as TJ_TABS, OWN_KINDS as TJ_KINDS } from '../web/games/tuintje/garden.js';
import { ownRegions as tjRegions } from '../web/games/tuintje/art.js';
import { ITEM_IDS as AK_ITEMS, TABS as AK_TABS, OWN_ITEMS as AK_OWN } from '../web/games/aankleden/catalog.js';
import { ownRegions as akRegions } from '../web/games/aankleden/art.js';
import { TIER_IDS as ZW_TIERS, CLUE_IDS as ZW_CLUES } from '../web/games/zweeds/rules.js';
import { MOVE_IDS as BEWEEG_MOVES, LENGTH_IDS as BEWEEG_LENGTHS, MODES as BEWEEG_MODES } from '../web/games/beweeg/plan.js';
import '../web/js/random.js';
import { GAMES, GROUPS, OTHER_GROUP } from '../web/js/games.js';
import { BRAND } from '../web/js/brand.js';

addStrings(TEST_BUILD_ON.strings);

const WEB = new URL('../web/', import.meta.url).pathname;
const placeholders = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

function jsFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? jsFiles(join(dir, d.name)) : d.name.endsWith('.js') ? [join(dir, d.name)] : [],
  );
}

test('every key exists in both languages, with the same placeholders and no empty text', () => {
  const tables = allStrings();
  const keys = new Set(LANGS.flatMap((l) => Object.keys(tables[l])));
  assert.ok(keys.size > 50, `only ${keys.size} keys`);
  for (const key of keys) {
    for (const l of LANGS) {
      assert.equal(typeof tables[l][key], 'string', `${key} is missing in ${l}`);
      assert.ok(tables[l][key].trim(), `${key} is empty in ${l}`);
    }
    assert.deepEqual(placeholders(tables.en[key]), placeholders(tables.nl[key]), `placeholders differ for ${key}`);
  }
});

test('every key used in index.html and in the code exists', () => {
  const tables = allStrings();
  const html = readFileSync(join(WEB, 'index.html'), 'utf8');
  const used = new Set([...html.matchAll(/data-i18n(?:-aria)?="([^"]+)"/g)].map((m) => m[1]));
  for (const f of jsFiles(WEB)) {
    for (const m of readFileSync(f, 'utf8').matchAll(/\bt\('([a-zA-Z0-9.]+)'/g)) used.add(m[1]);
  }
  for (const g of GAMES) used.add(g.titleKey);
  for (const g of [...GROUPS, OTHER_GROUP]) used.add(g.titleKey); // the section headings on the home screen
  for (const n of [1, 2, 3]) used.add(`bubbels.win${n}`); // built as t(`bubbels.win${stars}`)
  for (const n of [1, 2, 3]) used.add(`dogudoku.win${n}`);
  for (const r of ['row', 'col', 'region', 'touch', 'bush']) used.add(`dogudoku.rule.${r}`).add(`dogudoku.oops.${r}`);
  for (const n of [1, 2, 3]) used.add(`pdoku.win${n}`);
  for (const r of ['row', 'col', 'box']) used.add(`pdoku.rule.${r}`).add(`pdoku.oops.${r}`);
  for (let v = 1; v <= 9; v++) used.add(`pdoku.pic.${v}`);
  for (const id of MEMORY_THEME_IDS) used.add(`memory.theme.${id}`).add(`memory.theme.${id}Sub`);
  for (const id of ['solo', 'duo', 'cpu']) used.add(`memory.mode.${id}`).add(`memory.mode.${id}Sub`);
  for (const id of Object.values(MEMORY_THEMES).flat()) used.add(`memory.pic.${id}`);
  for (const id of PUZZEL_PICTURES) used.add(`puzzel.pic.${id}`);
  for (const n of [1, 2, 3]) used.add(`vier.level${n}`);
  for (const id of ['big', 'small']) used.add(`vier.${id}`).add(`vier.${id}Sub`);
  for (const n of [3, 4]) used.add(`vier.row${n}`);
  for (const id of ['pup', 'bubble', 'apple', 'flower', 'fish', 'pug']) used.add(`vier.tok.${id}`);
  for (const n of [1, 2, 3]) used.add(`dam.level${n}`);
  for (const n of [1, 2, 3]) used.add(`bagh.level${n}`);
  for (const side of ['goats', 'tigers']) used.add(`bagh.side.${side}`).add(`bagh.side.${side}Sub`);
  for (const n of [1, 2, 3]) used.add(`schaak.level${n}`);
  for (const c of [1, 2]) for (let k = 1; k <= 6; k++) used.add(`schaak.p${c}.${k}`); // a square's piece, built as t(`schaak.p${color}.${kind}`)
  for (let k = 2; k <= 5; k++) used.add(`schaak.kind.${k}`); // the promotion picker
  for (const r of ['stalemate', 'repeat', 'fifty', 'material']) used.add(`schaak.draw.${r}`);
  for (const s of KWARTET_SETS) {
    used.add(`kwartet.set.${s.id}`);
    for (const c of s.cards) used.add(`kwartet.card.${c}`).add(`kwartet.the.${c}`);
  }
  for (const k of ['kid', 'cpu', 'off']) used.add(`kwartet.kind.${k}`);
  for (const n of [1, 2, 3]) used.add(`kwartet.cpu${n}`);
  for (const b of ['classic', 'winter', 'sea']) used.add(`ganzen.board.${b}`).add(`ganzen.board.${b}Sub`);
  for (const g of ['white', 'yellow', 'blue', 'pink']) used.add(`ganzen.goose.${g}`);
  for (const k of ['kid', 'cpu', 'off']) used.add(`ganzen.kind.${k}`);
  for (const l of PACHISI_LOOKS) used.add(`pachisi.p.${l.id}`);
  for (const k of ['kid', 'cpu', 'off']) used.add(`pachisi.kind.${k}`);
  for (const n of [1, 2]) used.add(`pachisi.level${n}`);
  for (const n of [2, 4]) used.add(`pachisi.pawns${n}`).add(`pachisi.pawns${n}Sub`);
  for (const m of ['ludo', 'pachisi']) {
    used.add(`pachisi.mode.${m}`).add(`pachisi.mode.${m}Sub`); // the two modes in the menu
    // lines that differ per mode, built as t(`${mode}.${key}`) (tm in pachisi.js)
    for (const k of ['how', 'boardLabel', 'trayLabel', 'trayCount', 'yourThrow', 'throw', 'countNow', 'countSelfSub', 'countAutoSub', 'pawns4Sub', 'captured', 'captured.you', 'hitStart', 'winText']) used.add(`${m}.${k}`);
  }
  for (const k of ['needSix', 'ownThere', 'tooFar', 'mustEnter', 'clearStart']) used.add(`ludo.${k}`); // why a pawn cannot move (modes.js)
  for (const g of GAMES) if (g.subKey) used.add(g.subKey); // the small line under a name on the home screen
  for (const e of ['bounce', 'goose', 'bridge', 'maze', 'woods', 'inn', 'well', 'prison', 'skip.inn', 'skip.well', 'skip.prison']) used.add(`ganzen.ev.${e}`);
  for (const s of ['goose', 'bridge', 'inn', 'well', 'maze', 'prison', 'woods', 'end', 'start']) used.add(`ganzen.sq.${s}`);
  for (const id of ['small', 'big']) used.add(`dam.${id}`).add(`dam.${id}Sub`);
  for (const look of ['pets', 'classic']) used.add(`dam.look.${look}`).add(`dam.look.${look}Sub`).add(`dam.name.${look}1`).add(`dam.name.${look}2`);
  for (const m of ['count', 'letters', 'colors']) used.add(`slang.mode.${m}`).add(`slang.mode.${m}Sub`).add(`slang.how.${m}`);
  used.add('slang.how.bump');
  for (const k of ['easy', 'medium', 'hard']) used.add(`bubbels.tier.${k}`);
  for (const n of [1, 2, 3]) used.add(`slang.win${n}`);
  for (let c = 0; c < 6; c++) used.add(`slang.color.${c}`);
  for (const p of PICTURES) used.add(`kleur.pic.${p.name}`); // built as t(`kleur.pic.${name}`)
  for (let c = 0; c < PALETTE.length; c++) used.add(`kleur.colour.${c}`);
  for (const s of STAMPS) used.add(`teken.stamp.${s}`); // built as t(`teken.stamp.${name}`)
  for (const h of TEKEN_HUES) used.add(`teken.hue.${h}`); // Meer kleuren: built as t(`teken.hue.${hue}`) in colourName
  for (let n = 0; n < TEKEN_SHADES; n++) used.add(`teken.shade.${n}`);
  for (const m of ['set', 'read', 'day', 'dig', 'alarm']) used.add(`klok.mode.${m}`).add(`klok.mode.${m}Sub`).add(`klok.how.${m}`);
  for (const k of ['t1', 't2', 't3']) used.add(`klok.alarmTier.${k}`);
  for (const w of KLOK_SLEEPERS) used.add(`klok.alarm.who.${w}`); // built as t(`klok.alarm.who.${who}`)
  for (const p of ['hour', 'minute']) used.add(`klok.alarm.${p}Up`).add(`klok.alarm.${p}Down`);
  for (const k of ['t1', 't2', 't3', 't4', 't5', 'day']) used.add(`klok.tier.${k}`);
  for (const k of ['t1', 't2', 't3']) used.add(`klok.digTier.${k}`);
  for (const k of ['d2a', 'a2d', 'setA', 'say', 'later']) used.add(`klok.dig.${k}`); // the one-line digital questions
  for (const p of ['hour', 'minute']) used.add(`klok.dig.${p}Plus`).add(`klok.dig.${p}Minus`);
  for (const n of [1, 2, 3]) used.add(`klok.win${n}`);
  for (const a of ['breakfast', 'school', 'lunch', 'play', 'dinner', 'bath', 'bed']) used.add(`klok.act.${a}`);
  for (const id of TREINTJE_AGES) used.add(`treintje.age.${id}`).add(`treintje.sub.${id}`).add(`treintje.how.${id}`);
  for (const w of ['order', 'early', 'wall', 'used']) used.add(`treintje.why.${w}`); // built as t(`treintje.why.${why}`)
  // Code: built as t(`codeer.set.${set}`), t(`codeer.lead.${set}`), t(`codeer.why.${end}`), t(`codeer.win${n}`), the cards' names
  for (const set of ['t1', 't2', 't3', 't4']) used.add(`codeer.set.${set}`).add(`codeer.lead.${set}`);
  for (const w of ['hedge', 'edge', 'puddle', 'short', 'shortMany', 'empty']) used.add(`codeer.why.${w}`);
  for (const n of [1, 2, 3]) used.add(`codeer.win${n}`);
  for (const c of ['U', 'D', 'L', 'R', 'H', 'loop']) used.add(`codeer.aria.card.${c}`);
  // Verbind de puntjes: built as t(`puntjes.set.${set}`), t(`puntjes.win${n}`), a picture's names, its parts' names
  for (const set of PUNTJES_SETS) used.add(`puntjes.set.${set}`);
  for (const n of [1, 2, 3]) used.add(`puntjes.win${n}`);
  for (const s of PUNTJES_SHAPES) {
    used.add(`puntjes.what.${s}`).add(`puntjes.pic.${s}`);
    for (const r of puntjesPage(s).regions) used.add(`puntjes.part.${puntjesPart(r.id)}`);
  }
  // Elastiekjesbord: built as t(`elastiek.<kind>.${id}`), t(`elastiek.win${n}`), t(game.line[0])
  for (const id of ['s5', 's9']) used.add(`elastiek.size.${id}`).add(`elastiek.sizeSub.${id}`);
  for (const id of ['t1', 't2', 't3']) used.add(`elastiek.tier.${id}`);
  for (const id of ['red', 'blue', 'green', 'purple']) used.add(`elastiek.colour.${id}`);
  for (const w of ['fewer', 'more', 'turned', 'mirror', 'place', 'corner']) used.add(`elastiek.why.${w}`);
  for (const k of ['closed', 'taken', 'none', 'undo']) used.add(`elastiek.say.${k}`);
  for (const k of ['free', 'copy', 'mirror', 'open', 'take']) used.add(`elastiek.lead.${k}`);
  for (const k of ['pin', 'undo', 'ghost']) used.add(`elastiek.hint.${k}`);
  for (const n of [1, 2, 3]) used.add(`elastiek.win${n}`);
  for (const k of ['pin', 'pinStart', 'winText', 'winMirror', 'howTitle', 'how', 'howMirrorTitle', 'howMirror', 'tool.take', 'tool.undo', 'tool.clear']) used.add(`elastiek.${k}`);
  for (const id of BLOKKEN_AGES) used.add(`blokken.age.${id}`).add(`blokken.sub.${id}`);
  for (const n of [1, 2, 3]) used.add(`blokken.win${n}`);
  for (const k of ['left', 'right', 'turn', 'drop']) used.add(`blokken.${k}`); // the buttons, built as t(`blokken.${act}`)
  // Glijhockey: built as t(`glijhockey.mode.${m}`), the speeds, the how-to per mode, the goal lines, the count per mode
  for (const m of ['samen', 'bol']) used.add(`glijhockey.mode.${m}`).add(`glijhockey.modeSub.${m}`).add(`glijhockey.how.${m}`).add(`glijhockey.score.${m}`);
  for (const s of ['calm', 'fast']) used.add(`glijhockey.speed.${s}`).add(`glijhockey.speedSub.${s}`);
  for (const w of ['a', 'b', 'you', 'bol']) used.add(`glijhockey.goal.${w}`);
  // Flipperkast: built as t(`flipperkast.age.${age}`), the tables, the subs, the how-to per age, the hints, the win titles
  for (const a of ['a3', 'a6', 'a8']) used.add(`flipperkast.age.${a}`).add(`flipperkast.sub.${a}`).add(`flipperkast.how.${a}`);
  for (const tb of ['tuin', 'zee', 'ruimte']) used.add(`flipperkast.table.${tb}`).add(`flipperkast.finale.${tb}`).add(`flipperkast.keep.${tb}`);
  for (const k of ['hintLaunch.a3', 'hintLaunch.more', 'hintFlip', 'hintLanes', 'saved', 'out', 'win1', 'win2', 'win3']) used.add(`flipperkast.${k}`);
  // Rusttafel: built as t(`rusttafel.act.${id}`), its line and play area per activity, the tools, the sand shapes, the bottles, the switches
  for (const id of ['strooien', 'graven', 'vijver', 'lichtjes', 'kleurenwind']) used.add(`rusttafel.act.${id}`).add(`rusttafel.sub.${id}`).add(`rusttafel.area.${id}`);
  for (const k of ['lepel', 'schud', 'graven', 'harken', 'water']) used.add(`rusttafel.tool.${k}`);
  for (const k of ['toren', 'taart', 'schelp', 'zeester']) used.add(`rusttafel.shape.${k}`);
  for (const k of ['none', 'hoog', 'rond', 'pot']) used.add(`rusttafel.bottle.${k}`);
  for (const k of ['sound', 'soft']) used.add(`rusttafel.${k}.on`).add(`rusttafel.${k}.off`);
  // Zoek de verschillen: built as t(`verschillen.age.${age}`), the how-to per age, the win titles, the buttons' words
  for (const id of VERSCHILLEN_AGES) used.add(`verschillen.age.${id}`).add(`verschillen.sub.${id}`);
  for (const k of ['a3', 'older']) used.add(`verschillen.how.${k}`);
  for (const n of [1, 2, 3]) used.add(`verschillen.win${n}`);
  for (const k of ['a', 'b']) used.add(`verschillen.aria.pic.${k}`);
  for (let c = 0; c < 5; c++) used.add(`verschillen.aria.where.${c}`);
  for (const k of ['open', 'closed', 'lid', 'noLid', 'flower', 'noFlower', 'waves']) used.add(`verschillen.aria.state.${k}`);
  for (const k of ['bigger', 'smaller', 'turned', 'dark']) used.add(`verschillen.aria.change.${k}`);
  for (const k of VERSCHILLEN_THINGS) used.add(`verschillen.aria.thing.${k}`);
  // Tegeltjes (stapeltjes): built as t(`stapeltjes.age.${a}`), t(`stapeltjes.sub.${a}`), t(`stapeltjes.layout.${id}`), t(`stapeltjes.how.${how}`), t(`stapeltjes.win${n}`), the line's keys
  for (const id of ST_AGE_IDS) {
    used.add(`stapeltjes.age.${id}`).add(`stapeltjes.sub.${id}`);
    for (const l of ST_AGES[id].layouts) used.add(`stapeltjes.layout.${l.id}`);
  }
  for (const k of ['a3', 'a6']) used.add(`stapeltjes.how.${k}`);
  for (const n of [1, 2, 3]) used.add(`stapeltjes.win${n}`);
  for (const k of ['tile.stuckTop', 'tile.stuckSides']) used.add(`stapeltjes.${k}`);
  for (const k of ['lead', 'leadPicked', 'leadPickedStuck', 'leadPickedCovered', 'leadStuckTop', 'leadStuckSides', 'leadTaken', 'leadHint', 'leadHintPicked', 'leadShuffle', 'leadWon']) used.add(`stapeltjes.${k}`);
  // Xylofoon: built as t(`xylofoon.note.${note}`), t(`xylofoon.ins.${id}`) and its `.sub`, the menu's two modes and the
  // status keys Echo keeps in a variable (xylofoon.js echoStatus)
  for (const n of XY_NOTES) used.add(`xylofoon.note.${n}`);
  for (const id of XY_INS) used.add(`xylofoon.ins.${id}`).add(`xylofoon.ins.${id}.sub`);
  for (const k of ['free', 'freeSub', 'echo', 'echoSub', 'e.good', 'e.listening', 'e.first', 'e.help', 'e.turn']) used.add(`xylofoon.${k}`);
  // Schuifpuzzel: built as t(`schuif.age.${age}`), t(`schuif.sub.${age}`), t(`schuif.how.${how}`), t(`schuif.win${n}`), the line's keys
  for (const id of SCHUIF_AGES) used.add(`schuif.age.${id}`).add(`schuif.sub.${id}`);
  for (const k of ['a3', 'a6']) used.add(`schuif.how.${k}`);
  for (const n of [1, 2, 3]) used.add(`schuif.win${n}`);
  for (const k of ['lead', 'leadHint', 'leadPeek', 'leadWon']) used.add(`schuif.${k}`);
  for (const k of ['tile', 'tileCan', 'gap']) used.add(`schuif.sq.${k}`);
  for (const k of ['peek', 'hint', 'numbers']) used.add(`schuif.${k}`);
  for (const id of MOLLEN_AGES) used.add(`mollen.age.${id}`).add(`mollen.sub.${id}`);
  for (const k of ['a3', 'a6']) used.add(`mollen.how.${k}`);
  for (const k of ['dig', 'sign']) used.add(`mollen.tool.${k}`);
  for (const k of ['grass', 'sign', 'open', 'mole']) used.add(`mollen.sq.${k}`);
  for (const n of [1, 2, 3]) used.add(`mollen.win${n}`);
  // Groeitegels: built as t(`groei.age.${age}`), t(`groei.sub.${age}`), t(`groei.how.${kind}`), t(`groei.dir.${dir}`), t(`groei.win${n}`)
  for (const id of ['a3', 'a6', 'a8', 'vrij']) used.add(`groei.age.${id}`).add(`groei.sub.${id}`);
  for (const k of ['a3', 'a6', 'vrij']) used.add(`groei.how.${k}`);
  for (const d of ['up', 'down', 'left', 'right']) used.add(`groei.dir.${d}`);
  for (const n of [1, 2, 3]) used.add(`groei.win${n}`);
  for (const h of SPS_HANDS) used.add(`sps.hand.${h}`);
  for (const f of SPS_FRIENDS) used.add(`sps.friend.${f}`).add(`sps.friendSub.${f}`);
  for (const n of SPS_BEST) used.add(`sps.best.${n}`).add(`sps.bestSub.${n}`);
  for (const k of ['on', 'off']) used.add(`sps.count.${k}`).add(`sps.countSub.${k}`);
  for (const k of [1, 2, 3]) used.add(`sps.say${k}`);
  for (const v of Object.values(SPS_WHY)) used.add(`sps.why.${v}`);
  for (const id of KRALEN_TIERS) used.add(`kralen.tier.${id}`).add(`kralen.short.${id}`).add(`kralen.how.${id}`);
  for (const c of KRALEN_COLOURS) used.add(`kralen.c.${c}`);
  for (const s of KRALEN_SHAPES) used.add(`kralen.s.${s}`);
  for (const z of KRALEN_SIZES) used.add(`kralen.z.${z}`);
  for (const k of ['right', 'try', 'help']) used.add(`kralen.${k}`); // the line under the HUD, built as t(game.said)
  for (const n of [1, 2, 3]) used.add(`kralen.win${n}`);
  // Verf mengen: built as t(`verf.<kind>.${id}`) and the lines as t(game.said[0])
  for (const id of VERF_TIERS) used.add(`verf.tier.${id}`).add(`verf.short.${id}`).add(`verf.how.${id}`);
  used.add('verf.how.studio');
  for (const id of [...VERF_HUES, ...VERF_POTS, 'wit', 'zwart', 'grijs', 'roze']) used.add(`verf.c.${id}`);
  for (const k of VERF_TONES.filter(Boolean)) used.add(`verf.tone.${k}`);
  for (const id of VERF_THINGS) used.add(`verf.the.${id}`);
  for (const n of [1, 2, 3, 4, 5]) used.add(`verf.meter.${n}`);
  for (const n of [1, 2, 3]) used.add(`verf.win${n}`);
  for (const k of ['see.one', 'see.done', 'goal.one', 'goal.right', 'goal.try', 'goal.help', 'brown.right', 'brown.try', 'brown.help', 'wheel.right', 'wheel.try', 'wheel.help', 'mix.full', 'mix.now', 'mix.right', 'mix.cleaned', 'line']) used.add(`verf.${k}`);
  for (const id of PIANO_SONGS) used.add(`piano.song.${id}`); // built as t(`piano.song.${id}`)
  for (const id of PIANO_KEYS) used.add(`piano.note.${id}`);
  for (const n of [1, 2, 3]) used.add(`piano.win${n}`);
  for (const id of DRUM_RHYTHMS) used.add(`drums.rhythm.${id}`); // built as t(`drums.rhythm.${id}`)
  for (const id of DRUM_PADS) used.add(`drums.pad.${id}`);
  for (const l of DRUM_LEVELS) used.add(`drums.level.${l.id}`).add(`drums.age.${l.id}`);
  for (const n of [0, 1, 2, 3]) used.add(`drums.win${n}`);
  for (const id of VZ_SCENES) used.add(`verstop.scene.${id}`);
  for (const id of VZ_TIERS) used.add(`verstop.tier.${id}`).add(`verstop.short.${id}`).add(`verstop.how.${id}`);
  for (const id of VZ_ANIMALS) used.add(`verstop.the.${id}`).add(`verstop.an.${id}`);
  for (const id of VZ_CREATURES) used.add(`verstop.the.${id}`);
  for (const id of VZ_FEATURES) used.add(`verstop.feat.${id}`).add(`verstop.bare.${id}`);
  for (const id of VZ_SPOTS) used.add(`verstop.spot.${id}`);
  for (const n of [1, 2, 3]) used.add(`verstop.win${n}`);
  for (const id of PARROT_VOICES) used.add(`papegaai.voice.${id}`); // built as t(`papegaai.voice.${id}`)
  for (const k of ['start', 'opening', 'listening', 'listeningTap', 'playing', 'again', 'nothing', 'first', 'ready']) used.add(`papegaai.say.${k}`);
  for (const id of KANGOEROE_TIERS) used.add(`kangoeroe.tier.${id}`).add(`kangoeroe.short.${id}`).add(`kangoeroe.how.${id}`);
  for (const k of ['count', 'add', 'land', 'missing', 'skipOn', 'skipBack']) used.add(`kangoeroe.lead.${k}`);
  for (const n of [1, 2, 3]) used.add(`kangoeroe.win${n}`);
  // Leren tekenen: built as t(`tekenles.l.${id}`), t(`tekenles.do.${say}`), t(`tekenles.say.${kind}`)
  for (const id of TEKENLES_IDS) used.add(`tekenles.l.${id}`);
  for (const k of TEKENLES_SAYS) used.add(`tekenles.do.${k}`);
  for (const k of ['good', 'more', 'again', 'free']) used.add(`tekenles.say.${k}`);
  // Tafels: built as t(`tafels.support.${kind}`), t(`tafels.win${n}`), and the chosen line by number
  for (const k of ['swap', 'plus', 'minus', 'double', 'half', 'ten', 'one']) used.add(`tafels.support.${k}`);
  for (const n of [1, 2, 3]) used.add(`tafels.win${n}`);
  used.add('tafels.chosen').add('tafels.chosenMany');
  // Keukentje: built as t(`keuken.<kind>.${id}`)
  for (const id of KEUKEN_TIERS) used.add(`keuken.tier.${id}`).add(`keuken.short.${id}`).add(`keuken.how.${id}`);
  for (const k of KEUKEN_LINES) used.add(k); // the cook's lines, built by cookLine
  for (const n of [1, 2, 3]) used.add(`keuken.win${n}`);
  for (const id of KEUKEN_INGS) used.add(`keuken.ing.${id}`);
  for (const id of KEUKEN_DISHES) used.add(`keuken.dish.${id}`).add(`keuken.the.${id}`);
  for (const id of KEUKEN_SOURCES) used.add(`keuken.src.${id}`).add(`keuken.gives.${id}`);
  for (const id of KEUKEN_ORIGINS) used.add(`keuken.fact.${id}`);
  for (const id of KEUKEN_GROUPS) used.add(`keuken.group.${id}`);
  for (const [r, steps] of Object.entries(KEUKEN_RECIPES)) steps.forEach((_, k) => used.add(`keuken.step.${r}.${k + 1}`));
  // Kleurenkermis: built as t(`kermis.<kind>.${id}`)
  for (const id of KERMIS_TIERS) used.add(`kermis.tier.${id}`).add(`kermis.short.${id}`).add(`kermis.how.${id}`);
  for (const k of KERMIS_LINES) used.add(k); // the chameleon's lines, built by hostLine
  for (const n of KERMIS_COUNTS) used.add(`kermis.players.${n}`);
  for (const m of KERMIS_MODES) used.add(`kermis.mode.${m}`).add(`kermis.mode.${m}Sub`);
  for (const k of ['alone', 'turtle', 'calm', 'race']) used.add(`kermis.who.${k}`);
  for (const k of ['race', 'raceTurtle']) used.add(`kermis.how.${k}`);
  for (const n of [1, 2, 3]) used.add(`kermis.win${n}`);
  for (const k of ['winText', 'winTogether', 'raceWon', 'raceTie', 'raceYouWon', 'raceTurtleWon']) used.add(`kermis.${k}`);
  for (const id of WINKEL_TIERS) used.add(`winkel.tier.${id}`).add(`winkel.short.${id}`).add(`winkel.how.${id}`);
  for (const k of WINKEL_LINES) used.add(k); // the shopkeeper's lines, built by shopLine
  for (const id of WINKEL_ITEMS) used.add(`winkel.item.${id}`);
  for (const n of [1, 2, 3]) used.add(`winkel.win${n}`);
  for (const id of KAART_PACKS) used.add(`kaart.pack.${id}`);
  for (const k of ['t1', 't2', 't3.cities', 't3.seas']) used.add(`kaart.tier.${k}`);
  for (const k of ['puzzle', 'where', 'point.city', 'point.sea']) used.add(`kaart.how.${k}`);
  for (const n of [1, 2, 3]) used.add(`kaart.win${n}`);
  for (const m of ['abc', 'word', 'count']) {
    used.add(`doolhof.mode.${m}`).add(`doolhof.mode.${m}Sub`).add(`doolhof.how.${m}`);
    for (const k of ['t1', 't2', 't3']) used.add(`doolhof.tier.${m}.${k}`);
  }
  for (const n of [1, 2, 3]) used.add(`doolhof.win${n}`);
  // the four games of batch 2 (1 Dec 2026), built as t(`<game>.<kind>.${id}`)
  for (const id of DISCO_SONGS) used.add(`disco.song.${id}`);
  for (const id of DISCO_MOVES) used.add(`disco.move.${id}`);
  for (const id of DISCO_DANCERS) used.add(`disco.dancer.${id}`);
  for (const id of DJ_TRACKS) used.add(`dj.track.${id}`);
  for (const id of ['rush', 'fill', 'laser', 'tada', 'ohyeah']) used.add(`dj.fx.${id}`);
  for (const k of ['toRecord', 'toPads', 'scratchLead', 'fader', 'fadeLoops', 'fadeFx', 'fadeText']) used.add(`dj.${k}`);
  for (const k of ['record', 'recordStop', 'playSet', 'stopSet', 'noSet', 'recording', 'playing', 'lead', 'saved']) used.add(`dj.${k}`);
  for (const k of ['play', 'stop']) used.add(`disco.${k}`);
  for (const id of AFVAL_TIERS) used.add(`afval.tier.${id}`).add(`afval.short.${id}`).add(`afval.how.${id}`);
  for (const id of AFVAL_ITEMS) used.add(`afval.item.${id}`).add(`afval.why.${id}`);
  // Dieren voeren: built as t(`voeren.${kind}.${id}`)
  for (const id of VO_TIERS) used.add(`voeren.tier.${id}`).add(`voeren.how.${id}`);
  for (const a of Object.keys(VO_ANIMALS)) for (const k of ['n', 'q.food', 'q.count', 'yes', 'countYes']) used.add(`voeren.${k}.${a}`);
  for (const f of VO_FOODS) used.add(`voeren.f.${f}`);
  for (const u of [...VO_UNITS, ...new Set(Object.values(VO_ANIMALS).flatMap((a) => a.never))]) used.add(`voeren.u.${u}`);
  for (const f of voAskable(Object.keys(VO_ANIMALS))) used.add(`voeren.q.animal.${f}`);
  for (const n of [1, 2, 3]) used.add(`voeren.win${n}`).add(`eieren.win${n}`);
  for (const id of EG_TIERS) used.add(`eieren.tier.${id}`).add(`eieren.how.${id}`);
  used.add(`eieren.how.${EG_CIJFERS}`); // Cijfers (flag 'eieren-cijfers'): its own how-to card, the number words on the sign
  for (let n = 1; n <= 6; n++) used.add(`eieren.num.${n}`);
  for (const k of EG_KINDS) used.add(`eieren.kind.${k}`);
  // Wie hoort bij wie? and Boerderijgeluiden: built as t(`${game}.${kind}.${id}`)
  for (const n of [1, 2, 3]) used.add(`wiebijwie.win${n}`).add(`geluiden.win${n}`);
  for (const id of WB_TIERS) used.add(`wiebijwie.tier.${id}`);
  for (const a of WB_ANIMALS) used.add(`wiebijwie.n.${a}`);
  for (const f of WB_FAMILIES) used.add(`wiebijwie.pair.${f}`);
  for (const id of GL_TIERS) used.add(`geluiden.tier.${id}`);
  for (const r of GL_SET) used.add(`geluiden.how.${r.animals.length}`); // the how-to card says how many animals
  for (const a of GL_ANIMALS) used.add(`geluiden.n.${a}`).add(`geluiden.the.${a}`).add(`geluiden.yes.${a}`);
  // Moestuin and Trekkerroute: built as t(`${game}.${kind}.${id}`)
  for (const id of MS_TIERS) used.add(`moestuin.tier.${id}`);
  for (const id of Object.values(MS_HOW)) used.add(`moestuin.how.${id}`); // a how-to card per kind of step
  for (const v of MS_VEG) used.add(`moestuin.veg.${v}`).add(`moestuin.askTool.${v}`).add(`moestuin.askOrder.${v}`).add(`moestuin.yesOrder.${v}`).add(`moestuin.yesHarvest.${v}`);
  for (const st of MS_STAGES) used.add(`moestuin.stage.${st}`);
  for (const tool of MS_TOOLS) used.add(`moestuin.tool.${tool}`).add(`moestuin.askBed.${tool}`);
  for (const tool of ['zaadje', 'gieter']) used.add(`moestuin.yes.${tool}`); // the basket's line names the harvest (moestuin.yesHarvest)
  for (const c of MS_LIFE) used.add(`moestuin.life.${c}`);
  for (const n of [1, 2, 3]) used.add(`moestuin.win${n}`).add(`trekker.win${n}`);
  for (const k of [...TK_THINGS, 'grass', 'tractor', 'gate', 'gateOpen', 'route', 'koe', 'koeDone', 'kind']) used.add(`trekker.cell.${k}`);
  for (const k of ['thing', 'far', 'gates', 'order0']) used.add(`trekker.no.${k}`);
  used.add('trekker.cell.tractor.melk');
  for (const p of TK_PRODUCTS) {
    for (const k of ['cell.zuivel', 'cell.zuivelDone', 'cell.kindBlij', 'cell.tractor', 'go.zuivel', 'go.kind', 'at.zuivel', 'home', 'winText', 'no.order1']) used.add(`trekker.${k}.${p}`);
  }
  // Verhaalreis: built as t(`reis.${story}.${k}`), t(`reis.q.${kind}...`), t(`reis.${tale}.q${i}.${tier}`)
  for (const s of RS_STORIES.filter((x) => !RS_TALES.includes(x))) for (const k of ['title', 'blurb', 'start', 'step1', 'beat2', 'step3', 'beat4', 'step5', 'beat6', 'step7', 'beat8', 'step9', 'end', 'wait']) used.add(`reis.${s}.${k}`);
  for (const s of RS_TALES) for (let i = 1; i <= 10; i++) {
    used.add(`reis.${s}.line${i}`);
    for (const id of RS_TIERS) used.add(`reis.${s}.q${i}.${id}`);
  }
  for (const s of RS_TALES) for (const k of ['title', 'blurb', 'end', 'wait']) used.add(`reis.${s}.${k}`);
  for (const u of ['euro', 'meter']) used.add(`reis.unit.${u}`);
  for (const th of ['geitje', 'hoogte']) for (const sz of ['klein', 'middel', 'groot']) used.add(`reis.size.${th}.${sz}`);
  used.add('reis.bonen.snore').add('reis.say.gat').add('reis.say.tien');
  for (const n of [1, 2, 3]) used.add(`reis.win${n}`);
  for (const k of ['tel.cadeau', 'tel.schaap', 'tel.boon', 'kleur.ballon', 'kleur.emmer', 'kleur.vogel', 'vorm.rondje', 'vorm.vierkant', 'vorm.driehoek', 'vorm.ster', 'plus', 'min', 'keer', 'gat', 'tien']) used.add(`reis.q.${k}`);
  for (const c of ['rood', 'blauw', 'geel', 'groen']) used.add(`reis.colour.${c}`);
  for (const sh of ['rondje', 'vierkant', 'driehoek', 'ster']) used.add(`reis.shape.${sh}`);
  for (const id of AFVAL_BINS) used.add(`afval.bin.${id}`).add(`afval.not.${id}`);
  for (const n of [1, 2, 3]) used.add(`afval.win${n}`).add(`schenken.win${n}`);
  for (const id of SCHENKEN_TIERS) used.add(`schenken.tier.${id}`);
  for (const f of SCHENKEN_FLAVOURS) used.add(`schenken.flavour.${f.id}`);
  for (const w of ['full', 'colour', 'done']) used.add(`schenken.why.${w}`);
  for (const id of BEWEEG_MOVES) used.add(`beweeg.move.${id}`).add(`beweeg.how.${id}`);
  for (const id of BEWEEG_LENGTHS) used.add(`beweeg.length.${id}`).add(`beweeg.lengthSub.${id}`);
  for (const id of BEWEEG_MODES) used.add(`beweeg.mode.${id}`).add(`beweeg.modeSub.${id}`);
  for (const id of ['warm', 'move', 'cool']) used.add(`beweeg.part.${id}`);
  for (const k of ['pause', 'play']) used.add(`beweeg.${k}`);
  for (const id of KLV_LENGTHS) used.add(`kleurvanger.length.${id}`).add(`kleurvanger.lengthSub.${id}`);
  for (const id of KLV_PACES) used.add(`kleurvanger.pace.${id}`).add(`kleurvanger.paceSub.${id}`);
  for (const id of KLV_COLOURS) used.add(`kleurvanger.colour.${id}`).add(`kleurvanger.touch.${id}`);
  for (const k of ['pause', 'play']) used.add(`kleurvanger.${k}`);
  for (const id of WZ_TIERS) used.add(`woordzoeker.tier.${id}`).add(`woordzoeker.short.${id}`).add(`woordzoeker.how.${id}`);
  for (const n of [1, 2, 3]) used.add(`woordzoeker.win${n}`);
  for (const id of TJ_ITEMS) used.add(`tuintje.item.${id}`).add(`tuintje.the.${id}`);
  for (const tb of TJ_TABS) used.add(`tuintje.tab.${tb.id}`);
  for (const k of TJ_KINDS) for (const r of tjRegions(k)) used.add(`tuintje.part.${r}`).add(`tuintje.kind.${k}`);
  for (const k of ['garden', 'gardenEmpty', 'cleared1', 'painted']) used.add(`tuintje.${k}`); // built as t(cond ? a : b)
  // Speelplek: names, holders, open and closed, built as t(`speelplek.<kind>.${id}`)
  for (const sc of SP_SCENES) {
    used.add(`speelplek.place.${sc.id}`);
    for (const x of [...sc.things, ...sc.fixed]) used.add(`speelplek.n.${x.id}`);
    for (const f of sc.fixed) used.add(`speelplek.on.${f.id}`).add(`speelplek.off.${f.id}`);
    for (const x of [...sc.things, ...sc.fixed]) if (x.holds || ['friend', 'plate', 'pot', 'basket'].includes(x.kind)) used.add(`speelplek.at.${x.id}`);
  }
  for (const k of ['nightOn', 'dayOn']) used.add(`speelplek.${k}`);
  for (const s of VH_STORIES) for (const k of ['title', 'place', 'from', ...Array.from({ length: s.pages }, (_, n) => n + 1)]) used.add(`verhalen.${s.id}.${k}`); // Verhalen: built as t(`verhalen.${id}.${k}`)
  for (const sh of VH_SHELVES) used.add(`verhalen.shelf.${sh.id}`); // the Boekenplank's shelves
  for (const id of GV_TIERS) used.add(`gevoelens.tier.${id}`).add(`gevoelens.how.${id}`);
  for (const f of [...GV_FEELINGS, 'rustig']) used.add(`gevoelens.feeling.${f}`);
  for (const f of GV_FEELINGS) used.add(`gevoelens.cue.${f}`).add(`gevoelens.look.${f}`).add(`gevoelens.todayTitle.${f}`).add(`gevoelens.today.${f}`);
  for (const id of GV_FRIENDS) used.add(`gevoelens.friend.${id}`);
  for (const id of GV_STORIES) used.add(`gevoelens.story.${id}`).add(`gevoelens.why.${id}`);
  for (const id of GV_HELPERS) used.add(`gevoelens.helper.${id}`).add(`gevoelens.helps.${id}`);
  for (const id of GV_MIXED) used.add(`gevoelens.mixed.${id}`).add(`gevoelens.mixedHint.${id}`).add(`gevoelens.mixedWhy.${id}`);
  for (const id of GV_STEPS) used.add(`gevoelens.m.${id}`);
  for (const id of GV_LEVELS) used.add(`gevoelens.level.${id}`);
  for (const m of GV_METERS) used.add(`gevoelens.meterLead.${m.feeling}`);
  for (const k of ['yes', 'yesWord', 'calmer', 'mixedOne', 'mixedDone', 'meterNext', 'meterDone', 'meterCalm', 'try', 'tryWord', 'glow', 'glowWord', 'mixedGlow', 'mixedGlowOne', 'meterTry', 'meterGlow']) used.add(`gevoelens.${k}`); // built as t(game.said[0])
  for (const id of AK_ITEMS) used.add(`aankleden.item.${id}`).add(`aankleden.the.${id}`);
  for (const tb of AK_TABS) used.add(`aankleden.tab.${tb.id}`);
  for (const id of AK_OWN) for (const r of akRegions(id)) used.add(`aankleden.part.${r}`);
  for (const k of ['count', 'countOne', 'friendWears', 'friendWearsOne', 'wearsNothing', 'wearsList', 'onSwap', 'painted', 'cleared']) used.add(`aankleden.${k}`); // built as t(cond ? a : b)
  for (const id of ZW_TIERS) used.add(`zweeds.tier.${id}`).add(`zweeds.short.${id}`).add(`zweeds.how.${id}`);
  for (const n of [1, 2, 3]) used.add(`zweeds.win${n}`);
  for (const id of ZW_CLUES) used.add(`zweeds.clue.${id}`);
  for (const k of ['right', 'rightLeft', 'almost', 'marks', 'give', 'across', 'down', 'cell', 'cellEmpty', 'cellRight', 'cellOff']) used.add(`zweeds.${k}`); // built as t(game.said) or t(cond ? a : b)
  for (const k of ['found', 'none', 'none2', 'nudge', 'nudge2', 'already', 'hint1', 'hint2', 'cell', 'cellFound', 'cellHint', 'clueWord', 'clueWordFound']) used.add(`woordzoeker.${k}`); // built as t(game.said) or t(cond ? a : b)
  for (const key of used) assert.ok(key in tables.nl, `"${key}" is used but has no text`);
});

test('the device language is followed, with Dutch as the fallback', () => {
  assert.equal(pickLang(null, ['en-GB', 'nl']), 'en');
  assert.equal(pickLang(null, ['nl-BE']), 'nl');
  // German as the flag 'taal-de' has it: off (a kill) the next language or Dutch, on German
  const noDe = ['nl', 'en'];
  assert.equal(pickLang(null, ['de-DE', 'en-US'], noDe), 'en');
  assert.equal(pickLang(null, ['de-DE', 'fr'], noDe), 'nl');
  assert.equal(pickLang('de', ['nl'], noDe), 'nl', 'a saved German is ignored while German is off');
  assert.equal(pickLang(null, ['de-DE', 'en-US'], [...noDe, 'de']), 'de');
  assert.equal(pickLang(null, ['de-AT'], [...noDe, 'de']), 'de');
  assert.equal(pickLang(null, []), 'nl');
  assert.equal(pickLang('en', ['nl']), 'en'); // a saved choice wins
  assert.equal(pickLang('xx', ['en']), 'en');
});

test('t() fills placeholders and the brand name, and switches language', () => {
  setLang('nl');
  assert.equal(t('bubbels.level', { n: 4 }), 'Level 4');
  assert.match(t('offer.web'), new RegExp(`${BRAND.name}-app`));
  setLang('en');
  assert.equal(getLang(), 'en');
  assert.equal(t('bubbels.lastFree'), 'That was the last free level.');
  assert.equal(t('no.such.key'), 'no.such.key');
  setLang('nl');
});

test('the brand has a name and a tagline in every language', () => {
  assert.ok(BRAND.name);
  for (const l of LANGS) assert.ok(BRAND.tagline[l], `tagline missing for ${l}`);
});

test('every game sits in one section of the home screen, and no section is empty', () => {
  const ids = GROUPS.map((g) => g.id);
  assert.equal(new Set(ids).size, ids.length, 'a section id twice');
  assert.ok(!ids.includes(OTHER_GROUP.id), 'the fallback section is not a real one');
  for (const g of GAMES) assert.ok(ids.includes(g.group), `${g.id}: group ${g.group} is not in GROUPS`);
  for (const id of ids) assert.ok(GAMES.some((g) => g.group === id), `section ${id} has no games`);
});

test('Over Bazibo: every paragraph in both languages, short, Mark by first name only, mail as text', () => {
  const tables = allStrings();
  const html = readFileSync(join(WEB, 'index.html'), 'utf8');
  const screen = html.slice(html.indexOf('id="screen-about"'), html.indexOf('</section>', html.indexOf('id="screen-about"')));
  const keys = [...screen.matchAll(/data-i18n="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(keys.length >= 10, `only ${keys.length} strings on the about screen`);
  const prose = keys.filter((k) => !['about.title', 'about.privacyLink'].includes(k));
  for (const l of LANGS) {
    for (const k of keys) assert.ok(tables[l][k]?.trim(), `${k} is missing in ${l}`);
    const words = prose.map((k) => tables[l][k]).join(' ').split(/\s+/).length;
    assert.ok(words >= 150 && words <= 250, `${l}: ${words} words (Mark asked for a short page)`);
    const all = prose.map((k) => tables[l][k]).join(' ');
    assert.match(all, /hallo@bazibo\.nl/, `${l}: the mail address`);
    assert.match(all, /Bagh-Chal/, `${l}: the Bagh-Chal nugget`);
    assert.doesNotMatch(all, /Westerweel|\+31|\b06[-\s]?\d/, `${l}: first name only, no phone number`);
  }
  // the address is plain text, as on the privacy page: no mailto link leaves the app ungated
  assert.doesNotMatch(screen, /mailto:/);
  assert.match(screen, /<a id="about-privacy" href="nl\/privacy\/index.html"/);
  // reached from the settings, and back to them
  assert.match(html, /id="btn-about"[^>]*data-go="about"/);
  assert.match(screen, /data-go="settings"/);
});

// Mark's playtest of 5 Dec 2026: in English, Mijn tuintje's title said "Mijn tuintje". Its title had
// the same id as Treintje's (`tj-title`), so the game wrote its English title into Treintje's bar
// and its own kept the Dutch of index.html. A game finds its elements by id: every id is used once.
test('index.html: every id is used once (a game never writes into another game\'s element)', () => {
  const html = readFileSync(join(WEB, 'index.html'), 'utf8');
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const twice = [...new Set(ids.filter((id, k) => ids.indexOf(id) !== k))];
  assert.deepEqual(twice, [], `ids used more than once: ${twice.join(', ')}`);
});
