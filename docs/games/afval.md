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
  behind the release flag `afval-meer` (`'test'` in `web/js/release.js`: on on acceptance only), 3-5 asks 22 things instead of 8: new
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
- Free: every round for 3-5 (`meta.freeTiers`). The full version adds 6-7 and 8-10.
- Saved under `games.afval`: stars per round, the how-to cards seen and the last tier.
