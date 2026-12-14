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

Made by [`tools/event_shots.py`](../../../tools/event_shots.py) `--event kerst-2026`.
