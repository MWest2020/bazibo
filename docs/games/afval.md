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
