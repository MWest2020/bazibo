# Xylofoon (Xylophone)

A toy xylophone, in `web/games/xylofoon/` (id `xylofoon`; the bars, their layout and Echo in `bars.js`, pure and tested;
the sound in `sound.js`; the pictures in `art.js`; the screens in `xylofoon.js`). Mark's mail of 30 Dec 2026: "een
xylofoon in bazibo is ook een goede". Live for players since 30 Dec 2026 (release flag `xylofoon` `true`; Mark's mail of
30 Dec 2026, 15:23 UTC: "Xylofoon live"; `'test'` from 30 Dec 2026). In the Android and iOS apps with the next store
version after 1.23.0. In Muziek right after Piano; ages 3-10.

- **Eight coloured bars on a frame**, each its own note of one pentatonic scale (C D E G A, then C D E an octave up; no F
  or B), so any bars in any order, together or one after another, sound good: nothing can go wrong. The longest bar is
  the lowest, as on a real xylophone. A rainbow from red (low) to purple (high); the bars differ by length and colour.
- **Laid out for small fingers** (`barLayout`): on a wide box the bars stand side by side (low on the left), on an
  upright phone they lie one above the other (low at the bottom, so higher is higher). Every bar's button is its whole
  lane across the frame, so a short high bar is as easy to hit as a long low one: 48 px or more across at every tested
  size (61 px at 320x568, 96 px at 390x844), at most 120 px on a big tablet (times `uiScale()` on a classroom display).
  Only when the lanes would be narrower (a 320 px phone upright in Echo, more so with the sound-off line) the screen gets
  tight (`xy-tight`: a 48 px header without its second line, the sound-off words for screen readers only, less padding)
  and a lane may then be 44 px (`MIN_LANE_TIGHT`, as AGENTS allows where the game's page says so). The stage is laid out
  again whenever its size changes (a `ResizeObserver`); Echo's line always takes two lines, so the bars never jump
  while a tune plays. On a phone of 360 px or less Luister shows only its play sign (its name stays for screen
  readers).
- **Vrij spelen / Free play:** every bar sounds; every finger plays its own bar (multi-touch, pointer events with
  capture on the whole frame, `elementFromPoint`); a finger sliding across the bars plays each bar it passes (a
  glissando), a little softer than a tap. The tile opens free play straight away, so a toddler is one tap from the bars.
- **Echo** (Naspelen; EN Echo, DE Echo, FR Écho, ES Eco, CS Ozvěna, SV Eko, TR Yankı): the xylophone plays a short tune,
  the bars lighting up one by one at one calm pace (`TUNE_GAP`, 700 ms), each named in a hidden live region for screen
  readers; then the child plays it back. Only the order counts, never the timing (`createEcho` takes no clock). Gentle
  by design, unlike Drumstel's Na-doen: **another bar is never a mistake**, it only sounds, the tune does not start
  again and simply waits for the right bar; after two other bars at one place (`HELP_AFTER`) the right bar glows (a
  dark-orange ring) and the line says "Kijk: dit staafje komt nu". No fail sound, no stars, no score. Only a finger
  that goes down on a bar counts (a slide only sounds), so a glissando never plays a tune by itself. "Luister" plays
  the tune again at any moment (the try starts at its first note). A tune played back without the glow makes the next
  one a bar longer, one that needed it a bar shorter, from 2 to 6 bars (`MIN_LEN`, `MAX_LEN`); a tune steps one or two
  bars at a time and never repeats a bar right away. Five tunes a round (`ROUND_TUNES`), then a calm end card ("Mooi
  gespeeld!", Nog een keer / Vrij spelen). A how-to card (read by Voorlezen) opens the first round of each visit.
  Nothing of a round is saved.
- **Two instruments**, picked in the menu (the note button top right in free play): the wooden xylophone (C4 to E5,
  warm, about half a second to a second of ring) and the metal Klokkenspel (C5 to E6, bright, a longer ring, a shiny
  stripe on each bar and a purple frame). Both use the same pentatonic bars.
- Free: the wooden xylophone, in free play and in Echo. The full version adds the Klokkenspel (in both). A locked card
  sits in the menu's Volledige versie fold and offers the full version (only OK on the web).
- Saved under `games.xylofoon`: only the instrument picked (`instrument`, `'hout'` or `'metaal'`); an unknown value, or
  the Klokkenspel without the full version (a refund), reads as the wooden one.

## Sound

Synthesised in `sound.js` with the Web Audio API: no files, no samples, so no credits and nothing fetched. The wooden
bar: a sine at the note with the third partial a xylophone bar is tuned to, a short knock an octave up and the
mallet's soft click; the metal bar: a sine with a free bar's inharmonic partials (2.76 and 5.4 times the note), which
die fast, under a long soft ring. Like Drumstel the game keeps its own audio context and follows the app's sound
setting through `audio.js` (`unlock`, `isMuted`, `softClipCurve`); the context sleeps in the background.

Volume, for little ears: a low master volume (`VOLUME` 0.55), then a limiter (`LIMIT`: from -16 dB, ratio 12, 2 ms
attack) and the shell's soft clipper; one voice per bar (`MAX_VOICES` 8): striking a bar again damps its last voice in
a few ms, so drumming one bar or sliding back and forth never stacks tails; a slide's notes are softer (`SLIDE_VOL`);
no strike rings longer than `LONGEST` (3 s). Tested with a fake AudioContext (`tests/xylofoon.test.js`). Music and sound
stop on leaving and in the background (the tune's timers are cleared, no bar stays down; leaving the game fades a
ringing bar out and lets the context sleep, `hush`). Back from the background after the last tune, the end card comes.

## Accessibility

Every bar is a real button named by its note ("C", "hoge C"; Do, Ré … in French, Spanish and Turkish), in a group
"De staafjes"; Enter or Space strikes it; a computer keyboard plays 1 to 8 or A S D F G H J K. Echo's line is
`aria-live`, and the bar the tune plays (or the glow shows) is named in a hidden live region. Reduced motion: the bars
do not give, wobble or pulse; the light, the gold ring of a lit bar and the orange ring of the glow stay. Echo's bar and
the sound-off line are light paper in the dark look.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks.

- **Primary:** Music: free play on an instrument where every combination of bars sounds good, with every finger and in glissandos.
- **Secondary:** Working memory (EF): in Echo the xylophone plays a tune of 2 to 6 bars and the child plays it back from memory, the tune a bar longer after one played back alone; after two other bars the glow shows the way, so it is never a test.

## Completability

`tests/xylofoon.solvable.test.js`: 500 Echo rounds per kind of child end with the end card: one that plays every tune
right away, one that plays one or two other bars before each right one (the glow then shows each bar), and one that
taps at random (the glow still leads it to the end); every tune within 2 to 6 bars and every bar on the frame.
Free play has no levels.

## Smoke parts

`xylofoon_hidden` (the flag off: no tile, Muziek as before, no way in), `xylofoon_flow` (390x844, real touch: the tile in
Muziek right after Piano opens free play; a tap sounds; three fingers hold three bars; a slide plays all eight; the
menu with the locked Klokkenspel in the fold offering only OK on the web; an Echo round by real taps: the how-to card,
the tune lighting the bars, a tap while it plays counts nothing, two other bars bring the glow, every tune played back
to the end card; axe on the bars, the menu and Echo; the sound setting; the background; the Android back button) and
`xylofoon_layouts` (every bar 48 px or more across and on screen at 320x568, 390x844, 568x320, 844x390, 1024x768 and
1280x800, side by side when wide and one above the other when upright, no sideways scroll; English and the Klokkenspel
with the full version; dark).
