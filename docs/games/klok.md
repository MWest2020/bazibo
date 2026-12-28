# Klok kijken

Learn to tell the time, in `web/games/klok/` (the time logic in `time.js`, pure and tested; the
clock and pictures in `art.js`; the screens in `klok.js`). A friendly alarm clock drawn in code: a
purple rim with two gold bells, numbers 1-12, minute marks, a short orange hour hand and a long
blue minute hand that are easy to tell apart.

- The menu first shows the five kinds of round (the daily rhythm first, for the youngest, then
  setting and reading the clock, the alarm clock, and the digital clock last), then the rounds of one kind by age, with one "Random" card per kind (at the
  tier last played).
- Five kinds of round:
  - **Zet de klok / Set the clock:** turn the hands to a time shown in words and digits ("half
    drie", 2:30). Drag a hand (beyond the short hand's reach a finger always takes the long
    hand; near the centre the short hand wins when it is within 20 degrees, as at 12:00; the long
    hand follows the finger the shortest way round, so passing 12 moves the hour on, also with
    big steps or a fast flick) or tap + and - per hand, then Klaar / Done.
  - **Hoe laat is het? / What time is it?:** pick the time the clock shows from 3 or 4 answers.
    The wrong answers are the mistakes children really make: an hour off ("half drie" is 2:30, not
    3:30), the hands swapped, a step off, and for the oldest the twelve-hour flip (3:47 vs 15:47).
    Each comes from a different kind, never an hour too early and too late together, and the right
    answer is as often the earliest as a middle or the latest time (`npm test` checks no simple rule
    wins more than about 40%).
  - **Dagritme / Daily rhythm** (youngest, whole hours): a picture (breakfast, school, lunch,
    playing outside, dinner, bath, bed) and three clocks with a sun (day) or a moon (evening). With `'klok-kunst'`:
    fifteen pictures, a round per part of the day ([below](#pictures-klok-kunst)).
  - **Digitaal / Digital** (ages 7-10; SLO's tussendoelen place the digital clock in groep 3-5: whole hours by the end of groep 3, quarters by the end of groep 4, every time by the end of groep 5; Ouders van Nu says most schools bring it in groep 5, sometimes at the end of groep 4; sources in `tools/site/learn.mjs`), three tiers of
    10 mixed questions: (1) a digital time such as 03:30 to its analogue clock and back, whole
    hours then half hours, 12-hour; (2) quarters then five minutes: set a digital clock with big
    + and − buttons for the hour and the minutes to an analogue clock or to words ("kwart over
    vier"; the clock follows along), and say a digital time in words ("04:25" is "vijf voor half
    vijf"); (3) the 24-hour clock: "14:25" to and from "vijf voor half drie ’s middags" / "twenty-five
    past two in the afternoon", an analogue clock with its part of the day to the 24-hour time, and
    which is later (09:40 or 21:15), with a strip of the day. Parts of the day: 0-6 night, 6-12
    morning, 12-18 afternoon, 18-24 evening. The digital clock is drawn in seven segments (no
    fonts), the hour orange like the short hand and the minutes blue like the long hand; its colon
    blinks calmly. A mistake shows the clock and the digital clock side by side and explains it.
  - **Wekker zetten / Set the alarm** (mode `alarm`, ages 6-10, Mark, 3 Dec 2026: "alarm zetten
    of zo"): someone wants to wake up at a time given in words ("Bloempje wil wakker worden om
    kwart over zeven" / "Blossom wants to wake up at quarter past seven"); the child sets an alarm
    clock (a yellow clock with two bells and a seven-segment screen, hours orange, minutes blue)
    with big up and down arrows for the hour and the minutes (the hour goes round on its own, the
    minutes round 00-55 without carrying, as on a real alarm clock; the arrow keys work too), then
    taps Klaar / Done, and the alarm rings: a soft synthesised "tring tring" (`alarmBell` in
    `web/js/audio.js`, no sound file) and the bells wiggle (not with reduced motion), "Tring tring!
    Bloempje is wakker." in the status line, which screen readers hear (`aria-live`). Three tiers of
    10 questions (`ALARM_TIERS` in `time.js`): (1) ages 6-7, whole hours (round 1) then half hours,
    12-hour, the time in words and on the analogue clock; only the hour arrows for whole hours;
    (2) ages 7-9, quarters (round 1) then five minutes, 12-hour, the words only ("vijf voor half
    acht"), with a bed as the picture; (3) ages 8-10 (9-10 until 12 Dec 2026), the 24-hour alarm clock (hours 00-23),
    quarters then five minutes, the words with the part of the day ("kwart over drie ’s middags"
    is 15:15) and the strip of the day with that part lit. The sleepers are Bloempje, Beer,
    Konijn, Poes, Muis and Opa (Blossom, Bear, Bunny, Kitty, Mouse, Grandpa); on the 24-hour
    clock an evening or night time is always Uil or Egel (Owl, Hedgehog), who sleep by day. The
    start is never right and needs both arrows (where there are minutes). A Klaar too early shows
    the clock and the alarm clock side by side and explains it, like Digitaal.
- Five tiers: whole hours (5-6), half hours (6-7), quarters (7-8), five minutes (8-9), single minutes
  and the 24-hour clock with a sun or moon on the face (8-10; 9-10 until 12 Dec 2026, when the labels
  followed SLO's tussendoelen: every time to the minute, analogue and digital, by the end of groep 5,
  age 8-9; the 24-hour notation is used from groep 3-4. Only the label changed, not the questions).
- Dutch phrasing follows the half hour: "vijf voor half drie" (2:25), "tien over half drie"
  (2:40), "kwart voor drie" (2:45); single minutes "acht minuten voor half vier" (3:22). English
  counts past and to the hour. `npm test` checks every 5-minute step of every hour in both
  languages, and that all 720 positions read differently.
- A round is 10 questions (Dagritme with `'klok-kunst'`: 5, a random one 7); stars by mistakes (none 3, one or two 2, more 1). A mistake shows the
  right time on the clock and explains it ("De grote wijzer staat op de 6 en de kleine wijzer
  staat tussen de 2 en de 3"). The hint lights up the hand to look at.
- Free: every round of whole and half hours (on the clock, on the digital clock and on the alarm
  clock), and the daily rhythm. Quarters, minutes and the 24-hour clock, and random practice per tier, are in the full
  version (`meta.js`).
- Every question of every round can be finished: `tests/klok.solvable.test.js` plays every fixed
  round of every kind in both languages and 200 random seeds per kind and tier with `time.js`'s
  own rules (one right option that is the asked time, or the target reachable from the start with
  only the buttons on the screen).
- Saved under `games.klok`: stars per round (`dig-t1-1` and `alarm-t1-1` and so on for the digital
  and alarm rounds), random
  rounds done per mode and tier, the last tier per kind and which how-to cards were seen. A round in progress is kept while the app stays open ("keep playing").
- **Groeiend plantje of diertje** (flag `'ouders-groeien'`, a parent's choice in Settings › Voor ouders; [shell UI](../reference/shell-ui.md#groeiend-plantje-of-diertje)): every finished round grows a plant (or hatches an egg) one step, shown big above the stars on the end card; grown after 5 rounds in this game. Nothing shows while the child plays; mistakes do not matter, a round left halfway does not count.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Telling time: analogue, digital and the 24-hour clock.
- **Secondary:** Daily rhythm: the parts of the day in order.
- **EF:** not trained (knowledge): reading and setting a clock is knowledge; the question stays on screen.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Klok kijken: the time logic in `web/games/klok/time.js` (pure). Dutch phrasing works around the
half hour ("vijf voor half drie" = 2:25); every 5-minute step of every hour is tested in both
languages, so a change to `phrase()` must keep those tests green. Answer options stay on the
tier's grid and never show the same clock twice. Stars through `recordStars`, random rounds
through `recordRandomSolved`. Digitaal (mode `dig`, three tiers in `DIG_TIERS`, as groep 3-5 learns
it): t1 a 12-hour digital time ("03:30", always two digits) to its analogue clock and back, whole
then half hours; t2 quarters then five minutes: set a digital clock with hour and minute steppers
(`stepDigit`: the hour goes round 1-12, the minutes round on their own) to a clock or to words,
and say a digital time in words ("04:25" is "vijf voor half vijf"); t3 the 24-hour clock with
`phrase24` ("14:25" is "vijf voor half drie ’s middags"), a clock with its part of the day to the
24-hour time, and which of two times is later (half the pairs mislead on a 12-hour reading). The
parts of the day are `dayPart`: 00:00-05:59 night, 06:00-11:59 morning, 12:00-17:59 afternoon,
18:00-23:59 evening; every 5-minute step of all 24 hours is tested in both languages. Options come
from the same generator (`optionsOn`), so they never show a time twice, and every clock, digital
face and option is drawn from the one time, so analogue and digital always agree (tested per
kind). The digital clock is seven segments in `art.js` (no fonts), hours orange like the short
hand, minutes blue like the long hand, the colon blinking calmly. Every target 48 px or more. No
voice. Free: digital tier 1 (`meta.freeDigTiers`), like the whole and half hours on the clock.
Wekker zetten (mode `alarm`, `ALARM_TIERS`): an alarm clock set with up and down arrows
(`stepAlarm`: the hour goes round 1-12, or 0-23 on the 24-hour alarm clock of t3, the minutes round
on their own; no minute arrows for whole hours) to a wake-up time in words (`alarmPhrase`; t1 also
on the analogue clock), checked with `alarmRight`; a right one rings softly (`alarmBell`, the bells
wiggle only without reduced motion). Evening and night times on the 24-hour clock are for the owl
and the hedgehog only. Free: alarm tier 1 (`meta.freeAlarmTiers`). `tests/klok.solvable.test.js`
proves every question of every kind can be finished.

## Art polish ('kunst-polish')

Behind the release flag `'kunst-polish'` ([art audit](../design/art-audit.md), Mark's mail of 11 Dec 2026): the bath's feet touch the bath.

## Pictures ('klok-kunst')

Mark, 16 Dec 2026, after playing it: "Die images zijn wat simplistisch. Kun je samen met agy kijken?" Behind the release
flag `'klok-kunst'` (`true` since Mark's "Fix die drie en mag live.", mail of 17 Dec 2026, 07:55; `'test'` from 16 Dec
2026) every picture of the game is redrawn in `web/games/klok/klok-kunst.js`;
`art.js` hands each drawing to it while the flag is on and draws exactly what it always drew while it is off.

- How: the pictures rendered (`tools/kunst_shots.py --only klok`, with and without `--flag klok-kunst`) and the play
  screens at 390x844; Gemini (agy) gave a critique of the old ones and a reference sheet of scenes (concepts only, no
  pixels taken), then judged the before/after sheet; its real defects were fixed (a spoon upside down, lines poking
  out beside things, a moon badge too thin, a sandwich that did not read, sauce that looked like a face).
- The clock: alarm bells on stems, feet, a light edge on the rim; dots for the minutes, pills for each five minutes,
  12, 3, 6 and 9 a little bigger. The hands differ in shape and length as well as colour, so a colour-blind child tells
  them apart: the hour hand a short, wide orange leaf whose tip (44 from the centre) stops before the numbers (56), the
  minute hand a long, slim blue arrow that reaches the minute marks (79.5); `HANDS` in `klok-kunst.js`, inside
  `HOUR_REACH` (55) in `time.js`, so dragging picks the hands as before. The numbers stay on top with a halo.
- The small clocks (answers, the cards after a mistake): no bells, a bigger face, bigger numbers (all twelve, one
  size), thicker hands, the sun or moon as a badge at the top right.
- Dagritme: seven scenes on a disc coloured by the time of day: breakfast (porridge, a mug, the morning sun), school (a
  school bag with a pencil and a notebook), lunch (a sandwich and an apple), playing outside (a ball over a hill, a
  kite, daisies), dinner (spaghetti, broccoli, steam, a fork, the first stars), the bath (foam, a duck, the tap) and
  bed (a bed under the moon and stars; the old "zzz" letters are gone: no words in a picture).
- Dagritme in three parts (Mark's mail of 17 Dec 2026: "Dagritme is 10 tekeningen waarvan 4 hetzelfde? Wtf? En dat 3
  rondes?"; seven activities, ten questions drawn at random, so a round showed the same scene up to four times and the
  three rounds felt the same). With the flag on (`makeRound({ dayParts })`, which `klok.js` passes as
  `isOn('klok-kunst')`) the daily rhythm has fifteen activities, five per part of the day, at whole hours
  (`DAY_ACTIVITIES` in `time.js`):

  | morning | afternoon | evening |
  | --- | --- | --- |
  | opstaan 7:00 | lunchen 12:00 | avondeten 18:00 |
  | ontbijten 8:00 | gymles 13:00 | in bad 19:00 |
  | naar school 9:00 | buiten spelen 15:00 | tanden poetsen 20:00 |
  | fruit eten (het tienuurtje) 10:00 | zwemles 16:00 | voorlezen 20:00 |
  | knutselen 11:00 | de hond uitlaten 17:00 | slapen 21:00 |

  Round 1 is the morning, round 2 the afternoon, round 3 the evening (the parts in the order of the day), five
  questions each, every activity once, in a shuffled order; a random round ("Nog een") is seven activities of the whole
  day, each once, two or more from every part. The options stay three different whole hours, the wrong ones 3 hours or
  more from the right one, and in rounds 1 and 2 never two clocks that differ only by the sun or the moon. The round
  ids stay `day-t1-1`..`3`, so stars stay with their round. Only the evening has two activities at one hour (teeth and
  the story at 20:00): a child of 4 to 6 has no five whole hours of evening. Eight new scenes, each built around one
  thing no other scene has: a window with the sun coming up and slippers (opstaan), a pear, grapes and a banana on a
  board (fruit), a rainbow painting with a palette and a jar of brushes (knutselen), wall bars, a hoop, a gym bench and
  a cone (gymles), a pool with a ladder, a swim ring and a lane rope (zwemles), a dog with floppy ears on a lead
  (de hond uitlaten), a cup with a toothbrush and the tube under a night window (tanden poetsen), an open picture book
  with a teddy under a lamp (voorlezen); slapen is the bed under the moon. agy (Gemini) critiqued the sheet three
  times; what it flagged was redrawn (slippers that read as soap, a hoop like a tyre, a lead hanging from the sky,
  toothpaste floating off the brush, a window that read as a laptop). Mark's mail of 17 Dec 2026, 07:55 ("Hond
  uitlaten: riem bij hals mag weg, rechte lijn achter hoofd is voldoende. Banaan bij fruitmoment is raar, te dun, lijkt
  een gele boon. Opstaan: slippers mogen plat."): the dog has no collar, its lead a straight line from behind its ear;
  the banana a thick crescent with a dark stem and tip; the slippers lie flat on the floor, seen from the side. Off: the old seven and ten questions, exactly as
  before (`tests/klok.test.js`, `tests/klok.solvable.test.js`; smoke `klok_kunst` plays rounds 1-3).
- The menu pictures in one family (the mouse arrow of Zet de klok is a turning arrow now, the question mark is
  drawn); the digital and alarm clocks with rounded segments, a bit of room around the digits and no unlit segments (at
  a small size a 0 read as an 8); the strip of the day with hills, the rising and setting sun behind them and a frame
  on the part asked about.
- Same viewBoxes, ids and classes as before (`tests/klok-kunst.test.js`); the home tile is the redrawn alarm clock
  (bells and feet, in the same viewBox) since the flag went live (`tools/gen-tile-art.mjs` draws it with the flag on,
  whatever a kill says). Smoke part `klok-kunst` (`klok_kunst`) plays it with the flag on.

## American English ('en-us')

On an en-US device in English (flag `'en-us'`, [American English](../reference/en-us.md)) the 24-hour clock gives
way to a.m. and p.m. (Common Core 2.MD.C.7): a time is written "2:25 p.m." (`digital(t, { h24: true, ampm })`), a
digital face shows "02:25" with a.m. or p.m. under the colon (`ampm` of `digitalSvg` / `alarmClockSvg`), the day strip
reads 12 a.m., 6 a.m., 12 p.m., 6 p.m. (`stripHour`). The rounds, the times and the answers stay the same; every
minute of the day is still written differently, so the options never show the same time twice. Off: exactly as before.
