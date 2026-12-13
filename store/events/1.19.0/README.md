# Play event 1.19.0: Major update › New content

The images for the first Google Play promotional-content event: Kamertje verhuren and the Boekenplank with
three books, new in 1.19.0. Start Thu 17 Dec 2026 08:00 UTC, 28 days (fixed for a Major update). Mark
submits it in the Play Console (no API for events) by Wed 16 Dec 08:00 UTC at the latest: the start must be
more than 24 hours after submitting, and once submitted an event can't be changed.

Made by [`tools/event_shots.py`](../../../tools/event_shots.py) from production `e2240ac` (what bazibo.nl
served on 13 Dec 2026), served on 127.0.0.1: the real app, light theme, no AI image, no child, no user data.
Only the game's own drawings are taken: the 6x6 board after 61 lines of a game of two (score 6-6), the two
players' tokens, and the three books' tile drawings. The game glows every line of a turn until the other
child moves, so the board stops on a turn's first line that closed nothing: one yellow line, the one just
drawn (the tool checks that only one line glows). Every page
background and every word around them is hidden for the capture, so no UI text, logo or app name is in an
image (the books' white bars are part of the drawing, not words).

## Files

| File | What | Background |
| --- | --- | --- |
| `primary-a-kamertje-1920x1080.png` | the board, both players beside it | Bordspellen tint `#fbe8de` |
| `primary-b-boekenplank-1920x1080.png` | the three books in a row | brand tint `#edeafb` |
| `primary-c-samen-1920x1080.png` | **recommended primary:** the board left, the three books right | brand tint `#edeafb` |
| `square-a-kamertje-1080x1080.png` | **recommended square:** the board, both players beside it | `#fbe8de` |
| `square-a-kamertje-512x512.png` | the same, 512 px (if the Console asks for a smaller square) | `#fbe8de` |
| `square-b-boekenplank-1080x1080.png` | the three books | `#edeafb` |
| `square-b-boekenplank-512x512.png` | the same, 512 px | `#edeafb` |

Why C and square A: C shows both new things at once; the board still reads at 512 px, the books get small.

## Play's rules (Play Console Help 12929944 and 12932541)

- Primary image: 1920 x 1080 (16:9), JPG or 24-bit PNG; 1 MB or less for the Spotlight format.
- Square image: required; its exact size is not on a public page (the Console shows it on upload), so
  1080 x 1080 and 512 x 512.
- No text: no logo, slogan, app or event name. No badges, button-like shapes, borders or frames.
- Safe zone: 15% from the top, 20% from the bottom, 10% from each side; the key content inside it, towards
  its centre (the image may be cropped, and Play lays its own text over the bottom).

## Safe-zone check

[`tests/store-events.test.js`](../../../tests/store-events.test.js) (part of `npm test`) decodes every PNG
here and checks: the size in its name, 24-bit RGB without alpha, at most 1 MB, and that the box around every
pixel that differs from the flat background by more than 6 in any channel (shadows included) lies inside
the safe zone, edges counted as pixel edges (on 512 px the zone ends at 460.8 and 409.6). Measured on
13 Dec 2026 (content box in px, inclusive, then the margin left to the safe zone's edge: left, top, right,
bottom):

| File | Content box | Margin L / T / R / B |
| --- | --- | --- |
| primary-a | 535,201 – 1380,843 | 343 / 39 / 347 / 20 |
| primary-b | 286,325 – 1633,693 | 94 / 163 / 94 / 170 |
| primary-c | 255,200 – 1671,843 | 63 / 38 / 56 / 20 |
| square-a 1080 | 163,232 – 921,839 | 55 / 70 / 50 / 24 |
| square-a 512 | 77,110 – 437,397 | 25.8 / 33.2 / 22.8 / 11.6 |
| square-b 1080 | 163,401 – 916,620 | 55 / 239 / 55 / 243 |
| square-b 512 | 76,189 – 435,295 | 24.8 / 112.2 / 24.8 / 113.6 |

## Remake

```sh
timeout -s KILL 600 systemd-run --user --scope -q -p MemoryMax=2000M -p MemorySwapMax=0 \
  uv run --with playwright==1.65.2 --with pillow python tools/event_shots.py --ref e2240ac
node --test tests/store-events.test.js
```

The board comes from a planned game: two children who mostly take a box when there is one and now and then
miss it, stopped at the first seed that gives a fair, unfinished board with one glowing line (seed 23). A run
gives the same images as long as Kamertje's drawing does not change.
