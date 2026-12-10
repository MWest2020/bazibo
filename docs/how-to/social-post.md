# Make the Instagram post for an update

Every update parents can see gets one Instagram post on `bazibo_app`, in the style of the kit Mark
liked on 2 Dec 2026 ("stijlpakketten zijn er goed uit. misschien dat voor elke update die we doen
gebruiken?"). One command makes the images and a draft caption. Mark posts it by hand.

## When

After each [promote](web-release.md) that changes something a parent or child can see: a new game,
a game that plays or looks different, a new level, mode or picture. Not for fixes nobody notices,
tests, docs or tooling. One post per promote. If one promote has several visible changes, pick up
to three games for one carousel.

## Run it

```sh
npm run social -- --update treintje-hekjes --games treintje \
  --title "Treintje: nu met hekjes" --tag Verbeterd \
  --note "In elke leeftijd staan nu hekjes langs het spoor. Je kind zoekt er een weg omheen, en elke puzzel is op te lossen."
```

| Option | What |
| --- | --- |
| `--update <slug>` | name of the update and of its folder (`a-z`, `0-9`, `-`) |
| `--games a,b,c` | 1 to 3 game ids (the folders in `web/games/`). One game makes one post; two or three make a carousel: a cover with every game's tile and the first game's screen, then one slide per further game |
| `--title "…"` | the heading on the first image, and the first line of the caption |
| `--tag "…"` | the coloured label in the header: `Nieuw` (default, pink), `Verbeterd`, `Leren`... Any tag but `Nieuw` takes the first game's group colour; `--tag-color <group>` picks another |
| `--note "…"` | one or two sentences for parents on what changed. It goes under the title and into the caption. Write it for every update: the game's own description says what the game is, not what is new |
| `--desc id="…"` | replace a game's description (taken from its `strings.js`, see below) |
| `--hashtags a,b` | extra hashtags; the tool keeps 5 to 10 in all |
| `--theme ink\|cream` | the background. Without it the tool takes the opposite of the last update it made in this output folder, so the grid alternates ink and cream like the kit (the kit ended on cream, so the first update is ink). That memory is the gitignored folder on one machine: on a fresh checkout, check the last post on Instagram and pass `--theme` |
| `--base <url>` | the site to shoot, default https://bazibo-accept.pages.dev |
| `--free` | shoot the free web version. By default the screenshots are taken as the full version (a stand-in for the store plugin, as in the smoke test), so no padlock shows. Nothing is bought. The acceptance site is a test build with everything unlocked and a badge ([test links](test-links.md)), so for the free version use `--base https://bazibo.nl` |
| `--no-shoot` | reuse the screenshots already in the folder, for example after changing the title |
| `--out <dir>` | the output root instead of `tools/social/out/`; a run only replaces its own `<slug>.png` / `<slug>-a/b/c.png` there |

Right after a promote the acceptance site shows exactly what went live. If something was merged
after the promote, shoot the production copy instead: `--base https://bazibo-prod.pages.dev/` (the same build as bazibo.nl).
Never point it at bazibo.nl more than once: its shared host blocks our IP after repeated requests.
Each run loads a site's home page once plus once per game; it never loops.

### What it writes

Everything goes to `tools/social/out/<slug>/`, which git ignores:

- `<slug>.png`, or `<slug>-a.png`, `-b.png`, `-c.png` for a carousel: 1080x1350 (4:5).
- `caption.md`: the caption, the hashtags, the alt text per image and the checklist below. It is a
  draft: read it and change it before posting.
- `shots/`: the screenshots (390x844 at 3x, from the site in `--base`) and `errors.txt`.
- `post.json`: what was made and with which background (for the alternation).

The command prints the absolute paths, and a **check** list when something needs a look: text
that runs over a slide (shorten `--title`, `--note` or `--desc`), a game without a description, a
screenshot that fell back to the game's menu, or a word that breaks the content rules.

### Where the words come from

- **Name and group** from the game's `meta.js` (`titleKey`, `group`) and its Dutch strings, so the
  name is exactly what the app shows.
- **Description**: the first of the game's how-to texts (`<id>.how`, `<id>.how.a3`, `<id>.how.t1`,
  `<id>.how.free`, then any other `<id>.how.*` in the order of its strings file), else its
  `<id>.lead` line; sentences with a `{placeholder}` are left out, `!` becomes `.`, at most 260
  characters. These texts speak to the child ("Sleep met je vinger..."), so reword them for parents
  when it reads oddly. Some games have none (the board games, Kleurplaten, Piano, Bubbels...): then
  `caption.md` says so; pass `--desc`.
- **Caption template**: the title, the note, `Name: description` per game, then "Speel gratis op
  bazibo.nl." (a carousel: "Swipe voor beide/alle drie, en speel gratis op bazibo.nl."), then the
  hashtags: `#bazibo #leerspelletjes`, two or three per group, then general ones.
- **Alt text** per image: the background, the heading, the text under it, the game on the phone,
  and the footer.

### Screenshots

`tools/social/shoot.mjs` opens each game from its home tile on a 390x844 phone and takes its tile
and one screen. Games with a scene in `SCENES` are played a little first (Treintje lays part of its
track, Blokkenregen drops blocks, DJ-set starts three pads, and so on); any other game taps its first
free level or option and its Play button, and when that does not open a game, the menu is used. A
new game that deserves a better picture gets a scene there.

## On this machine

Playwright for Node is not part of the repo (the app has no build step, and CI's `npm test`
installs nothing). The tool looks for it in `PLAYWRIGHT_MODULE`, then `node_modules`, then
`~/e2e-tools/node_modules`; install it there with `npm i --prefix ~/e2e-tools playwright` if
missing. The browser is `CHROME`, else the newest headless shell in `~/.cache/ms-playwright`. On
the agent host, run browsers with a memory cap and only when none is running:

```sh
pgrep -c chrome-headless   # must print 0
timeout -s KILL 900 systemd-run --user --scope -q -p MemoryMax=1500M -p MemorySwapMax=0 \
  npm run social -- --update … --games … --title "…"
```

## Posting (Mark, by hand)

Once the Instagram token is there, a post goes into the queue and out through the API after Mark's
akkoord: [Instagram](instagram.md). Until then, or by hand, Mark posts from his phone:

1. Put the images on the phone.
2. In Instagram tap **+** → **Bericht**. For a carousel tap **Meerdere selecteren** and pick a, b, c in
   that order.
3. Tap the two-arrows icon so the whole 4:5 image shows. **Volgende**, no filter, **Volgende**.
4. Paste the caption from `caption.md`.
5. **Geavanceerde instellingen** → **Alternatieve tekst schrijven**: paste the alt text per image.
6. **Delen**.

## Content rules

- Talk to parents: what the child does and learns, calmly. No hype ("super", "geweldig", "!"), no
  emoji.
- No pressure to buy: no price, no "nu downloaden", no "beperkte tijd". The price is in the "Voor
  ouders" post of the kit only. "Speel gratis op bazibo.nl" is the one call to action.
- Only Bazibo's own art (`design/brand/`) and real screenshots of the app. No stock photos, nobody
  else's characters, never real children.
- Game names as the app shows them; nothing that is not live yet.

The tool checks the caption and the title for exclamation marks, price and buying words, urgency,
hype words and emoji, and lists what it finds; the rest is Mark's eye.

## Code and tests

`tools/social/`: `social.mjs` (the command), `layout.mjs` (the slides as HTML: colours from
`design/brand/tokens.json`, the mark and wordmark from `design/brand/logo/`, Nunito from
`web/fonts/bazibo-sans.woff2`, Fredoka from `tools/social/fonts/` with its OFL licence),
`caption.mjs` (the words), `shoot.mjs` (the screenshots), `browser.mjs` (finding Playwright).

`tests/social.test.js` (part of `npm test`) checks the caption template, hashtags, alt text, the
content check, the slides' HTML, the options and the alternation, without a network or browser. A
render of a fixture slide at a quarter size runs only with `SOCIAL_BROWSER_TEST=1` (under the
memory cap above):

```sh
SOCIAL_BROWSER_TEST=1 node --test tests/social.test.js
```

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

**Social posts** (Mark, 2 Dec 2026): after each promote with changes parents can see, `npm run social`
(`tools/social/`) shoots the named games on the acceptance site and makes the Instagram post in the
kit's style (one image or a carousel of 2-3, 1080x1350) with a draft `caption.md`, into the
gitignored `tools/social/out/`. Mark posts it by hand; talk to parents, no hype, no pressure to buy,
only our own art and screenshots, never real children ([social post](social-post.md)).
