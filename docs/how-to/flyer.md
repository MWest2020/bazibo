# Make the flyer and the poster

A Bazibo poster (A4, to hang up in a library or a school) and flyer (A5, to hand out or leave on a
table), portrait, in Dutch, ready for a printer. Mark, 15 Dec 2026: "We moeten een ontwerp maken voor
een Bazibo flyer, dat ik zo naar een drukker kan sturen en ophangen in bibliotheken etc." and "we
houden het nu even bij wat we hebben": only the brand kit as it is (`design/brand/`), Blokje, Bol and
Punt from Disco (`web/games/disco/art.js`), and a real screen of bazibo.nl. No stock, no new art.

## What is on it

The layout is one file, [`tools/flyer/flyer.html`](../../tools/flyer/flyer.html), for both sizes:

- the mark and the wordmark, and Blokje, Bol and Punt;
- the tagline "Spelen en leren, zonder reclame" (`web/js/brand.js`) and "Rustige spelletjes vanaf
  3 jaar, voor kinderen van alle leeftijden";
- Geen reclame, Geen tracking, Geen account; "€ 1 voor alles", "Eén keer betalen. Elk spel heeft een
  gratis deel."; tablet, telefoon, computer en digibord; Nederlands, Engels en Duits;
- the home screen of bazibo.nl on a tablet;
- a QR code to exactly `https://bazibo.nl` (no parameters: nothing is counted), the address in
  words, and `hallo@bazibo.nl`.

Every claim is as bazibo.nl says it today: the home (`home.oneEuro`, `meta.description` in
`web/js/i18n.js`), the teachers' page (`/nl/leerkrachten/`: no account, no tracking, the digibord,
three languages) and Vragen en klachten (the address). Change a line only to what the site says,
and never name a part that is still behind a release flag. No game count: it goes stale.

## Build it

The build needs Node (for the dancers), uv, Playwright's Chromium, Ghostscript (previews, CMYK
and the QR check), poppler's `pdfimages` (the image check) and, for CMYK, the profile
`ISOcoated_v2_300_eci.icc` (ISO Coated v2 300%, FOGRA39; Debian/Ubuntu ship it in the package
`icc-profiles`). Ghostscript needs its CMaps (`Identity-H`): a `gs` that prints no text has none.

```sh
timeout -s KILL 900 systemd-run --user --scope -q -p MemoryMax=1500M -p MemorySwapMax=0 \
  uv run -q --with playwright==1.65.2 --with segno --with fonttools --with brotli --with pypdf \
    --with zxing-cpp --with pillow python tools/flyer/build_flyer.py \
    --out ~/.local/state/experiments/flyer-bazibo --icc <path>/ISOcoated_v2_300_eci.icc
```

`--shot <png>` reuses a saved screen instead of shooting bazibo.nl again; `--gs <path>` picks the
Ghostscript. The screen is shot with the date set outside Kerstsfeer's window, so it has no snow.
The output folder is outside the repo; nothing goes into `web/`.

What comes out, per size (`bazibo-poster-a4-*`, `bazibo-flyer-a5-*`):

| File | What |
| --- | --- |
| `-cmyk.pdf` | for the printer: the page with 3 mm bleed on every side (A4 216 x 303 mm, A5 154 x 216 mm), TrimBox and BleedBox set, CMYK in ISO Coated v2 300% (FOGRA39) |
| `-snijtekens-cmyk.pdf` | the same with a 10 mm slug and crop marks, for a printer that asks for marks |
| `-rgb.pdf`, `-snijtekens-rgb.pdf` | the sRGB originals, for a printer that wants RGB and converts itself |
| `-preview.png` | the page with bleed at 150 dpi, to look at (from the CMYK file when there is one) |
| `checks.json` | what the build checked |

The build stops when a check fails: the page size with bleed, the three fonts there and embedded
(a Ghostscript without CMaps drops the text; this catches it), the screenshot there and 300 dpi or
more where it is placed, the QR code read back from a 600 dpi and a 75 dpi render as exactly
`https://bazibo.nl`, and nothing running into the band or off the page.

## For the printer

- Paper: poster A4 on 170 g silk (mc mat), flyer A5 on 135-170 g silk; single-sided, no finishing.
  The CMYK files are made for coated paper (FOGRA39); for uncoated paper ask the printer to convert
  the RGB files to their own profile.
- Colours: brand colours shift a little in CMYK (the purple most). The RGB files are the reference.
- The QR code is a rich dark (four inks), modules about 1.8 mm on A4 and 1.3 mm on A5, with a white
  quiet zone of more than 4 modules.
