# Zo zit dat (That's How)

Explainer cards (German: So geht das), in `web/games/uitleg/`: the sets, their steps and every fact's sources in
`cards.js`, the texts in `strings.js`, the pictures in `art.js`, the screens in `uitleg.js`. From the designs of 22 Dec
2026 ([plan](../plans/designs-2026-12.md#1-zo-zit-dat-how-things-work-in-short-card-sets), mockups e1-e5 in
`docs/design/mockups-2026-12/`) and Mark's defaults in #513 (its own tile on the Boekenplank; yeast "piepkleine
schimmeltjes" as in Keukentje). Behind the release flag `uitleg`, `'test'`: the acceptance site only, until Mark's "live"
([release flags](../reference/release-flags.md)).

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** World knowledge: how things work, step by step (a house, your body, grain to bread).
- **Secondary:** Reading and listening: short cards turned page by page.
- **EF:** not trained (reading): cards to read or look at; nothing to hold, switch or hold back.

## What the child sees

- **The menu** (e1): "Hoe oud ben je?" with 3-5, 6-7 and 8-10 (the choice is kept, as every game keeps its menu choice),
  then **Kies een set**: the sets as covers with how many cards. Een huis bouwen (5 cards), Je lijf (4), Van graan tot
  brood (5).
- **A card** (e2, e3, e4): a strip of small step pictures on top (the steps done, the one in hand raised, the ones to
  come; the bar says "Stap 2 van 5" for a screen reader), the big picture, the step's name and its text. 3-5: one short
  line (a grown-up reads it, or Voorlezen). 6-7: two or three short sentences. 8-10: those and a short paragraph more.
  The picture grows from card to card: the drawing, the piles, the bricks, the walls, the roof; the grain, the mill, the
  dough, the risen dough, the oven. A tap on the picture does one small thing (the heart beats, the piles go down a bit,
  the lungs breathe, the bubbles grow, the sails turn) and stands still with reduced motion.
- **Turning:** the big arrows, a swipe across the card, or the arrow keys, exactly as Dierenweetjes.
- **Klaar! Zo zit dat.** (e5) after the last card: a picture and one thing to try with the body or the hands (a tower of
  blocks; a hand on the chest, at 8-10 two fingers on the wrist; a ball of bread dough to stretch), Nog eens bekijken and
  Terug. No "more", no counter, no streak.

## Free part and full version

All free: the whole Boekenplank is free since 22 Dec 2026 (flag `'boekenplank-gratis'`, Mark's mail of 22 Dec 2026, 19:53: "de boekenplank mag gratis"): while it is on, `meta.isLocked` answers false for every set, Van graan tot brood too without the full version, so the menu has no lock, no fold and no offer; off (a kill), the free part below as before ([release flags](../reference/release-flags.md)).

The first set of each theme is free (`FREE_SETS` in `cards.js`, `meta.freeParts`): Een huis bouwen opens "how things
are made", Je lijf "your body". Van graan tot brood, the second set of "how things are made", is the full version: in
the menu's fold with its lock; a tap offers the full version over the menu (`offerUnlock`), never over a card.

## Saves

Only `games.uitleg.age` (`'t1'`, `'t2'` or `'t3'`) through `saveGameOption`, a plain option that Voortgang overzetten
carries like any other. Nothing about which sets or cards a child saw, when, or for how long; nothing sent
(`tests/uitleg.test.js` checks the folder for network, browser storage, logs and run-time imports, and that `age` is
the only save).

## Read aloud

Voorlezen reads the step's name, its text, the 8-10 paragraph and the end card (`PLAY_LINES.uitleg`: `#ul-name`,
`#ul-text`, `#ul-more`, `#ul-status`), when tapped. Bazibo's own voice needs its sentences spoken in advance
(`tools/voorlezen/`); until they are, the device's own on-device voice reads them, as for any new string
([shell-ui](../reference/shell-ui.md#voorlezen)).

## Facts and sources

- **Written by us** in Dutch from the sources below, never translated or shortened from another text (no Wikipedia);
  then written in English, German, French, Spanish, Czech, Swedish and Turkish, each saying the same.
- **Every card has two or more sources** in `cards.js` (`src`: the page and, in `says`, what it says, quoted where it
  could be); `tests/uitleg.test.js` fails on a card with fewer, on a link that is not https and on a brand's guide as the
  only source. Every page was opened and read on 22 Dec 2026. Dutch public bodies and teaching material came first
  (Milieu Centraal, Voedingscentrum, gemeente Woerden, Wikiwijs, a hospital's leaflet with the Longfonds' text), then
  children's hospitals and universities. The drawing and the bricklayer, which had none in the plan, have theirs now.
- **Kind and true:** nothing about illness, hurting or dying; no number that hangs on a few percent; food is never good,
  bad, healthy or tasty; yeast is "piepkleine schimmeltjes" (tiny fungi), never "cells" (tested in every language).

### The fact pass (22 Dec 2026)

Every source the plan cited was opened; what changed against the plan's texts:

- **Cement:** the plan's only source was a brand's guide (Holcim, found by search). Replaced by Wikiwijs' concrete
  course (the definition of cement: it hardens "door de reactie met water" and keeps its strength "ook onder water") and
  Febelcem's fact sheet. "Niet doordat het opdroogt" was dropped: neither source says it in so many words.
- **The pulse:** the plan had a search result only; now GPnotebook and a Wikiwijs practical (index and middle finger,
  the inside of the wrist below the thumb).
- **The Dutch yeast sheet** (NEMO, moved): not found again; replaced by Alimento's dough course and a Wikiwijs article on
  bread (sugars from the starch), beside Washington State University's Ask Dr. Universe.
- **New sources** for the drawing (Openbaar Lichaam Bonaire's checklist for building drawings, Wikiwijs, WikiKids), the
  bricklayer, mortar and concrete floors (Wikiwijs, Bouwkunde slim en gezond), bricks (a second, Wikiwijs), insulation
  (Wikiwijs; Milieu Centraal on panes of glass), the body cards (Cleveland Clinic, Better Health Channel, Zaans Medisch
  Centrum) and grain (Voedingscentrum).
- **Dropped:** "dat van een kind klopt nog vaker" stayed only once a source said it (Cleveland Clinic: "Babies and kids
  have higher resting heart rates than adults do").

### The independent fact review (agy, 22 Dec 2026)

agy (Gemini, headless, read-only, its own web search) checked every Dutch sentence per age band against the sources: 3
high, 11 medium and 13 low findings, all resolved; a second pass on the final texts. What changed:

- **High:** "Het huis staat op lange palen" (3-5) said every house does: now "Op zachte grond staat een huis op palen".
  "Rond je zesde gaan ze los" said all milk teeth go at six: now the first one comes loose around six, then the others
  slowly. The 8-10 pulse said only "op je pols": now the index and middle finger on the inside of the wrist, below the
  thumb.
- **Medium:** the floor plan is "een verdieping van bovenaf, alsof het dak eraf is" (not the house from above); concrete
  floors "in nieuwe huizen"; insulating glass is two or three panes "met een smalle ruimte ertussen" (not layers of glass);
  100,000 beats a day is a grown-up's heart, a child's beats more often; "de buisjes" now introduced ("de lucht gaat door
  buisjes"); "20 melktanden en melkkiezen", the grown-up's "tanden en kiezen"; most flour is milled "in een grote
  maalderij", only some "in een kleine molen" (NBC: 95% and 5%); gluten form when wheat flour is kneaded (not every
  flour); "het deeg wordt dik" became "groter en luchtiger"; the oven's quick rise comes from the bubbles growing in the
  heat, before the crust and crumb set.
- **Low:** "Een huis begint met een tekening" (not "op papier"); the piles "meestal" reach the sand; specie explained as
  "een soort lijm die hard wordt"; "vooral veel warmte" (Milieu Centraal's words); the heart "ongeveer" as big as a fist
  (3-5 now says "boem, boem"); oxygen "door je hele lichaam"; breathing out "blaas je lucht weer naar buiten"; "zachte
  delen in je lijf"; enamel "de hardste stof"; sugars "uit het meel"; yeast works best at 25-30 degrees "voor brooddeeg";
  the end card stretches bread dough (clay has no gluten).
- **Second model for the other languages:** agy read the English, German, French, Spanish, Czech, Swedish and Turkish as
  a native proofreader (44 fixes: idiom, a Czech spelling, Swedish gender, Turkish glüten, the French amande farineuse,
  Spanish planta for a floor, and the heart's "more often" as "faster" where that is the natural word).

| Card | Sources |
|---|---|
| huis.tekening | [bonairegov.com](https://bonairegov.com/fileadmin/user_upload/OLB_CHECKLIST_Bouwtekening.pdf), [maken.wikiwijs.nl](https://maken.wikiwijs.nl/bestanden/1151715/Wat%20staat%20er%20op%20een%20DO%20tekening1.pdf), [wikikids.nl](https://wikikids.nl/Architect) |
| huis.fundering | [woerden.nl](https://www.woerden.nl/Documenten/Richtlijnen_onderzoek_funderingen_onder_gebouwen.pdf), [maken.wikiwijs.nl](https://maken.wikiwijs.nl/bestanden/983804/Bouwkunde%20slim%20en%20gezond.pdf) |
| huis.stenen | [knb-keramiek.nl](https://www.knb-keramiek.nl/media/266012/van-klei-tot-baksteen-en-meer.pdf), [maken.wikiwijs.nl](https://maken.wikiwijs.nl/bestanden/570004/Bestrating%20theorie%20hoofdstuk%203%20Baksteen.pdf) |
| huis.muren | [maken.wikiwijs.nl](https://maken.wikiwijs.nl/bestanden/983804/Bouwkunde%20slim%20en%20gezond.pdf), [maken.wikiwijs.nl](https://maken.wikiwijs.nl/bestanden/876404/BBT%20H4%20jan.%202019%20De%20Lijm.pdf), [febelcem.be](https://febelcem.be/app/uploads/2025/10/FACT_SHEET_-_Hydraulische_bindmiddelen_3_.pdf) |
| huis.dak | [milieucentraal.nl](https://www.milieucentraal.nl/energie-besparen/isoleren-en-besparen/), [milieucentraal.nl](https://www.milieucentraal.nl/media/4253/hoe-check-ik-het-glas-in-mijn-ramendocx.pdf), [maken.wikiwijs.nl](https://maken.wikiwijs.nl/bestanden/983804/Bouwkunde%20slim%20en%20gezond.pdf) |
| lijf.hart | [kids.nationalgeographic.com](https://kids.nationalgeographic.com/science/article/the-truth-about-your-heart), [health.clevelandclinic.org](https://health.clevelandclinic.org/facts-about-the-heart), [nemours.org](https://www.nemours.org/kidshealth/parents/articles/circulatory-system.html), [my.clevelandclinic.org](https://my.clevelandclinic.org/health/diagnostics/17402-pulse--heart-rate) |
| lijf.longen | [nemours.org](https://www.nemours.org/kidshealth/parents/articles/respiratory-system.html), [zaansmedischcentrum.nl](https://www.zaansmedischcentrum.nl/sites/default/assets/File/patientfolders/documents/460/6e42309b-e0e2-4d03-9a97-5cb96fdebdd9/Document.pdf) |
| lijf.botten | [nemours.org](https://www.nemours.org/kidshealth/parents/articles/bones-muscles-joints.html), [health.clevelandclinic.org](https://health.clevelandclinic.org/how-many-bones-does-a-baby-have) |
| lijf.tanden | [nemours.org](https://www.nemours.org/kidshealth/parents/articles/mouth-teeth.html), [betterhealth.vic.gov.au](https://www.betterhealth.vic.gov.au/health/ConditionsAndTreatments/teeth-development-in-children) |
| lijf, the pulse (8-10 end card) | [gpnotebook.com](https://gpnotebook.com/nl/pages/kindergeneeskunde/doelhartslag-en-geschatte-maximale-hartslag-tijdens-inspanning-sport), [maken.wikiwijs.nl](https://maken.wikiwijs.nl/bestanden/698399/Practicum%20hard-slag.pdf) |
| brood.graan | [nbc.nl](https://www.nbc.nl/media/sxqmbt3d/nbc_whitepaper_volkoren_defdef_0.pdf), [voedingscentrum.nl](https://www.voedingscentrum.nl/encyclopedie/volkoren.aspx) |
| brood.malen | [nbc.nl](https://www.nbc.nl/media/sxqmbt3d/nbc_whitepaper_volkoren_defdef_0.pdf), [voedingscentrum.nl](https://www.voedingscentrum.nl/encyclopedie/volkoren.aspx) |
| brood.deeg | [alimento.be](https://www.alimento.be/sites/default/files/uploads/Bakkers_Boulanger/WEB-Functies%20van%20grondstoffen%20en%20processen%20in%20deeg.pdf), [askdruniverse.wsu.edu](https://askdruniverse.wsu.edu/2026/04/30/bread-expand-oven/) |
| brood.rijzen | [askdruniverse.wsu.edu](https://askdruniverse.wsu.edu/2026/04/30/bread-expand-oven/), [maken.wikiwijs.nl](https://maken.wikiwijs.nl/userfiles/2c655ef89a2a8014905b390fe5452df609106671.pdf), [alimento.be](https://www.alimento.be/sites/default/files/uploads/Bakkers_Boulanger/WEB-Functies%20van%20grondstoffen%20en%20processen%20in%20deeg.pdf) |
| brood.oven | [askdruniverse.wsu.edu](https://askdruniverse.wsu.edu/2026/04/30/bread-expand-oven/), [alimento.be](https://www.alimento.be/sites/default/files/uploads/Bakkers_Boulanger/WEB-Functies%20van%20grondstoffen%20en%20processen%20in%20deeg.pdf) |

The tower of blocks and the ball of dough on the end cards are things to do, not facts, and have no source.

## Pictures

Drawn in code (`art.js`) after the mockups of 22 Dec 2026, without their labels, patterns and clip paths (a drawing in
code has no ids, `url(#)`, `<use>`, style or text): ink outline, flat fills, a light card in both the light and the dark
look. Blokje (Disco's friend) watches the house being built. The body is a friendly outline with no gender, no realistic
insides: a soft heart, lungs as two little trees, bones as friendly bone shapes, the teeth as a big smile. Every card's
`<g class="ul-move">` is the part a tap moves (`uitleg.css`, by the card's `tap`).

Van graan tot brood 3 (the dough): #522 drew two kneading hands in sleeves behind `'verhalen-kunst-2'`; they were taken
out again before that flag went live (Mark's mail of 23 Dec 2026, 00:59: "Die kneedhanden zijn eng. Veel te lang. Beter
voor."), so the card has its two hands beside the bowl, with the flag on or off
([Verhalen](verhalen.md#pictures-fixed-on-a-second-look-23-dec-2026-verhalen-kunst-2)).

## Tests

- `tests/uitleg.test.js`: the three sets and their steps, two or more sources per card (https, what each says, never
  Wikipedia, never only a brand), every text in every language and its length per age band, kind and neutral words in
  every language, yeast's word, the pictures (nothing a drawing in code may not have, none twice), the free part (the
  first set of each theme), the flag, Voorlezen's lines, the back button, and that nothing but the age is saved or sent.
- Smoke part `uitleg` (`tests/smoke.py`): `uitleg_hidden` (nothing while the flag is off), `uitleg_flow` at 390x844
  under the real CSP by real taps (the tile on the Boekenplank, the ages, a set card by card by the arrows, a swipe and
  the keys to the end card, the tap on the picture, the locked set offering only OK over the menu, the Android back, axe
  on the menu, a card and the end card), and `uitleg_layouts` (every age at 390x844 and 1280x800 with nothing off screen
  and no sideways scroll, every set with the full version, the dark look, German).
