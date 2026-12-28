# Afval sorteren (Sort the Rubbish)

Sorting rubbish the Dutch way, in `web/games/afval/` (id `afval`; the bins and things in `items.js`,
as data; the rounds and a choice in `rules.js`, pure and tested; every drawing in `art.js`; the
screens in `afval.js`). Mark, 1 Dec 2026: "Afval sorteren" (issue #136). Never wrong, no timers,
nothing spoken.

- One thing at a time: the child drags it to a bin, or taps the bin. Right: it drops in, the lid
  wobbles and a short line says why ("Een bananenschil is gft: daar wordt compost van."). Not right:
  it bounces back with a friendly line naming that bin, the bin greys out for this thing, and after
  two tries the right bin glows. Stars count mistakes only (once per thing).
- The bins, with a sign on the front as well as their colour (for colour-blind children and children
  who do not read): **gft** (green: fruit and vegetable peels, food scraps, garden waste), **papier**
  (blue: paper and cardboard), **pmd** (orange: plastic and metal packaging and drink cartons), the
  **glasbak** (jars and bottles), **restafval** (grey) and, for the oldest, **naar de winkel** (the
  collection box in a shop for batteries and anything with a plug or a battery).
- **Big bins** (Mark's playtest, 1 Dec 2026: "mogen de prullenbakken iets groter"): three to a row
  (two rows for five or six), each a picture of 76 px or more on phones (60 on a 320x568 phone, 56 on
  short sideways ones) and 120 on tablets, and never over the thing, its line or Bloempje
  (smoke-tested at 360x780, 390x844, 320x568, 844x390 and 768x1024).
- **Bloempje** (Mark: "iets van een blij diertje of blije bloem"): a happy flower of our own in a pot
  of compost beside the line. It grows a stage with every thing that goes into its bin (the stem gets
  longer, leaves come, the bud opens), hops a little on a right bin, tilts its head and looks puzzled
  (round eyes, one brow up, a small "o"; never sad or cross) on a bin that does not fit, and dances in
  full bloom with sparkles at the end of a round and on the end card. With reduced motion it stands
  still and its face still changes.
- **More for 3-5** (Mark's playtest, 5 Dec 2026: "Weinig variatie in de troep in 'ages 3-5'"):
  behind the release flag `afval-meer` (`true` in `web/js/release.js`, live since Mark's "Alles goed zo. Mag live allemaal." (mail of 11 Dec 2026, 11:04); `'test'` before), 3-5 asks 22 things instead of 8: new
  are an orange peel, a melon rind, an old carrot, cut grass, an empty cereal box, a paper bag, an old
  magazine, an apple sauce jar, a pickle jar and an olive oil bottle (drawn in `art.js`, `more` in
  `items.js`), and the plain things of 6-7 come earlier (old flowers, potato peels, a toilet roll tube,
  a glass jar; `young`: new at 3-5 and still new at 6-7, so 6-7's rounds stay as varied). Only things a toddler cannot sort two ways. The six free rounds together show
  all 22 (tested), and with the flag off the rounds are exactly those of before (pinned in
  `tests/afval.test.js`); `tests/afval.solvable.test.js` plays every round both ways.
- Ages: 3-5 three bins (gft, papier, glas) with plain things; 6-7 the five bins at home; 8-10 the five
  bins and the shop, with the tricky ones (a tea bag and egg shells are gft, a milk carton and a crisp
  packet are pmd, a broken drinking glass is not for the bottle bank, styrofoam and an orange net are
  rest, a clean pizza box is paper). Six rounds of six per age; the menu's rounds together show every
  thing new at that age.
- **The facts** follow Milieu Centraal's national guidance (milieucentraal.nl, "Afval scheiden": the
  pages on gft, papier en karton, plastic verpakkingen, drinkpakken and apparaten en elektra, checked
  1 Dec 2026). Municipalities differ: some sort plastic out of the rest afterwards (nascheiding, so
  pmd goes into the grey bin there), and some put drink cartons with the rest. The game teaches the
  common way with a separate pmd bin. Things whose bin depends on the town or on how dirty they are
  stay out: plastic bags, used tissues, a greasy pizza box, bottles and cans with a deposit (those go
  back to the shop), textiles. The list is data in `items.js`; Mark checks it.
- **The German rule set** (#262; Mark's answer to the digest of 14 Dec 2026, "German" in the batch of
  previews): behind the release flag `afval-de` (live since Mark's "alles mag live" (15 Dec 2026)), and
  only while the app speaks German, the game sorts the way Germany does. The bins keep their ids and signs,
  with Germany's names and colours: the **Biotonne** (brown), **Papier** (blue), the **Gelbe Tonne** (yellow,
  its sign in dark ink so it stands out on yellow), the **Glascontainer**, the **Restmüll** (grey) and, for
  8-10, back to the shop (or the Wertstoffhof). Two things change bin: **Styropor** from a packaging and the
  **orange net** are plastic packaging, so they go into the Gelbe Tonne (in the Netherlands they are rest).
  Every other thing keeps its bin; the lines that name the Gelbe Tonne, the how-to cards and the jar lines
  (in Germany the lid may stay on) are said the German way (`afval.de.*`, listed in `DE_TEXT`). Source: the
  Umweltbundesamt's poster "Wir trennen unseren Abfall" (umweltbundesamt.de, version of 23 Mar 2026:
  Biotonne with kitchen waste, food scraps, tea bags, egg shells and garden waste; Altpapier without drink
  cartons; Gelbe Tonne with every empty packaging but glass and paper, of plastic, metal or composites,
  drink cartons too; Altglas without a deposit, never drinking glasses or crockery; small electrical things
  back to the larger shops or the Wertstoffhof; batteries into the shop's collection box), and the dual
  systems' table for children "So findest du die richtige Tonne!" (muelltrennung-wirkt.de, 31 Oct 2025).
  Some towns have a Wertstofftonne for packaging and other plastic and metal together: the game teaches
  the Gelbe Tonne every town has. With the flag off, or in Dutch or English, the game is exactly as before
  (the menu rounds pinned in `tests/afval.test.js`); a round started under one rule set is dropped when the
  language changes to the other. Mark checks this list too. Tests: `tests/afval.test.js` (the German facts),
  `tests/afval.solvable.test.js` (every round both ways), smoke part `afval-de`.
- Free: every round for 3-5 (`meta.freeTiers`). The full version adds 6-7 and 8-10.
- Saved under `games.afval`: stars per round, the how-to cards seen and the last tier.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** World knowledge: which bin each thing goes in and why (Milieu Centraal).
- **Secondary:** Sorting by category: one rule per bin, shown on the bin.
- **EF:** not trained (knowledge): the rule is a fact to learn and stays on screen; nothing to hold, switch or hold back.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Afval sorteren (Sort the Rubbish, id `afval`; Mark: "Afval sorteren"): the bins and things are data
in `items.js` after Milieu Centraal's national guidance (sources in its header and in
`docs/games/afval.md`): gft, papier, pmd (with drink cartons), glas (jars and bottles; a drinking
glass is rest), rest, and for 8-10 `winkel` (batteries and anything with a plug or battery back to
the shop). Regional differences (nascheiding, drink cartons) are named in the docs; things whose bin
depends on the town or on dirt stay out (plastic bags, tissues, a greasy pizza box, deposit bottles
and cans, textiles; tested that they are absent). Every thing needs a picture in `ITEM_ART`, a tier,
`afval.item.<id>` and `afval.why.<id>` in both languages (tested); Mark checks the list. Rounds and a
choice are pure in `rules.js` (200 seeds per tier: the tier's bins and things only, every bin in a
round, no thing twice, from 6-7 on at least half new things; the menu's rounds show every thing new
at that age). Drag the thing to a bin or tap the bin (pointer events on the thing, `touch-action:
none`); right: the why line; not right: the bin greys, the line names it, counted once per thing,
after `MAX_TRIES` the right bin glows. `starsFor` counts mistakes only. Bins carry a sign as well as
their colour, and are big (Mark's playtest: "mogen de prullenbakken iets groter"; pictures 76 px or more on phones, 120 on tablets, never over the thing or its line, smoke-tested at five sizes). Bloempje (Mark: "iets van een blij diertje of blije bloem"; `flowerSvg` in `art.js`, no ids/url(#)/styles/text, tested) grows a stage per thing sorted, hops on a right bin, looks puzzled (never sad or cross) on one that does not fit, and dances in full bloom at the end and on the end card; still with reduced motion, its face still changing. No timers, no voice; the shell's `plink`, `boop`, `chime`. Free: t1 (`meta.freeTiers`).
Saved: stars per round, `howSeen`, `lastTier`.

## Art polish ('kunst-polish')

Behind the release flag `'kunst-polish'` ([art audit](../design/art-audit.md), Mark's mail of 11 Dec 2026): the cereal box's side matches its top, the net bag's lines stay inside it, the drawing's sun stays inside its frame.
