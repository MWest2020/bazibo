# Kleurvanger (Colour Catcher)

An outdoor game for ages 3-5 in Bazibo's **Buitenspelen** section (`web/games/kleurvanger/`, id `kleurvanger`, release flag `kleurvanger: 'test'`, section flag `'sectie-buitenspelen': 'test'`).

- **How it works:** One phone or tablet rests on a bench or stays in a parent's hand as referee, timer and acoustic sound maker while children run outside. The screen fills with a sunlit high-contrast colour (>= 7.4:1 AAA) and a large colourblind-friendly icon (leaf, sun, wave, berry, flower, acorn), accompanied by a distinct marimba chord per colour. Kids run within the agreed safe area to touch something of that colour and hurry back to the bench while a steady wooden block ticks calmly. A warm gathering bell calls everyone back for a brief breather before the next colour.
- **Zero sensors, zero tracking:** No microphone, no camera, no GPS, no accelerometer, no network requests. Screen Wake Lock is requested best-effort only while playing and released on pause, leaving, or going to the background.
- **Rounds:** Short (5 colours, ~1.5 min), Standard (8 colours, ~2.5 min) and Long (12 colours, ~4.5 min), each with Calm (15 s find / 4 s breather, great for age 3) or Lively (11 s find / 3 s breather, ages 4-5) pace. A balanced shuffle bag in `plan.js` ensures every chosen colour appears fairly and never repeats twice in a row. A giant bottom button ("Iedereen terug!" / "Volgende kleur") lets a parent or returning child advance calmly if everyone is already back.
- **Acoustic cues (`sound.js`):** Pure Web Audio synthesised marimba chords, steady mid-range woodblock pulses (never speeding up), a warm gathering bell and a cheerful end fanfare. Follows the app's mute setting and sleeps in the background. A pre-round **Geluid testen** button on the menu lets parents check outdoor volume before starting.
- **Voorlezen:** The how-to card carries the speaker button (`speak: true`), and `#klv-prompt` is registered in `PLAY_LINES` (`web/js/voorlezen.js`) for the header speaker when Voorlezen is enabled.
- **Free part:** Short and Standard rounds with the four main outdoor colours (green, yellow, blue, red) at either pace (`meta.freeLengths`, `meta.freeColours`). The full version adds the Long round (12 colours) and two extra nature colours (orange, brown).
- **Saved (`games.kleurvanger`):** `lastLength`, `lastPace`, `lastColours`, and `howSeen`. No scores, no stars, no winners or losers.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks.

- **Primary:** Gross motor skills: running, stopping and moving safely across a garden, lawn or park.
- **Secondary:** Colour recognition: matching a called colour and symbol to real objects outdoors.
- **EF:** not trained (motor): active outdoor movement and colour spotting for ages 3-5 without cognitive rules or puzzles.

## For parents

Before starting, agree together on clear physical boundaries (for example, between the bench and the big tree) and remind children not to pull on thorny bushes, climb fences or cross roads. Place the device flat on a sturdy bench or keep it in your hand, and turn screen brightness up in bright sunlight. For 3-year-olds, lay four coloured cloths or buckets nearby so everyone succeeds right away.
