# Search engines

robots, sitemap, the heads of the pages, structured data.

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

## Search engines

**Search engines** (`web/js/seo.js`, `tests/seo.test.js`): `web/robots.txt`, `web/sitemap.xml`, and in
the heads of `index.html` and the eight parents' pages a title, a description, the canonical address,
hreflang (Dutch, English, x-default) and on the home page and Plannen / Roadmap Open Graph with
`web/img/share.png` (the Dutch feature graphic on 1200x630, made by `tools/store_shots.py`). The home page also carries one
schema.org `MobileApplication` block (`application/ld+json`: a data block, never run, so the CSP
needs no change). These name `https://bazibo.nl/` absolutely because crawlers need that; the page
never loads any of them, and that is the only exception to "relative URLs only". The home screen
is one page in two languages, so `?lang=nl` and `?lang=en` give search engines an address per
language (a saved choice still wins); its canonical link is set by `seo.js`, not in the HTML. The
home's title and description go through `t()` (`meta.title`, `meta.description`); the Dutch copy
in `index.html` must equal them, and the brand name in these static copies must equal
`brand.js` (the test checks both). The redirect pages (`/privacy/`, `/plannen/`, ...) are `noindex`
and stay out of the sitemap. A new parents' page gets the same head and a sitemap entry.
Search Console is verified by a DNS record, never a script (`docs/marketing/search-console.md`).

## Game pages

**The website's own pages** (Mark's mail of 10 Dec 2026: "Wat kunnen we toevoegen, zonder de app aan te
passen"; `tools/gen-site.mjs`, `tests/site.test.js`): static pages outside the game shell, generated, never
edited by hand (`npm run site`; `npm run stamp` runs it too):

- `/nl/spellen/<slug>/` and `/en/games/<slug>/`: one page per game a player can see (its release flag on),
  with what a child practises (`tools/site/learn.mjs`), what it does and what is free (the game's line on
  Plannen / Roadmap), its group, its ages (the README's games table) and the Dutch school groep (age minus
  3: a child of 4 starts in groep 1; for a game with a sourced `school` range in `learn.mjs`, Klok kijken,
  the groepen in which schools teach it instead, "op school in groep 3-5"), a real screenshot (`web/img/site/<id>-<lang>.webp`, shot from
  production's free version by `tools/site_shots.py`), "Speel nu" to the home screen, and one schema.org
  `VideoGame` block. A new game needs its line in `learn.mjs` with its sources (`src`, see
  [site facts](site-facts.md); `npm test` fails without), its README row and its Plannen / Roadmap line
  before its flag turns on, or the generator stops; its screenshot may follow (the page shows none until then).
- `/nl/spellen/` and `/en/games/`: every game by group.
- **A text behind a release flag** (a part of the website, `site-…` in `web/js/release.js`): the pages run no script, so
  the generator decides (`textOn`): `true` writes the text into `web/`; `'test'` leaves it out of `web/` and
  `tools/stage-accept.sh` writes the pages again into the acceptance copy with `node tools/gen-site.mjs --accept
  <dir>` (it refuses `web/`, anything inside it, also through a symlink, and an option for a dir), so the text shows on
  bazibo-accept and the PR previews only; production (`tools/stage-prod.sh`) never runs it. The acceptance cache name
  includes `gen-site.mjs`'s checksum, so a changed website text alone reaches returning testers. `'site-een-euro'` (#368, Mark's "ja", 14 Dec 2026; live since Mark's "alles mag live" (15 Dec 2026)): "€1 voor alles. Eén keer
  betalen en alles in alle spellen gaat open. Geen losse pakketten, geen abonnement. Bazibo verzamelt niets over je
  kind." on `/nl/spellen/` and `/en/games/`, said plainer in every game page's "Gratis en volledig", and a line under
  the home tiles on the website only (main.js, never in an app) (`tests/site-een-euro.test.js`). `'site-naast-methode'`
  (#418, the default "naast methode ja", mail 1a27545f3edad678, 14 Dec 2026; live since Mark's "alles mag live" (15 Dec 2026)): the teachers' pages get "Naast je
  rekenmethode" / "Next to your maths method": Bazibo replaces no method, tests and keeps nothing per pupil, fits next to
  the school's maths method for free choice time, a corner or the whiteboard, and has more than maths. No method or
  publisher is named and nothing claims to be better (`tests/site-naast-methode.test.js`).
- `/nl/leerkrachten/` and `/en/teachers/`: why it suits a school, opening a game on the whiteboard (there is
  no link that opens one game: the app has none), the games per groep, the learning areas by topic (no
  kerndoel numbers, "niet door SLO beoordeeld"; [AI search](ai-search.md#kerndoelen)).
- `/nl/leerkrachten/avg/` and `/en/teachers/gdpr/`: the privacy summary for schools on one printed A4
  (`@media print` in `css/site.css`). It says only what the privacy pages say. It says "Bazibo verzamelt geen
  gegevens van leerlingen", never "verwerkt geen persoonsgegevens": the web server's logs hold IP addresses.
  When a change alters the privacy pages (a camera, a microphone, a code), change this summary too.
- `/nl/`, `/en/`, `/de/`, `/fr/` and `/es/`, **a page per language** (Mark's mail of 17 Dec 2026: bazibo.nl/fr/ and /es/
  answered with the Dutch home screen, because the host serves `index.html` for an address it does not know): what
  Bazibo is, in that language. Its title and description are the home's `meta.title` and `meta.description` through
  `t()` in that language; hreflang names all five (x-default the English one) and the sitemap lists them as one set; a
  language picker (`nav.langs`, each language by its own name) is on these pages and in the footer of every generated
  page; "Speel nu" opens the home screen in that language (`?lang=`); the games by group with the app's own names
  (linked to the game pages in Dutch and English; German, French and Spanish link the English pages and say so), the
  word games that wait for their words in that language named apart. Only the languages a player can choose now
  (`siteLangs`, the `taal-*` flags; a killed language's page is removed by the generator). The apps are named, and Google Play and the App Store linked (in a `data-store-links` block that ships hidden
  and that `js/store-links.js`, the one script these pages run, shows on the website), only for the languages the store version speaks (`STORE_LANGS` in `gen-site.mjs`: nl, en, de while the stores have
  1.19.2; add fr and es once a store version with them is out). The home's own hreflang (`?lang=nl`, `?lang=en`) is
  unchanged.
- `web/llms.txt` and `web/llms-full.txt` (llmstxt.org): the facts and a link per game; what they do and do
  not do is in [AI search](ai-search.md).

They have the same head as the parents' pages (title with the brand, description, canonical, hreflang
nl/en/x-default, Open Graph except the print page), the strict CSP and no script at all (the language pages
in the apps' languages only `js/store-links.js`, for their store links). They are **website
only** (`tools/site-only.mjs`): not in the service worker's ASSETS (players do not download them for offline
play; they still count in its VERSION so a changed page is never served stale), and not in the apps (the
npm hook `capacitor:copy:after` runs `tools/strip-site-only.mjs` after every `cap copy` / `cap sync`). The
app's own pages link them only inside `data-web-only` blocks (the home screen's "Alle spellen · Voor
leerkrachten", the parents' pages' nav). German pages wait for step 3 of German, like the parents' pages
([Deutsch](i18n-de.md)).
