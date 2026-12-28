# Drumstel (Drums)

A colourful drum kit, in `web/games/drums/` (id `drums`; the kit, the rhythms and playing along in
`kit.js`, pure and tested; the pads and stands in `art.js`; the sound in `sound.js`; the screen in
`drums.js`). The sound is synthesised on the device and follows the app's sound setting. No voice,
no recordings.

- 8 pads (kick, snare, hi-hat, three toms, crash and ride), standing like a real kit, laid out for
  a sideways or an upright screen (`kitLayout`), every pad 80 px or more at every tested screen size (`MIN_PAD`).
- **Vrij spelen / Free play:** every pad sounds; two fingers hit two pads at once. The tile opens
  free play straight away.
- **Ritmes / Rhythms:** play along: after a count-in ("1 2 3 4") the next pad glows on its beat. For
  4-6 the rhythm waits for the child (only the order counts); for 7-10 it runs on and a step counts
  when it is hit on the beat (a ring closes in on the pad). "Luister" / "Listen" plays the rhythm
  with the pads lighting up.
- **Na-doen / Copy me** (flag `drums-nadoen`, `'test'` since 28 Dec 2026; the [executive function
  guideline](../reference/executive-function.md#pattern-repeat), proposal 3, issue #630): two cards under the rhythms,
  4-6 (rows of 2 to 4 pads, starting at 2, from five pads that look and sound far apart: crash, high tom, snare, floor
  tom, kick) and 7-10 (3 to 6, starting at 3, from all eight). A how-to card (read by Voorlezen) opens the first round
  of each level per visit (memory only). "Luister" plays a row of pads one by one at
  one calm pace (800 ms apart for 4-6, 650 ms for 7-10), each lighting up and named in a hidden live region for screen
  readers; then the child plays it back from memory with no glow. The row counts as heard only once its last pad has
  sounded (a Luister cut short leaves nothing to play back), and from that moment a tap is the child's first, even
  while the last light still fades, so a quick child never loses a tap. Only the order counts, never the timing: the rules
  (`createCopy` in `kit.js`) take no clock at all (tested). The right pad bounces and fills a place in the strip (the
  strip shows only how many pads, never which); another pad is a miss and the try starts again from the first pad, the
  row the same, with "Bijna! Begin opnieuw, of luister nog eens" (never "wrong", no sound but the drum's own). "Luister"
  can be pressed again at any moment and never counts. After two misses on a row the glow shows the way (the glowing
  drum is named in the hidden live line too). A row played
  back without a miss makes the next one a pad longer, two misses one shorter, always within the level's range; the
  length lives only in that round's memory and is never saved (a new round starts at the start length). Six rows a
  round; stars by misses only (`nadoenStars`: 0-1 three, 2-4 two, more one), saved under `nadoen1` / `nadoen2` like a
  rhythm's. A row never has the same pad twice in a row; a second tap on the pad just played, or just missed, counts
  nothing. Luister after the last row never cancels the end card. Full version. Off: no such cards.
- Free: free play and the first rhythm of each level (the rock beat for 4-6 and for 7-10). The full
  version adds the other rhythms.
- Saved under `games.drums`: stars per rhythm played to the end (only ever raised), and per Na-doen card.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Rhythm and beat: free play on a real-looking kit, then play along with rhythms.
- **Secondary:** Working memory (EF): in Na-doen (flag `drums-nadoen`, 'test') "Luister" plays a row of 2 to 4 pads (3 to 6 for 7-10) and the child plays it back from memory without the glow, in order only, the row one longer after a right one and one shorter after two misses. The rhythms themselves follow the glowing pad and hold nothing in mind.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Drumstel (Drums, id `drums`): the kit, the rhythms and playing along are pure in `web/games/drums/kit.js`
(tested: 8 pads standing like a real drum kit (Mark, 19 Nov 2026): `KITS` gives every pad's touch
area in the kit's own units, `wide` for sideways phones and desktop (the kick big and low in the
middle with the two toms on it, the snare left of it, the hi-hat on its stand far left, the floor
tom right, crash and ride above) and `tall` for upright phones (cymbals, toms, hi-hat / snare /
floor tom, kick at the bottom); `kitLayout` scales it to the box (x and y at most `STRETCH` apart), centred across and standing
on the bottom of the box (close to the thumbs), and falls back to the plain grid (`GRIDS`) only when a pad would drop under `MIN_PAD` (80 px) and
the grid does better; tested at every smoke-test size: the kit shape, 80 px or more, on screen,
no two touch areas overlapping. The stands and the rug are drawn behind the pads by `standsSvg`
in `art.js` and are never hit. A pad's button is square (a rounded button drops taps in its
corners); only the glow and lit light behind it (`::before`) is rounded; a rhythm is a string of steps
like `K+H S:.5 .` in whole 4/4 bars; two levels by age: `small` (4-6) one pad at a time, slower,
in your own pace (the next pad glows on the beat after the count-in but the rhythm waits; only
the order counts, `starsFor` counts wrong pads only), `big` (7-10) two pads at once too, faster,
on the beat (a step counts within `WINDOW_MS` of its beat, never past the middle to the next;
a missed step passes; `timedStars` by the share in time, 0 means "try again" and saves nothing).
Time is passed in, so the tests play every rhythm without waiting. The sound is synthesised in
the game's own `sound.js` (its own audio context; no files, no samples), which follows the app's
sound setting through `audio.js` (`unlock`, `isMuted`, `softClipCurve`); no voice. One voice per
pad: a new hit chokes the pad's last one in about 10 ms, so a mash never stacks tails (at most
`MAX_VOICES` ring; tested with a fake AudioContext), and a limiter (`LIMIT`) keeps headroom before
the clipper. `sound.unlock()` runs inside the tile and card clicks and on every pointerup (WebKit
does not count a pointerdown as a gesture); the context is suspended in the background. Hits are
judged by the event's `timeStamp`; the cue is the ring on screen, so audio output latency does not
shift the windows. Pointers are handled on the whole kit with pointer capture; keep
`touch-action: none` there. New rhythms go at
the end of their level, public domain only, with a name `drums.rhythm.<id>` in both languages.
Free: free play and the first rhythm of each level (`meta.freeRhythms`: both rock beats); the full
version adds the others. Saved: stars per rhythm only.

## Completability

`tests/drums.solvable.test.js` (28 Dec 2026, which took Drumstel off the `pending` list of `tests/completability.json`):
every rhythm played to the end with three stars, in your own pace by its pads in order and on the beat by its pads on
their beats; and 300 Na-doen rounds per level that end, right away or with two misses on every row (the glow then
shows each pad).

## Smoke parts

`drums` (`tests/smoke.py drums`, see [smoke coverage](../reference/smoke-coverage.md)), and `drums_nadoen` (flag forced
on and off): off no Na-doen cards; on the two cards after the rhythms, the 4-6 round by real taps: a tap before
Luister counts nothing, Luister lights the row's pads in order with no glow after, one wrong pad (a miss, the try from
the start, the line), the row played back, then every row to the end card (stars saved); 7-10 starts at 3 pads and
grows after a right row; two misses make the glow show the way and the next row shorter; the background stops the
listening; axe on the card and the kit; 390x844 and 320x568 with the bar 100 px or less.
