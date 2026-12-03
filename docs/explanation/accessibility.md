# Accessibility

Bazibo works with a screen reader on the website and in the apps (TalkBack, VoiceOver). This is on
purpose, and Mark wants to keep it (3 Dec 2026: "ik hoorde ook dat schermlezers goed werken op de
browser app. dit is uniek dit moeten we ook houden"). Most children's game apps draw everything on
one canvas, so a screen reader finds nothing there. Bazibo builds its menus, cards and most boards
from real buttons with names.

## What we do

- **Names on everything you can tap.** Buttons are real `<button>` elements with words. A picture
  inside a button is `aria-hidden="true"`, so the button's name is its words only (AGENTS.md, the
  menu components in `web/js/menu.js`). Where a button shows only a picture or a number, it gets an
  `aria-label` that says what it does ("9 stukjes, vanaf 3 jaar"). The selected option, segment and
  player say so with `aria-pressed`. On 3 Dec 2026 the shell and the games had about 1,100
  `aria-*` attributes.
- **Canvas games are not left empty.** Where a game draws its board on a canvas, it puts real
  buttons over what can be tapped, for the keyboard and screen readers. Ludo and Pachisi, for
  example, put invisible buttons of `MIN_HIT` (44 px) or more where each pawn is drawn
  (`buildHits`/`pickHit`).
- **Live regions.** What changes during play is said aloud through `aria-live="polite"`: whose turn
  it is, a found pair, a finished puzzle, the transfer screen's progress (about 40 of them, for
  example `#vier-status`, `#memory-status`, `#dogu-status`, `#transfer-status`).
- **Focus.** Every card puts the focus on its first field or button (`showOverlay` in `main.js`),
  and Enter in a field never also presses the next card's button. Every control has a visible focus
  ring (`:focus-visible`, `--bz-focus`: ink with a gap). Touch targets are 48 px or more in menus.
- **Reduced motion.** With `prefers-reduced-motion: reduce`, the bouncing, wiggling and flying
  animations stop (about 35 style sheets have a block for it, and the JS animations ask `matchMedia`); the game still works the same.
- **Contrast.** The colour tokens are checked: text 4.5:1 or more, accents 3:1 or more, never white
  on the warm accent (`tests/brand.test.js`, `tools/design_audit.py`). Inactive text uses
  `--bz-ink-quiet`, never a faded `opacity` on the words.
- **Language.** `<html lang>` follows the chosen language, so a screen reader reads Dutch as Dutch
  and English as English. The brand's drawn wordmark is `aria-hidden` and the name sits beside it as
  visually hidden words (`#brand-text`).
- **Calm.** No timers, nothing harder by speed (AGENTS.md hard rules). This helps every child who
  needs more time, including one who listens to the screen.

## The check

`tests/smoke.py a11y` runs [axe-core](https://github.com/dequelabs/axe-core) (WCAG 2.0, 2.1 and 2.2,
levels A and AA) in headless Chromium, as part of the smoke test in CI. It checks these screens:

- the home screen in Dutch and English, Settings, Over Bazibo, the parental gate, the offer card and
  the transfer screen;
- the parents' pages: privacy, terms and plans, in Dutch and English;
- five representative games (Bubbels, Paartjes, Vier op een rij, Klok kijken, Kleurplaten), each
  with its menu, and four of them in play;
- the first screen of **every other game tile** on the home screen.

A violation of impact *serious* or *critical* fails the run, unless it is listed in
`tests/a11y-baseline.json` for that screen, with the number of elements and a reason. More elements
than that number fail too, and a baseline screen that was not checked fails. Moderate and minor ones are printed as
notes. A baseline entry that is no longer found is printed too, so it can be taken out: the baseline
only shrinks.

axe-core is a test tool. Its licence is MPL-2.0, which the app's rule for shipped code does not
allow, so it is never vendored, served or bundled. `smoke.py` downloads the pinned version from the
npm registry and checks its sha512 (`AXE_VERSION`, `AXE_SHA512`). It is cached in
`~/.cache/bazibo-axe/`, like Playwright's own browser.

Run it alone with `uv run --with playwright python tests/smoke.py a11y` (about 1.5 minutes).

## The rule for new games and screens

**A new game or screen passes the check without a baseline entry.** It is checked from its first PR,
because every game's first screen is in the run. In practice:

- use the shell's menu components and keep pictures `aria-hidden`;
- give a button with only a picture or a number an `aria-label`, and start that label with the
  words that are visible on it (WCAG 2.5.3, so voice control works too);
- say what changes in play in an `aria-live="polite"` element;
- put invisible buttons over what can be tapped on a canvas;
- add a `prefers-reduced-motion` block for every animation;
- show inactive things with `--bz-ink-quiet` or by fading the picture, never by fading the text.

## Known issues

On 3 Dec 2026, axe-core 4.14.1 found these. The ones marked fixed were fixed in the same PR:

- **Fixed: Vier op een rij in play.** The name of the player whose turn it is not was faded with
  `opacity: 0.6`, which fell under 4.5:1. Now the token fades and the name stays in `--bz-ink-quiet`.
- **Fixed: Papegaai.** The names of the voices before a recording existed were faded the same way.
  Same fix.
- **Open: label in name (WCAG 2.5.3, `label-content-name-mismatch`, serious), 8 screens.** Some
  buttons have an `aria-label` that does not contain their visible text as one unbroken part. A
  screen reader reads them well (the label says more than the screen). But someone who controls
  the phone by voice and says the visible words may not reach the button. These are in the baseline,
  each with its fix:
  - the age or opponent cards with the `lead` form: Treintje, Mollentuin, Blokkenregen, Steen papier
    schaar (the label joins the lines with ":" and adds a count; Treintje also has drawn digits that
    need `aria-hidden`);
  - the player slots: Ganzenbord, Ludo, Kwartet (the label starts with "Speler 2" or the goose's
    name, not the visible name);
  - Legpuzzel's size cells (the label says "stukjes", which the cell does not show).
- **Open: the zoom lock (`meta-viewport`, moderate).** `web/index.html` has `user-scalable=no`, so
  a parent cannot pinch to zoom the page (WCAG 1.4.4). It is there so that a child's pinch or
  double tap in a game does not zoom the board. Removing it needs `touch-action` on every game
  surface and a check on real phones, so it is not a trivial fix. The parents' pages do not have it.
