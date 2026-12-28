# Sound credits

Recorded sounds the app ships, with where each one comes from. Only CC0 or public-domain recordings are used (never CC
BY, non-commercial or sampling licences, never a file with an unclear licence); `tests/geluiden.test.js` fails when a
file under `web/games/geluiden/sounds/` has no row here, a row has no source page or names another licence.

## Boerderijgeluiden: the animal calls

Mark on 27 Dec 2026, after testing the first, synthesised calls: "Farm sounds btw echt vreselijk. Wat zijn die
geluiden?" Since then each animal calls with a real recording ([Boerderijgeluiden](../games/geluiden.md)). All eight are
Freesound sounds under Creative Commons 0; each source page was checked for its licence on 27 Dec 2026 (the hen, the dog
and the cat on 28 Dec 2026, with every comment page and the page's remix group, which is empty for all three). The page shows
"Creative Commons 0" with the words "You can copy, modify, distribute and perform the sound, even for commercial
purposes, all without the need of asking permission to the author." and links the licence
http://creativecommons.org/publicdomain/zero/1.0/ (CC0 1.0 Universal). The file used is the page's own preview (the
"hq" MP3, 128 kbps), which Freesound serves without an account.

| Animal | File | Source | Author | Licence | Changes |
|---|---|---|---|---|---|
| koe (cow) | `web/games/geluiden/sounds/koe.mp3` | "Cow mooing in south of France (Limousin)", https://freesound.org/people/felix.blume/sounds/163727/ | felix.blume (Felix Blume) | CC0 1.0 (Freesound: "Creative Commons 0", http://creativecommons.org/publicdomain/zero/1.0/) | the first moo, 0.12-2.36 s (2.24 s); high-pass 70 Hz, low-pass 3.8 kHz (insects above it), denoise 10 dB, fade in 40 ms, out 300 ms; -16.0 LUFS |
| schaap (sheep) | `web/games/geluiden/sounds/schaap.mp3` | "sheep bleat outdoors", https://freesound.org/people/Yuval/sounds/210511/ | Yuval | CC0 1.0 (Freesound: "Creative Commons 0", http://creativecommons.org/publicdomain/zero/1.0/) | the bleat at 26.92-28.06 s (1.14 s); high-pass 150 Hz, low-pass 7 kHz, denoise 10 dB, fade in 40 ms, out 150 ms; -16.1 LUFS |
| varken (pig) | `web/games/geluiden/sounds/varken.mp3` | "A pig grunting, grumbling and falling asleep (France, Limousin)", https://freesound.org/people/felix.blume/sounds/158746/ | felix.blume (Felix Blume) | CC0 1.0 (Freesound: "Creative Commons 0", http://creativecommons.org/publicdomain/zero/1.0/) | two grunts at 8.10-9.90 s (1.80 s); high-pass 70 Hz, low-pass 6 kHz, denoise 10 dB, fade in 30 ms, out 200 ms, a soft limiter on the peaks; -16.2 LUFS |
| kip (hen) | `web/games/geluiden/sounds/kip.mp3` | "Chicken", https://freesound.org/people/D4XX/sounds/607245/ ("Recording of a hen", 6 Nov 2021; its comments only thank; its cut correlates at most 0.19 with the other hen recordings Freesound lists as similar, so not a copy of one) | D4XX | CC0 1.0 (Freesound: "Creative Commons 0", http://creativecommons.org/publicdomain/zero/1.0/) | five clucks ("tok tok"), 0.00-0.99 s, stopping before the drawn-out cackle that follows (0.99 s); high-pass 250 Hz, low-pass 7.5 kHz, denoise 10 dB, fade in 10 ms, out 35 ms; -16.2 LUFS. Since 28 Dec 2026; Mark the same day about the first hen ("Chicken clucking" by Breviceps, https://freesound.org/people/Breviceps/sounds/456803/, CC0, four clucks and a cackle): "the hen is off – sounds weird" |
| eend (duck) | `web/games/geluiden/sounds/eend.mp3` | "Duck - Chatter 1 - 96kHz.wav", https://freesound.org/people/JarredGibb/sounds/233103/ | JarredGibb (Jarred Gibb) | CC0 1.0 (Freesound: "Creative Commons 0", http://creativecommons.org/publicdomain/zero/1.0/) | five quacks at 1.45-2.74 s (1.29 s); high-pass 250 Hz, low-pass 7 kHz, denoise 20 dB, fade in 20 ms, out 150 ms, a soft limiter on the peaks; -16.1 LUFS |
| paard (horse) | `web/games/geluiden/sounds/paard.mp3` | "horse.mp3", https://freesound.org/people/3bagbrew/sounds/59569/ (recorded near Auchtermuchty, Fife, Scotland; "Horse_Whinny.wav" by foxen10, https://freesound.org/people/foxen10/sounds/149024/, is a re-upload of it, which a comment on that page says and a cross-correlation of 0.98 on this cut confirms) | 3bagbrew | CC0 1.0 (Freesound: "Creative Commons 0", http://creativecommons.org/publicdomain/zero/1.0/) | the whinny at 0.015-1.805 s (1.79 s); high-pass 150 Hz, low-pass 7.5 kHz, denoise 12 dB, fade in 40 ms, out 250 ms; -16.1 LUFS |
| hond (dog) | `web/games/geluiden/sounds/hond.mp3` | "Dog bark", https://freesound.org/people/rodrigocswm/sounds/449490/ ("My midsize dog barking. Recorded with Zoom H1.", 27 Nov 2018; its comments only thank) | rodrigocswm | CC0 1.0 (Freesound: "Creative Commons 0", http://creativecommons.org/publicdomain/zero/1.0/) | two barks ("waf waf") at 7.04-8.02 s (0.98 s); high-pass 120 Hz, low-pass 7 kHz, denoise 12 dB, fade in 10 ms, out 120 ms; -16.2 LUFS |
| kat (cat) | `web/games/geluiden/sounds/kat.mp3` | "cat meow short", https://freesound.org/people/skymary/sounds/412017/ ("a cat meowing (short)", 28 Nov 2017; its 25 comments only thank or say where it was used) | skymary | CC0 1.0 (Freesound: "Creative Commons 0", http://creativecommons.org/publicdomain/zero/1.0/) | the meow at 0.22-1.12 s (0.90 s); high-pass 200 Hz, low-pass 7.5 kHz, denoise 10 dB, fade in 30 ms, out 120 ms; -16.0 LUFS |

Every file: mono, two 2-pole high-passes at the frequency named, a 2-pole low-pass, FFmpeg's `afftdn` denoise, fades
with a quarter-sine curve, the gain to -16 LUFS integrated (EBU R128) with the true peak at most -1.5 dBTP, MP3 at
64 kbps CBR and 44.1 kHz without tags. `tools/geluiden-sounds.py` makes all eight from the previews with exactly these
settings (the same input gives the same bytes; `python3 tools/geluiden-sounds.py <folder> kip hond kat` only those).

**Checked without ears.** Model reviewers cannot hear audio, so the calls were checked by measurement and by looking at
their spectrograms, not judged by ear: per file the loudness (-16.2 to -16.0 LUFS), the true peak (-6.0 to -2.4 dBTP),
no clipped sample, no silence longer than 0.14 s inside the call, no mains hum line at 50, 60, 100 or 120 Hz, and the
shape of the animal: the cow a low harmonic stack (fundamental about 130-210 Hz) for about 2 s, the sheep a harmonic
bleat with a tremble (fundamental about 340 Hz), the pig two short low pulsed grunts, the hen five short clucks about
0.23 s apart, each a broadband onset up to 5 kHz over a core at 0.8-1.4 kHz with bands to 3.2 kHz and no sustained
harmonic (no cackle), the duck nasal quacks with their energy at 1-2.5 kHz, the horse a whinny that starts high (about
2 kHz) and falls into a trembling harmonic around 450-600 Hz, the dog two short bursts 0.5 s apart with their energy at
0.7-3 kHz (93 % of it at 300-1500 Hz), the cat one meow: a harmonic stack on a fundamental of about 800 Hz that rises
over the first 0.15 s, holds and falls with a wobble at the end.
