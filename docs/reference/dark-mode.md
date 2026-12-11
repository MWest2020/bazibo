# Licht of donker (dark mode)

Behind the release flag `'donker-instelling'`: `true` since Mark's "Rest mag vannacht live" (mail of 11 Dec 2026,
13:07), on bazibo.nl with the promote after that merge; `'test'` before (the acceptance site and PR previews
only). The kill switch (promote `kill=donker-instelling`) brings back the light page exactly as before. A parent
wrote to hallo@bazibo.nl on 11 Dec 2026 and Mark forwarded it with "Deze inbouwen aub": "Zou je voor de
android app een optie kunnen maken om donkere modus in te stellen? In de browser gaat dit automatisch met
de instellingen van de telefoon maar de app niet."

## Why the app stayed light

Before this change Bazibo had no dark look of its own: `index.html` and both stylesheets declared
`color-scheme: light`, and no stylesheet had a `prefers-color-scheme` rule. What the parent saw in the
browser was the browser darkening the page by itself (Chrome's "dark theme for sites" and Samsung
Internet's dark mode invert a light page on their own).

The Android app's WebView never does that. Its activity theme (`AppTheme.NoActionBar`, Capacitor's
template) was already `Theme.AppCompat.DayNight.NoActionBar`, and for an app that targets API 33 or later
(we target 36) the WebView reports `prefers-color-scheme` from that theme's `isLightTheme`; but
algorithmic darkening (the WebView's version of the browser's trick) is off by default from API 33, so
the light page stayed light. The application theme (`AppTheme`) was still `Light`.

The iOS app follows the system appearance: `Info.plist` has no `UIUserInterfaceStyle`, so WKWebView
reports the system's `prefers-color-scheme` as it is.

## What was built

- **The page's own dark colours.** `web/css/style.css` has the dark values of the `--bz-*` tokens under
  `:root[data-theme="dark"]` (deep indigo page and cards, light text, the brand a soft lavender with dark
  text on it), never under a media query: with the flag off nothing applies, and the page is exactly as
  before. Two tokens were added for roles the light look shared with others, both equal to what was
  there before in the light look: `--bz-on-brand` (text on a brand fill, `#fff`) and `--bz-brand-press`
  (the pressed edge under a brand fill, `--bz-brand-dark`). White backgrounds of shell and game controls
  that carry token text became `var(--bz-surface)` (white in the light look). Translucent white veils
  (`.setting`, locked cells, the tagline) get a night veil in the dark block. `tests/theme.test.js` checks
  the dark tokens against the same contrast rules as `tests/brand.test.js`.
- **The games' art keeps its colours**: boards, cards, the piano, the drum kit, pictures, canvases. A game
  element with a light background of its own (a speech bubble, an answer card, a letter tile, a chip with
  a player's name, a board) is in the "light paper" list in style.css: inside it the light look's text
  tokens come back, so its words stay dark on light exactly as before (before that list, those words
  turned light on white). Papegaai's bubble and voice buttons became cards of the dark look instead
  (a dark-only block at the end of its stylesheet). A new game element with a light background of its
  own goes in that list.
- **The choice.** Settings › Licht of donker: Automatisch (the device), Licht, Donker. Kept in the save as
  `settings.theme` (`storage.js` `loadTheme`/`saveTheme`; [save data](save-data.md)), on this device only:
  it does not travel in Voortgang overzetten. With Settings as tiles (`'instellingen-tegels'`) the block
  stands with Taal and Geluid on top (a child's one-tap setting), across the row on a wide screen.
- **How it reaches the page** (`web/js/theme.js`): `data-theme="light|dark"` on `<html>`, set by main.js
  as it starts (while the splash still shows; `splash.css` has the dark splash) and again once the save
  has loaded. Automatisch follows the device while the page is open (a `matchMedia` listener). The
  `color-scheme` meta and the root's own `color-scheme` say `dark` for the dark look and `only light` when
  Licht is chosen, so a browser never darkens the page on top of its own colours. `theme-color` follows.
- **Android, native** (reaches users only with the next Play version, on Mark's word):
  `styles.xml` `AppTheme` is DayNight too; `MainActivity` turns WebView algorithmic darkening off
  explicitly (`WebSettingsCompat.setAlgorithmicDarkeningAllowed(false)`, androidx.webkit, already in the
  app through Capacitor). Neither changes what a player sees while the flag is off. The system bars stay
  Capacitor's own (SystemBars `DEFAULT`: they follow the phone's dark mode, as Automatisch does). Forcing
  a style was tried and dropped in review: on Android 7-14 the app is not edge to edge, the bars keep the
  theme's own colour (black in night mode), and forced dark icons vanished there. Known limit: on Android
  15+ (edge to edge, the page under the bars) with Licht or Donker chosen against the phone, the icons
  follow the phone, not the page (with the flag live the page follows the phone by default, so only that
  choice against the phone remains; after a kill a dark phone shows light icons over the light page there, as
  before this change); a per-API style is a possible follow-up. The night splash shows from Android 10 (7-9
  have no system dark mode) and, like the light one, cannot follow an in-app Licht or Donker. The system splash of
  Android 12+ (`Theme.SplashScreen`, DayNight) was already dark on a dark phone. The old splash image of
  Android 7-11 (`drawable*/splash.png`, paper) has a night twin since the flag went live:
  `drawable-night/` and `drawable-{land,port}-night-*/splash.png`, the mark on the dark look's base `#16142b`
  (`tools/icons.html` `splash(w, h, NIGHT)`, `tools/make_icons.py --native`), so a dark phone fades from a dark
  splash into the dark page. Like the rest of the native side it reaches players only with the next Play
  version; after a kill of the flag a dark phone on Android 7-11 shows the dark splash before the light page,
  as Android 12+ already does.
- **iOS**: nothing native to change.

## Light is unchanged

With the flag off there is no `data-theme`, no new rule applies, and every edit to an existing rule
replaced a colour by a token with the same value in the light look. The light look was compared pixel for
pixel with `main` before the merge (the home screen, Settings, the gate and every game's first screen).

## Tests

- `tests/theme.test.js`: the choice, Automatisch following the device, the flag off leaving the page
  alone, the metas, the save (kept, unknown values read as Automatisch and kept, merged
  after a failed read, never transferred), the shipped block, no `prefers-color-scheme` in any sheet, and
  the dark tokens' contrast.
- Smoke parts `donker_setting` and `donker_a11y` (`tests/smoke.py donker`): the setting by real taps under
  the real CSP; axe on both looks at 360x640 and 1920x1080 for the home screen, Settings, the parental gate
  and a sample of games, each menu and one screen in play; any colour-contrast finding fails.
  Screenshots `shots/donker-*`.
- The partner emulator check (`tools/partner-emulator.mjs --night`, CI `partner-apk.yml` on a PR) starts
  the debuggable twin with the emulator in night mode and reads the page's own console line
  (`bazibo theme: system dark, ...`): the native DayNight theme reaches the page.

## Live

`'donker-instelling': true` in `web/js/release.js` (one line) on Mark's "Rest mag vannacht live" (reply of
11 Dec 2026, 13:07, to the Verhalen research mail), after he had seen it on acceptance. The web changes with
the next promote; the native parts (DayNight application theme, darkening off, the dark Android 7-11 splash)
need a new Play version (ask Mark first). Smoke parts that check the old light-only page force the flag off
(`DONKER_OFF` in `tests/smoke.py`), as a kill would; `donker_setting` also checks the page as shipped (no
`?test`, a dark device: dark while the flag is true, paper after a kill).

Known gap: on Android 15+ with Licht or Donker chosen against the phone the system-bar icons follow the
phone (above). Rollback: promote `kill=donker-instelling` (minutes, no smoke run), then land the `false` on
`main`.
