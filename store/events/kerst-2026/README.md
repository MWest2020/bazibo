# Play event kerst-2026: Time-limited event › Special

The Google Play promotional-content event for Kerstsfeer (release flag `kerst`, [js/kerst.js](../../../web/js/kerst.js)):
snow and Christmas decorations in the app from 13 December to 6 January, switched off by a parent in Settings.
Asked by Mark in his mail of 13 Dec 2026 ("mail me morgen de stappen voor het kerstevenement"). Mark makes the
event in the Play Console (there is no API for events); this folder holds the images and the texts.

A time-limited event must really run in the app at the same time (Play Console Help 12929944). Kerstsfeer
reaches Android players with store version 1.19.2 (built from production 69b4ac7, [release notes](../../release-notes.md)),
so the event is submitted only once Google Play shows 1.19.2 PUBLISHED.

## Event

| Field | Value |
| --- | --- |
| Event name (internal) | `Kerstsfeer 2026` |
| Event type | Time-limited event, subtype Special (the others are Competition/challenge and Real-time) |
| Countries | Netherlands, Belgium, Germany, Austria, Switzerland, Luxembourg |
| Start | 19 Dec 2026 08:00 UTC (09:00 in the Netherlands) |
| End | 6 Jan 2027 22:00 UTC (23:00 in the Netherlands), the last day of `KERST_WINDOW` |
| Audience | All users; featuring not requested; no preview, deep link or video |
| Default language | nl-NL, with en-US and de-DE |

Why these dates:

- 18 days: within the 30 days a time-limited event may last.
- The start is in Q4. Play's quarter rule is about start dates only ("All start dates across all country groups must be within the same calendar quarter", 12932541), so an end in January is allowed.
- The start must be more than 24 hours after submitting, and review can take up to four days (12932541). Submit by Fri 18 Dec 08:00 UTC at the latest, and as soon as 1.19.2 is live.
- If 1.19.2 is not live by then, the start moves to the day after it goes live and the end stays the same.

Next to the 1.19.0 event ([../1.19.0/README.md](../1.19.0/README.md), Major update, 17 Dec to 14 Jan): both can
run together. Play forbids only "events that are identical or very similar to each other live at the same time"
(12932541), and a Major update about Kamertje verhuren and the Boekenplank is not a Christmas event. They are
not submitted at the same moment ("Do not submit more than one item of promotional content at the same time",
12929944).

## Texts

Measured: tagline at most 80 characters, description at most 500 (Play), and Play's writing rules:

- no call to action, and no app name in the tagline (Play's card shows it);
- no price, ranking or review claim;
- no urgency;
- no ellipsis;
- the long dash;
- no line break or bullet.

No GoFundMe, and the full version is not mentioned: Kerstsfeer is the same for every child.

| Language | Tagline | Description |
| --- | --- | --- |
| nl-NL | 59 | 422 |
| en-US | 63 | 407 |
| de-DE | 62 | 446 |

nl-NL tagline:

```text
Kerstsfeer — sneeuw en kerstversiering tot en met 6 januari
```

nl-NL description:

```text
Tot en met 6 januari is Bazibo in kerststemming. Op het startscherm hangt een slinger met lichtjes, op de vakken met spelletjes ligt sneeuw en in de menu's dwarrelen sneeuwvlokjes. In Mijn tuintje ligt sneeuw op de heuvels en het hek. Tijdens het spelen valt er geen sneeuw, zodat het bord rustig en vrij blijft. Verder blijft alles zoals het was, en zonder reclame. Ouders kunnen de kerstsfeer uitzetten bij Instellingen.
```

en-US tagline:

```text
Christmas look — snow and festive decorations through January 6
```

en-US description:

```text
Through January 6, Bazibo is dressed for the holidays. A garland of lights hangs across the home screen, snow lies on the sections of games and snowflakes drift over the menus. In My Garden there is snow on the hills and the fence. No snow falls while a child is playing, so the board stays calm and clear. Everything else stays as it was, with no ads. Parents can switch the Christmas look off in Settings.
```

de-DE tagline:

```text
Weihnachtszauber — Schnee und Weihnachtsdeko bis zum 6. Januar
```

de-DE description:

```text
Bis zum 6. Januar ist Bazibo weihnachtlich geschmückt. Über dem Startbildschirm hängt eine Girlande mit Lichtern, auf den Spielebereichen liegt Schnee und in den Menüs schweben Schneeflocken. In Mein Garten liegt Schnee auf den Hügeln und dem Zaun. Während des Spielens fällt kein Schnee, damit das Spielfeld ruhig und frei bleibt. Sonst bleibt alles wie gewohnt, ohne Werbung. Eltern können den Weihnachtszauber in den Einstellungen ausschalten.
```

The names are the app's own: Kerstsfeer / Christmas look / Weihnachtszauber (`settings.kerst`), Mijn tuintje /
My Garden / Mein Garten (`tuintje.title`), Instellingen / Settings / Einstellungen (`settings.title`).

## Images

Made by [`tools/event_shots.py`](../../../tools/event_shots.py) `--event kerst-2026` from production `e6971ab`
(what bazibo.nl served on 14 Dec 2026, with Mark's Kerstsfeer tweaks of #399: clearer snow, the garland lower
at the sides, the Christmas tree), served on 127.0.0.1, the page's clock on 20 Dec 2026 (in `KERST_WINDOW`).

- The real app: light theme, no AI image, no child, no user data.
- Only the app's own drawings, each alone, set on a flat tint of the brand's (`#edeafb`, or the action group's `#e4eefa`):
  - the garland, drawn again by the app with the header's buttons out of the way (so it has no gap);
  - flakes, held still;
  - the Christmas tree, as faint as the app draws it;
  - the Creatief section with its snow ridge: its head (name and the logo's b) out of the layout, the tiles'
    names hidden. Creatief because none of its tile drawings has a letter or a digit (Leren's clock and a b c
    have); the tool stops if one has an SVG `<text>`.
  - Mijn tuintje's winter garden (snow on the hills, the fence and the lawn), with free things only. The tool
    checks that the scene is the game's own drawing with snow.
- No snow is put over the garden: the app lets no snow fall over a play screen.

**Store version 1.19.2** (tag `store/1.19.2`) was built from 69b4ac7, before #399. If it reaches Play as it is,
the Android app has the earlier Kerstsfeer during the event:

- the same snow ridge, winter garden and falling snow, with slightly smaller, paler flakes;
- a garland of even swags across the top, without tails;
- no Christmas tree and no settling snow.

The texts are true for both, because they name neither the tree nor the settling snow. The images from
e6971ab are not: image B has the tree, and the garland in all four has tails. Two ways to make them match:

- build 1.19.2 again from a production commit with #399 before it goes to Play (it is not submitted yet);
- or make the images from 69b4ac7 (`--ref 69b4ac7`, see Remake). The tool then makes B without the tree.

| File | What | Background |
| --- | --- | --- |
| `primary-a-wintertuin-1920x1080.png` | the winter garden, the garland over its top edge (tails just outside its sides), flakes beside it | brand tint `#edeafb` |
| `primary-b-startscherm-1920x1080.png` | **recommended primary:** the Creatief section with its snow ridge, the garland above it, the tree beside it, flakes | action tint `#e4eefa` |
| `square-a-wintertuin-1080x1080.png` | **recommended square:** the winter garden with the garland, a few flakes | `#edeafb` |
| `square-a-wintertuin-512x512.png` | the same, 512 px (if the Console asks for a smaller square) | `#edeafb` |
| `square-b-startscherm-1080x1080.png` | the Creatief section with its snow ridge, the garland, a few flakes | `#e4eefa` |
| `square-b-startscherm-512x512.png` | the same, 512 px | `#e4eefa` |

Why B and square A: B is the home screen dressed for Christmas, which is the event itself. The garden reads
better small than a grid of ten tiles.

### Safe-zone check

[`tests/store-events.test.js`](../../../tests/store-events.test.js) checks each image, as for
[1.19.0](../1.19.0/README.md#safe-zone-check):

- the size in its name;
- 24-bit RGB;
- 1 MB at most;
- everything that is not the flat background inside Play's safe zone.

Measured on 14 Dec 2026: the content box in px, inclusive, then the margin left to the safe zone's edge (left,
top, right, bottom).

| File | Content box | Margin L / T / R / B | Size |
| --- | --- | --- | --- |
| primary-a | 238,205 – 1683,840 | 46 / 43 / 44 / 23 | 177 KB |
| primary-b | 227,210 – 1709,829 | 35 / 48 / 18 / 34 | 171 KB |
| square-a 1080 | 122,226 – 955,826 | 14 / 64 / 16 / 37 | 125 KB |
| square-a 512 | 58,106 – 452,392 | 6.8 / 29.2 / 7.8 / 16.6 | 68 KB |
| square-b 1080 | 120,242 – 959,799 | 12 / 80 / 12 / 64 | 117 KB |
| square-b 512 | 56,115 – 455,378 | 4.8 / 38.2 / 4.8 / 30.6 | 48 KB |

## Remake

```sh
timeout -s KILL 600 systemd-run --user --scope -q -p MemoryMax=2000M -p MemorySwapMax=0 \
  uv run --with playwright==1.65.2 --with pillow python tools/event_shots.py --event kerst-2026 --ref e6971ab
node --test tests/store-events.test.js
```

The same with `--ref 69b4ac7` makes the look of store version 1.19.2 as it was built (no tree, no tails); checked
on 14 Dec 2026, all six pass the test. Two runs from the same commit give the same files, byte for byte.

The page's random is seeded, so the garden's blackbird is the same every run (a female, `merelv`, in both shapes).
