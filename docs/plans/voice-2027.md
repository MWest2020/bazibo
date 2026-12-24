# Voice 2027: a guiding voice through the games (plan for January and February)

A plan, nothing built for players. It follows Mark's mail of 22 Dec 2026, after a parent asked for read-aloud:

> "We zijn bezig met spraak, alleen dit klinkt redelijk robotisch en we hebben niemand om het in te spreken (nog). De
> planning staat voor januari/februari. Die mag je ook verder uitwerken. Ik hoorde dat de uitleg wel vaak is, maar geen
> begeleidende stem door het spel (dit helpt mensen met een beperking en kids)."

The same parent asked for letters and numbers spoken when tapped, and two care settings are interested: Ipse de
Bruggen (day care for people with an intellectual disability, who asked for Voorlezen on 15 Dec 2026) and Home Marjorie
(adults with Huntington's disease or acquired brain injury).

What this round delivers: this page; a bake-off of 20 Dutch lines in 9 Piper voices and variants plus Chatterbox on six of them, scored by
[`tools/voorlezen/check.py`](../../tools/voorlezen/check.py) and kept for listening on the build machine
(`~/.local/state/experiments/voice-bakeoff/`, not in the repo); and `check.py --dir`, which scores loose clips the
same way it scores the app's packs, with the scorer's bugs for signs, ranges and numbers fixed
([below](#the-check-itself)).

## Where we are

- **Voorlezen** is built and on acceptance only (flag `'voorlezen'`, `'test'`;
  [shell-ui](../reference/shell-ui.md#voorlezen)). It reads a how-to card, a play screen's instruction line and a menu's
  explanation when a speaker is tapped, and by itself only Blikjes spuiten's kind answer. Everything else is silent:
  "no spoken voice" is a hard rule with Voorlezen as its one exception ([hard rules](../reference/hard-rules.md)).
- **The voice** is Piper, pre-rendered offline: `en_GB-cori-high`, `de_DE-thorsten-medium` and, in Dutch since 23 Dec
  2026 (on acceptance), `nl_NL-pim-medium` with the text rules and the pronunciation list, and the Flemish
  `nl_BE-nathalie-medium` as a choice in Settings › Voorlezen › Stem (Mark: "Pim denk ik voor nu beter", Nathalie "als
  optie"); Ronnie before. Per language about 4,680 clips, 142 minutes of speech in Dutch, 11.5 to 13 MB of Ogg Opus a
  voice. Pim passes the gate (88.8% on 200 sentences), Nathalie is just under it (83.9%).
- **The quality gate failed in Dutch** at the go-live of 22 Dec 2026 (golive33): the re-rendered Dutch packs scored
  78.9% of the words right on 656 clips (the bar is 85%), so production kept the packs of 541d8da. English scored
  91.0%, German passed. That 656-clip sample was mostly the keys that had changed, and 1,567 of the 4,662 Dutch clips are
  one or two words (a picture's name, a choice), which a speech-to-text model hears badly without context. The 79% is
  therefore partly the sample and partly the scorer ([below](#the-check-itself)), but not only: the bake-off shows real
  slips in Ronnie's Dutch ("kwart" heard as "kort", "oranje" as "oor hier", "lantaarnpaal" and "kangoeroe" garbled).
- **Mark's verdict**: "redelijk robotisch". The children disliked the robot voice in November 2026 (Letters' voice was
  removed, #28). So the voice must get better before it guides anyone through a game.

## 1. What a guiding voice means

Four moments, each its own choice for a grown-up:

| Moment | What it says | Today |
| --- | --- | --- |
| **Instructions at the start** | the how-to card, read as it opens; the play screen's instruction line when it changes ("Leg spoor naar station 3") | built (on tap; "Aan, en meteen voorlezen" reads the card as it opens) |
| **A prompt when idle** | after a quiet spell without a tap, one calm line that repeats the task or points at the help that is already on screen ("Weet je het niet? Kijk naar het oranje rondje.") | new |
| **Feedback on right and wrong** | a kind line after a try: right ("Goed zo!"), not yet ("Bijna! Probeer het nog een keer.", and, where the game shows why, the why: "Daar staat een hekje.") | only Blikjes spuiten's answer |
| **Spoken on tap** | a letter, number, word or picture the child taps is named ("de b", "zeventien", "brievenbus") | new |

What never changes: the parental gate, an offer, a price and Settings are never read; nothing in Papegaai; no voice
says "fout" or anything a calm game would not show (the "never wrong" rule holds for speech too); a prompt never
hurries ("snel", a countdown) and never comes back on a loop.

### Per game type

| Type (home group) | Start | Idle prompt | Right / not yet | On tap |
| --- | --- | --- | --- | --- |
| **Leren** (Letters, Klok, Kangoeroe, Tafels, Winkeltje, Afval, Kaart, Planeten...) | how-to card, the round's question ("Waar ligt Utrecht?", "Hoe laat is het?") | the question again, then the hint the game already gives | the game's own status line ("Goed zo! Het is kwart over drie."), the right answer after a second miss where the game shows it | letters by name and sound, numbers, words, a clock's time, a coin's value, a province |
| **Boekenplank** (Verhalen, Dierenweetjes, Zo zit dat) | the page or card, read whole | none (reading is the child's pace) | none | a word on the page |
| **Puzzels** (Treintje, Woordzoeker, Zweedse puzzel, Picturedoku, Verstoppertje, Legpuzzel...) | how-to card, the instruction line | the instruction line, or where the way back is (the orange ring, the glowing undo) | the game's why-lines ("Daar ligt al spoor.") and the win | a found word in Woordzoeker, the animal to find in Verstoppertje |
| **Bordspellen** (Vier, Dammen, Schaken, Ludo, Ganzenbord, Kwartet...) | the menu's explanation, whose turn it is | "Jij bent aan de beurt." once | the status line (a capture, a king, who won), never a judgement of a move | the dice count, Kwartet's asked card |
| **Creatief** (Tekenen, Kleurplaten, Piano, Aankleden, Papegaai...) | the how-to card | none (free play has no task) | none | a colour's name in the palette, a piano key's note; never in Papegaai |
| **Actie** (Bubbels, Slangetje, Blokkenregen, Beweegdisco) | the how-to card | none | Slangetje: the number or letter just eaten ("zeven"); Beweegdisco: the move's name | none |

The work per game is small where the game already writes a status line (most do: `PLAY_LINES`), because the voice reads
what the screen already says. A game with no line to read gets nothing new spoken, which keeps captions and speech
equal ([accessibility](#accessibility)).

### Settings

Settings › Voor ouders › Voorlezen (behind `askParent`, as today) becomes:

- **Stem**: Uit (the default) · Alleen als je tikt (today's Aan) · Uitleg vanzelf (today's "Aan, en meteen voorlezen")
  · Begeleiding (all four moments).
- **Wat de stem zegt** (only with Begeleiding, each on by default): Uitleg · Hulp als het stil is · Goed en bijna · Tik
  om te horen. A care home that wants only tap-to-hear for letters picks that one.
- **Hulp als het stil is na**: 15 s · 30 s (default) · 60 s. Once per question or screen, never twice in a row without a
  tap in between.
- **Tempo**: Gewoon · Langzaam. Langzaam is a second render of the same voice (Piper's `lengthScale` about 1.35 instead
  of 1.1), not a faster or slower playback (that changes the pitch). Dutch first; about 12 MB more in Dutch.
- **Per profile**: Bazibo has no profiles (one save per device, no accounts, a hard rule in spirit), and the voice
  choice is kept per device and never transferred (`settings.readAloud`). Per-profile would mean adding profiles to the
  save and to Voortgang overzetten. Proposal: keep it per device; a care home that shares one tablet sets it for the
  group, and switching is two taps behind the gate. Profiles are a separate question for Mark (below).

The choice stays in `settings.readAloud` (new fields, `version` and a `migrate()` step), this device only.

## 2. The voice: options and the bake-off

### The options

| Option | Licence (commercial use in an app) | Offline / private | Verdict |
| --- | --- | --- | --- |
| **Piper, other Dutch voices** (rhasspy/piper-voices: pim, alex, ronnie, nathalie, rdh, flemishguy, mls) | pim, alex, ronnie, rdh, flemishguy: CC0 datasets; nathalie: CC0 dataset fine-tuned from Hi-Fi TTS reader 92 (CC BY 4.0, credit needed); mls: Multilingual LibriSpeech, CC BY 4.0 (credit needed). The Piper program is GPL-3.0 but runs only on the build machine; the audio it makes is ours. | pre-rendered, nothing at run time | **yes**, cheapest step |
| **Better text for Piper** (numbers, ranges, letters, signs, full stops, a pronunciation list) | our own code | build machine | **yes**, for any voice |
| **Chatterbox Multilingual** (Resemble AI, 0.5B, 23 languages with Dutch) | MIT (code and weights); every clip carries Resemble's inaudible Perth watermark | pre-rendered on the CPU after one model download | tried on 6 lines: runs on and adds words; not proposed |
| **Parler-TTS Mini Multilingual v1.1** (Hugging Face; Dutch from MLS) | Apache-2.0 | pre-rendered on the CPU | not run (memory on the build machine); a later round |
| **OuteTTS 1.0 0.6B** | Apache-2.0, Dutch listed; needs a speaker reference | pre-rendered | not tried (no Dutch default speaker; a later round) |
| MMS-TTS (Meta), XTTS-v2 (Coqui), F5-TTS, Llama-OuteTTS 1B, Fish/OpenAudio | CC BY-NC, Coqui CPML, CC BY-NC-SA: **non-commercial** | | **excluded** |
| Kokoro, Qwen3-TTS, CosyVoice, Zonos | Apache-2.0 | | no Dutch |
| Cloud voices (Google, Azure, ElevenLabs...) | | every line would leave the device, and with it when a child plays | **excluded** (zero tracking) |
| **The device's own voice** (Web Speech) | the device's | `localService` voices only (as today) | fallback only: iOS has good Dutch voices on the device; a computer's Chrome and Android's WebView have none to offer (Android's system voice is not wired into the WebView; a native plugin would break "native additions are only Capacitor..." and is not proposed) |
| **A human voice** | a recording contract that buys every use in the app, with the speaker's written consent; no cloning of the voice into a model unless the speaker agrees to that separately | recorded files, like the packs | **the goal for the core lines**, when someone can record ([below](#a-human-voice-later)) |

### The bake-off

20 Dutch lines that cover the four moments: instructions (Treintje, Woordzoeker, the age choice "3-5 jaar"), idle
prompts, right and not yet, the times-table answer, numbers ("17", "kwart over drie", "2 euro en 35 cent"), letters ("de
letter g", "a tot z") and hard words ("lantaarnpaal", "kangoeroe op de getallenlijn", "bolletje met stekels"). Every
voice went through the app's own chain (render.py's trim and loudness, 24 kHz, Ogg Opus at the packs' 12 kbit/s and
back), so what was scored is what a child would hear. Each Piper voice at `lengthScale` 1.1; "nu" is today's text
(`spokenText`), every other row the normalised text of the prototype in the bake-off folder (`norm.py`: ranges as "tot",
numbers and signs written out, a letter by its name, a full stop at the end). Scored by `check.py --dir` with Whisper
small (the gate's model): the share of words right, and the share of letters right with the spaces taken out (a hint
for words glued together or split up).

| Voice | Licence | Words right (20 lines) | Sentences of 3+ words | Letters right (no spaces) | Lines with a miss |
| --- | --- | --- | --- | --- | --- |
| **Pim** (`nl_NL-pim-medium`), normalised | CC0 | **91.8%** | 93.0% | 97.4% | 6 of 20 |
| Nathalie (`nl_BE-nathalie-medium`, Flemish) | CC0 + CC BY 4.0 base | 90.4% | 90.9% | 96.9% | 8 of 20 |
| Pim, today's text | CC0 | 89.0% | 90.2% | 95.6% | 8 of 20 |
| Pim, Langzaam (`lengthScale` 1.35) | CC0 | 89.0% | 90.9% | 95.4% | 8 of 20 |
| Flemishguy (`nl_BE-flemishguy-medium`) | CC0 | 88.4% | 89.5% | 94.3% | 11 of 20 |
| Ronnie (`nl_NL-ronnie-medium`, today's voice), normalised | CC0 | 87.0% | 88.8% | 92.9% | 11 of 20 |
| rdh (`nl_BE-rdh-medium`) | CC0 | 84.2% | 85.3% | 91.5% | 12 of 20 |
| **Ronnie, today's text (what ships today)** | CC0 | 83.6% | 85.3% | 92.0% | 13 of 20 |
| Alex (`nl_NL-alex-medium`) | CC0 | 80.8% | 81.1% | 89.2% | 14 of 20 |
| MLS speakers 5809 and 7432 (`nl_NL-mls-medium`) | CC BY 4.0 | 24.0%, 21.2% | | | 19 and 20 of 20 |
| Chatterbox Multilingual, its built-in voice (6 of the 20 lines: 01, 05, 07, 09, 13, 20) | MIT | (6 lines) 64.3%; Pim on the same 6: 100% | | 75.0% | 5 of 6 |
| Parler-TTS Mini Multilingual | Apache-2.0 | not run (the shared build machine ran out of memory with both neural models loaded) | | | |

Caveats: 20 lines are about 130 words, so one word is close to 1%; a difference of 3 points is within the noise. The
scorer is a speech-to-text model, not a child: it says whether the words come across, not whether the voice is warm.
Mark's ears decide that ([the gate](#the-quality-gate)).

### What the bake-off says

- **Pim is the best Dutch Piper voice**, and with either text the only one with no miss on the six lines that carry
  the four moments.
  Same training recipe as Ronnie (fine-tuned from the CC0 Flemish rdh base), the same file size (63 MB, build machine
  only), the same licence (CC0): switching is one entry in `tools/voorlezen/voices.json` and a full render.
- **The text rules help every voice** by about 3 points (Ronnie 83.6% to 87.0%, Pim 89.0% to 91.8%): within the noise of
  20 lines, but in the same direction for both, and the misses they remove are real ("3-5 jaar" was heard as "3, 5 jaar" with today's text).
- **Langzaam costs little**: Pim at 1.35 still scores 89.0%.
- **What every voice gets wrong**: "Tuut tuut" (an onomatopoeia), "lantaarnpaal", "kangoeroe", "a tot z" (letters
  alone) and the lone "17" (no context for the scorer). Those are the pronunciation list and the human listen.
- Nathalie scores close to Pim but is Flemish; for Dutch children in the Netherlands Pim fits better. The MLS voice is
  unusable with today's Piper (garbled; possibly a phoneme-set mismatch of that older model, not pursued).
- Even the best Piper voice still sounds like a computer: the score says the words come across, not that "redelijk
  robotisch" is solved. **Chatterbox** (not yet judged by ear) made things up: "Goed zo! Dat is de
  goede." came out as "Goed zo, dat is de goede, dat is de goede, I am", the egel line got a sentence that is not in
  it, and "kwart over drie" was unclear. That is the known weakness of this kind of model (it writes speech word by
  word and can run on), and with a child listening alone it is the worst kind of mistake. It also took about 8 minutes
  per line on the shared four-core build machine (a full Dutch render: weeks). Not proposed; at most worth a second look
  on a GPU for the few hundred core lines, with every clip listened to.

### Round 2: every other Dutch voice (23 Dec 2026)

Mark, 23 Dec 2026: "Nathalie is geweldig, maar ik vrees dat Nederlanders haar niet leuk vinden. ... Kunnen we haar als
optie doen? En zijn er nog meer stemmen in het Nederlands? Een vrouwenstem? Ronnie en Pim twijfel ik. Pim denk ik voor
nu beter." So: every Dutch voice (nl_NL and nl_BE) that runs offline on the build machine and may be used in an app
that is sold, a woman's voice above all; the licence read at the source each time. The same 20 lines and 8 more
(oranje, kangoeroe, lantaarnpaal, lone letters), through the app's chain, with the text rules and the pronunciation
list ([below](#pronunciation)); scored by `check.py --dir` with Whisper small. The clips, the scripts and the
listening page `stemmentest2.html` are in the bake-off folder (`r2/`, `r2-*/`), not in the repo.

| Voice | Who | Licence (commercial use) | Words right, 28 lines | The 20 of round 1 | What goes wrong (Whisper's ears) |
| --- | --- | --- | --- | --- | --- |
| **Nathalie** (`nl_BE-nathalie-medium`), list and sound swap | woman, Flemish | CC0 recordings, base model on CC BY 4.0 Hi-Fi TTS (credit), model MIT | **87.1%** | 92.5% | a soft Flemish t heard as d ("Dik op", "Deke"), "treintje" as "rentje", "probeer het" as "proberen" |
| **Pim** (`nl_NL-pim-medium`), list | man, Dutch | CC0, model MIT | 85.3% | 90.4% | lone letters ("bee." as "Wee"), "kangoeroe" alone, "lantaarnpaal" alone |
| Nathalie, without list or swap | woman, Flemish | as above | 85.3% | 90.4% | "oranje" as "orame" |
| Ronnie (`nl_NL-ronnie-medium`, on acceptance until this change) | man, Dutch | CC0, MIT | 84.7% | 89.0% | "kwart" as "kort", "goed zo" as "goed show" |
| Pocket TTS with Nathalie's clip | woman, Flemish | weights CC BY 4.0 (Kyutai), code MIT, sherpa-onnx Apache-2.0; clip CC0 | 84.0% | 87.7% | drops a first word ("Bijna!", "Nee,"), "tik" as "zik" |
| Pim, without list | man, Dutch | CC0, MIT | 82.2% | 86.3% | "oranje" alone as "Oh, reinde" |
| Pocket TTS with Kyutai's Dutch clip (CML-TTS 11290) | man, Dutch | weights CC BY 4.0, clip CC BY 4.0 | 81.0% | 86.3% | as above |
| Nathalie x_low (`nl_BE-nathalie-x_low`, from scratch, 16 kHz) | woman, Flemish | CC0, MIT | 80.4% | 86.3% | duller sound, more slips |
| Flemishguy (`nl_BE-flemishguy-medium`) | man, Flemish | CC0, MIT | 80.4% | 84.2% | as round 1 |
| pmk (Mimic 3 `nl/pmk_low`) | man, Dutch | CC0 voice (Mimic 3 itself AGPL, build machine only) | 79.8% | 84.9% | low quality, robotic |
| rdh (`nl_BE-rdh-medium`) | man, Flemish | CC0, MIT | 79.1% | 82.9% | as round 1 |
| rdh x_low | man, Flemish | CC0, MIT | 76.1% | 80.8% | |
| Alex (`nl_NL-alex-medium`) | man, Dutch | CC0, MIT | 76.1% | 79.5% | as round 1 |
| CSS10 (Coqui VITS `nl/css10/vits`) | man, Dutch | model BSD-3-Clause, LibriVox recordings public domain | 68.1% | 73.3% | letters for sounds, garbled words |
| MLS speaker 1666 (`nl_NL-mls-medium`) | woman, Dutch | CC BY 4.0 | 20.9% | 22.6% | babble |

All of them in the whole app, rendered and gated (200 sentences of three words or more, `check.py`, seeded): **Pim 88.8%**
(passes; 4,684 clips, 12.8 MB of packs), **Nathalie 83.9%** (just under; 11.5 MB). Nathalie is in the app as the
choice Mark asked for, not as a default; her misses are mostly the soft t a speech-to-text model trained on Dutch from
the Netherlands hears as a d.

What is not in the table, and why:

- **Non-commercial, so out**: OpenVoiceOS / Phoonnx `dii` (the only other Dutch woman's voice, Piper format, nl_NL) and
  `miro` (CC BY-NC-ND 4.0; the sherpa-onnx copies CC BY-NC-SA 4.0), gradium `phonon-40m-nl` (CC BY-NC 4.0), Meta's
  MMS `nld` (CC BY-NC 4.0), Coqui XTTS-v2 (CPML) and YourTTS (CC BY-NC-ND 4.0).
- **No licence, so out until their makers give one**: `brantje/piper-nl-fenna-medium` (a Piper voice named Fenna, its
  dataset gone) and `Rikels/piper-dutch` "anna" (a Piper voice from a LibriVox reading of Afke's Tiental); a few Dutch
  VITS uploads with an empty model card.
- **No Dutch**: Kokoro, MeloTTS, Bark, Kitten, Supertonic, OpenVoice's base voices.
- **Too big for this host**: Parler-TTS Mini Multilingual (Apache-2.0, has Dutch; about 3.5 GB in memory, over the
  3 GB cap a run gets here). Chatterbox: round 1 (runs on, adds words).
- **MLS (Piper `nl_NL-mls-medium`, 52 speakers, CC BY 4.0) is unusable**: 6 of its speakers and the older
  `mls_5809-low` all came out as babble ("1,5,7,7,16"), whatever the text; the phonemes are right, the model is not.
- **Pocket TTS** (Kyutai, 100M, CC BY 4.0 weights, Dutch since 2026) copies a voice from a short clip. It needs a
  clip of a voice whose owner agreed to that: Kyutai's own Dutch clip is a man (CML-TTS speaker 11290), and the only
  Dutch woman's voice with that consent we have is Nathalie's dataset (recorded for a TTS voice, CC0). None of Kyutai's 228
  donated voices (CC0, given for TTS) is Dutch. It runs about 5 times slower than
  Piper here (a full render: most of a night) and, like Chatterbox, can drop a word at the start ("Bijna!", "Nee,").

What it says:

- **No Dutch (nl_NL) woman's voice passes**: there is none with a licence for a sold app, but for Nathalie's
  voice copied into Pocket TTS (84.0%, below the bar, and still Nathalie's Flemish voice). Nathalie herself is the
  only woman's voice in Piper's Dutch, and the best scorer of round 2.
- **Pim stays the advice**: on the 20 lines of round 1 90.4% (91.8% then; one take each, within the noise), every one
  of the six lines of the four moments right, and 88.8% on 200 sentences of the whole app (the gate is 85%).
- **The pronunciation list works** where Whisper can tell: Nathalie's "oranje" (line 06) is right only with it, and
  Pim with it scores 85.3% against 82.2% without on the 28 lines; alone, "oranje" went from 0 of 6 takes heard right to 6 of 6.
- **Lone letters and lone hard words stay hard** for every voice (the 8 new lines: 24% to 53%): Whisper hears "bee."
  as "Wee", "kangoeroe" alone as "Gaan vroeg". For them a human listen counts, as the gate says.

### Pronunciation

Mark, 23 Dec 2026: "Wel kloppen sommige woorden niet, zoals oranje, daar zegt ze oramme." Two fixes, both without
retraining a voice, both in the render pipeline (built, `tools/voorlezen/`):

- **The pronunciation list** `lexicon.json`: per language, and per voice by its name (that wins), a word and what the
  voice is given instead, Piper phonemes in `[[ ]]` (espeak-ng IPA, the stress mark before the stressed vowel) or a
  respelling. Whole words, any case (`plan.mjs` `withLexicon`). It goes into the sentence's `say`, so it is part of the
  pack's name: changing a word re-renders only the packs whose sentences have it. First entries: "oranje"
  `[[oːrˈɑnʲə]]` (espeak-ng stresses "o" and writes the nj as ɲ), "kangoeroe" `[[kˈɑŋɣurˌu]]` (espeak-ng drops the g),
  "lantaarnpaal" as its spoken variant "lantarenpaal" (in Van Dale too; the phonemes `[[lɑntˈaːrnpaːl]]` came out as "Lantuinpaal"), "tuut" `[[tˈyːt]]` (espeak-ng said "tu"; after: "Tuut, tuut"), "gft" and "pmd" spelled out.
- **A voice's sound swaps** (`voices.json` `phonemes`): one sound replaced in every word before the voice gets it
  (`render.py` `swap_phonemes`). Nathalie was fine-tuned from an English base voice and says espeak-ng's ɲ as an m:
  "oranje" became "oramme", and so would "Spanje" or "franje". Her swap is ɲ → nʲ (the soft n of "treintje").

Before and after, heard by Whisper small (the gate's model); one take each, and Piper varies a little from take to
take, so a single line is a hint, not proof:

| Voice | Text | Before | After |
| --- | --- | --- | --- |
| Nathalie | "Kijk naar het oranje rondje." | "Kijk naar het orame rondje." (3 of 3 takes, rounds 1 and 2) | "Kijk naar het oranje rondje." in 2 to 3 of 6 takes, the rest close ("ooran hier", "oranier") |
| Nathalie | "Oranje." | "Ora, ne?" | "Oranje" |
| Pim | "Oranje." (alone, as a colour's name), 6 takes | 0 of 6 ("Oh, reinde.") | 6 of 6 "Oranje." |
| Pim | "De lantaarnpaal.", 6 takes | "De long-time pal" (6 of 6) | "De Landtarenpaal." 3 of 6 (as "lantarenpaal"), else still "long time pal" |
| Nathalie | "De lantaarnpaal.", 6 takes | "De Landarmpaal" (6 of 6) | "De Landtarenpaal" (5 of 6) |
| Pim | "Tuut tuut! Daar gaat het treintje." | "Toot toot. Daar gaat het treintje." | "Tuut, tuut, daar gaat het treintje." |

Listen: `stemmentest2.html` in the bake-off folder, "Oranje: voor en na" at the top.

### Improving the Piper pipeline

In order of payoff:

1. **The text** (`spokenText` in `web/js/voorlezen-clips.js`, the keys unchanged): ranges ("3-5 jaar" as "3 tot 5
   jaar"; today Piper says "drie, vijf"), numbers written out (a counted "1" as "één"), letters by their Dutch name ("de
   letter gee"), a full stop after a fragment (Piper's tune falls at a full stop), the signs as today. Prototype:
   `norm.py` in the bake-off folder.
2. **A pronunciation list**: a small table of words Piper gets wrong, given to Piper as phonemes (`[[ ... ]]`, Piper
   1.3 and later) or as a respelling. It grows from the check's misses.
3. **Best of three**: render each clip three times (Piper's noise settings vary the take), keep the take the check hears
   best. A full render is one to three hours on four cores; three takes only for the clips that miss.
4. **The voice itself**: switch Dutch to the best scorer of the bake-off, after Mark listens.
5. **Langzaam** as a second render.

Sentence splitting is fine as it is (`sentences()`; the app and plan.mjs split the same way), and the packs' size and
loudness are fine (RMS -22 dB, 5%..95% within 2 dB).

### The check itself

`check.py` compared what Whisper heard with the sentence's key and counted some right readings as wrong. Fixed in
this PR, for packs and loose clips alike:

- a sign was dropped from the key but spoken ("3 × 4 is 12" is said "3 keer 4 is 12"): one word wrong on every
  times-table line; now a sign between numbers is its word;
- a range "3-5" said rightly as "3 tot 5" counted "tot" as wrong; now a range is "tot" / "to" / "bis";
- in Dutch, numbers above 12 ("zeventien", "vierenzestig") counted wrong when Whisper wrote them as words; now every
  number up to 999 is compared as a word, and "één" as "een".

Still to do (milestone V1): compare with the plan's `say` text rather than the key (a key has lost its hyphens and
signs), report one- and two-word clips apart (Whisper needs context; for them a human listen weighs more), and a second
opinion from a larger Whisper model for the clips the small one misses.

### A human voice later

The script, counted from `tools/voorlezen/plan.mjs` (every string a game can show, minus aria labels and the offer
lines):

| Language | Clips | of which numbers and signs | one or two words | Words | Speech |
| --- | --- | --- | --- | --- | --- |
| Dutch | 4,662 | 205 | 1,567 | 21,622 | about 136 min |
| English | 4,654 | 205 | 1,467 | 22,097 | about 131 min |
| German | 4,680 | 205 | 1,582 | 21,352 | about 148 min |

The guiding voice adds about 300 to 500 lines per language (idle prompts, right and not yet per game type, letters by
name and sound, words on tap that are not strings yet). A whole language is 8 to 12 studio hours for one speaker (short
items take longer than their length) and 2 to 3 days of editing, and every new string after that needs the same
speaker again. So the human voice is proposed for **the core**: the guiding lines, letters, numbers 0 to 200 and the
feedback, about 800 clips and 20 minutes per language, with Piper for the long tail. Who records is open (Mark: "we
hebben niemand om het in te spreken (nog)").

## 3. January and February

| # | Milestone | What | Effort | When |
| --- | --- | --- | --- | --- |
| V0 | This plan | the plan, the bake-off, `check.py --dir` and its fixes | done | 22-23 Dec |
| V1 | A better Dutch voice | done on acceptance 23 Dec 2026: the text rules (`nlSpoken`), the pronunciation list and sound swaps, Pim, Nathalie as a choice, a full Dutch render, the gate (Pim 88.8%). Still to do: best of three, check against `say`, the list grown from the gate's misses (eekhoorn, Beiaard, Gelbe Tonne) | 1-2 days left | week 1-2 of January |
| V2 | Tap to hear | letters (name and sound), numbers and words spoken on tap in Letters, Egeltje, Slangetje, Woordzoeker, Kangoeroe, Tafels, Klok, Winkeltje; the new Settings (Stem, Wat de stem zegt, Tempo); flag `'begeleiding'` `'test'` | 4 days | week 2-3 |
| V3 | Guidance | idle prompts and right / not yet through one shell call (`shell.guide`), per game type as in the table above, a smoke part per type; Langzaam rendered | 5 days | week 3-5 |
| V4 | Field test | on the acceptance site, on the care homes' own tablets: Ipse de Bruggen and Home Marjorie, one session each with a staff member, Begeleiding on, Langzaam tried | 2 sessions + 1 day of fixes | February week 1-2 |
| V5 | Live | Mark's listen and "live"; the packs into the next store version (the apps leave `web/voorlezen/` out until then) | 1 day + a store release | February week 3-4 |
| H | Human core voice (parallel, optional) | a speaker, a contract, the 800-line script, a recording day, editing, the same check | depends on a speaker | when someone is found |

**The field test** asks staff, not clients, and records nothing: no audio, no video, no names, no counts in the app.
Questions for staff: does the voice say the right thing at the right moment, is it understood (by the client, as the
staff member sees it), is the idle prompt too early, too late or annoying, is Langzaam better, does anyone want a voice
off that is on. Huntington's and acquired brain injury mean slower processing and, for some, trouble with speech in
noise: Langzaam and a longer idle time (60 s) are the settings to try there. For Ipse's clients: Uitleg vanzelf plus
Tik om te horen is the likely sweet spot. A short form (paper or a mail) after the session; Mark decides what changes.

### Accessibility

- **Captions stay**: the voice reads only what is on screen; nothing is voice-only. Where the game shows a line, the
  voice may read it; where it shows nothing, the voice says nothing.
- **No autoplay surprises**: nothing speaks until a grown-up picks a Stem behind the gate. With Begeleiding the first
  line comes after the child's tap that opened the game (iOS needs that tap anyway). An idle prompt comes once, never
  over another voice, never while a card is open, and stops on the next tap.
- **Stops cleanly**: on leaving, a new screen, a language change, the background, `pagehide` (as today).
- **Sound follows the sound setting**, the voice under its own switch; a screen reader user keeps Stem on Uit or Alleen
  als je tikt (two voices at once do not help; the Settings page says so).
- **Calm**: prompts never hurry, feedback is never "fout"; the friends' rule (never sad or cross) holds for the voice's
  words.

### The quality gate

Per language, before a flag goes `true`:

1. `check.py`: at least **85% of the words right** on a seeded sample of 200 sentences of three words or more, and on
   every guiding line (the prompts and feedback, all of them); letters right (spaces out) reported beside it; no clip
   silent or at an odd pace.
2. **A human listen**: Mark (for Dutch, a staff member of the field test too) listens to 30 fixed clips (the bake-off's
   20 and ten guiding lines) and 30 at random from the render, and says yes. The clips for that listen are put in one
   folder with a page to play them.
3. One- and two-word clips: listened to in a sample of 50, since the speech-to-text score means little for them.

## Gaps

1. The bake-off scores one take per line with one Whisper model; no listening test by people yet.
2. Device voices could not be heard here (no phone on the build machine); iOS's Dutch voices are known to be good,
   Android's WebView has none.
3. The 79% of golive33 was not re-scored with the fixed check (656 clips take long on the shared build machine); V1 does
   that with the new render.
4. Chatterbox ran on six lines only and Parler not at all (CPU time and memory on the shared build machine). A full
   render of 4,662 clips with either would take weeks there (Chatterbox: about 8 minutes per line); if at all, they
   pay only for the core lines on a GPU.
5. French, Spanish, Czech, Swedish and Turkish have no own voice (the device's voice reads); not in this plan.
6. No Dutch (nl_NL) woman's voice exists offline with a licence for a sold app (round 2). Kyutai's 228 donated
   voices (CC0, given for TTS) hold no Dutch one (Whisper's language guess on each). The ways left: asking the makers
   of the unlicensed Piper voices "fenna" and "anna" for a licence, a Dutch woman who donates her voice for Pocket TTS,
   or a recording of our own (the human voice, H).
7. Nathalie scores 83.9% in the whole app, under the 85% bar; she is a choice, never the default.
8. Nathalie's base model was trained on CC BY 4.0 recordings (Hi-Fi TTS, credited in CREDITS.md); AGENTS.md's hard
   rule names "CC0 or public-domain voices" for Voorlezen. Before `'voorlezen'` goes live with her: the credit also in
   the app (on the Voorlezen screen; Over Bazibo holds only Mark's words) and on the privacy pages, as AGENTS.md asks
   for CC BY, or her left out (#536). Done on 23 Dec 2026 (Mark's "top"): the credit under the voice choice
   (`voorlezen.credit`) and in the privacy pages' Voorlezen part; AGENTS.md names the CC BY exception.
9. Ronnie's packs are gone from the Dutch folder; Ronnie stays in the history and can come back by voices.json and a
   render (about an hour on a quiet build machine).

## Questions for Mark

1. **The voice**: Pim on acceptance since 23 Dec 2026 (your "Pim denk ik voor nu beter"), Nathalie as a choice. Default:
   Pim stays; you listen on acceptance and to `stemmentest2.html` before anything goes live.
2. **The hard rule**: the guiding voice goes beyond today's Voorlezen exception (prompts when idle, feedback, tap to
   hear). OK to build it behind `'begeleiding'` (`'test'`, acceptance only)? Default: yes, as your mail of 22 Dec asks;
   nothing live without your "live".
3. **Profiles**: keep the voice setting per device? Default: per device, no profiles.
4. **Human voice**: someone to record the core lines (about 20 minutes per language)? Default: Piper until there is
   someone.
5. **The field test**: may we contact Ipse de Bruggen and Home Marjorie for a session in February, through you?
   Default: you make the contact, we prepare the acceptance link and the form.
