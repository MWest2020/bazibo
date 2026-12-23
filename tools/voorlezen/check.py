#!/usr/bin/env python3
"""Voorlezen's own voice, the check: does each clip say its sentence, at one loudness?

    python3 tools/voorlezen/check.py [--lang nl] [--lang nl-nathalie] [--sample 60] [--model small]
    python3 tools/voorlezen/check.py --dir DIR --lines lines.tsv --lang nl [--json out.json]

Without a pair of ears: every clip of web/voorlezen/<lang>/ is cut out of its pack by the index, and measured
(length per character, loudness, peak); a sample of them (seeded, so a run can be repeated) is written down by an
offline speech-to-text model (faster-whisper, MIT; the model is fetched once) and compared with the sentence, word by
word. Prints the clips that are off and a summary; exits 1 when the words are too far off (below --min-words).

With --dir it checks loose clips instead, for a voice that is not in the app yet (docs/plans/voice-2027.md, the
bake-off): DIR/<id>.wav for every row of --lines (a TSV with the columns id and text, a header first), the same
words-right score, and beside it the letters right with the spaces taken out (a word glued together or split up,
"getallenlijn" written as "getallen lijn", costs a word but not a letter: a hint, never the gate).

Needs (build machine only): numpy, soundfile, soxr, faster-whisper.
"""
import argparse
import json
import random
import re
import sys
import unicodedata
from pathlib import Path

import numpy as np
import soundfile as sf
import soxr

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "web" / "voorlezen"

NUM = {
    "nl": "nul een twee drie vier vijf zes zeven acht negen tien elf twaalf".split(),
    "en": "zero one two three four five six seven eight nine ten eleven twelve".split(),
    "de": "null eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf".split(),
}
NL_TEENS = "dertien veertien vijftien zestien zeventien achttien negentien".split()
NL_TENS = "_ tien twintig dertig veertig vijftig zestig zeventig tachtig negentig".split()


def nl_number(n: int) -> str:
    """A Dutch number up to 999 in words, as one word ("vierenzestig", "honderdtwaalf"), the way it is written."""
    if n < 13:
        return NUM["nl"][n]
    if n < 20:
        return NL_TEENS[n - 13]
    if n < 100:
        t, u = divmod(n, 10)
        if not u:
            return NL_TENS[t]
        return f"{NUM['nl'][u]}{'ën' if u in (2, 3) else 'en'}{NL_TENS[t]}"
    h, r = divmod(n, 100)
    return ("honderd" if h == 1 else NUM["nl"][h] + "honderd") + (nl_number(r) if r else "")


SIGNS = {
    "nl": {"×": "keer", "·": "keer", "=": "is", "+": "plus", "−": "min"},
    "en": {"×": "times", "·": "times", "=": "is", "+": "plus", "−": "minus"},
    "de": {"×": "mal", "·": "mal", "=": "ist", "+": "plus", "−": "minus"},
}
RANGE = {"nl": "tot", "en": "to", "de": "bis"}


def words(text: str, lang: str) -> list:
    t = unicodedata.normalize("NFC", text.lower())
    # what a right reading says: a sign as its word (the app speaks "3 × 4" as "3 keer 4"), a range "3-5" as "3 tot 5"
    t = re.sub(r"(\d)\s*[-–]\s*(?=\d)", rf"\1 {RANGE[lang]} ", t)
    for sign, word in SIGNS[lang].items():
        t = re.sub(rf"(?<=[\d}}])\s*{re.escape(sign)}\s*(?=[\d{{])", f" {word} ", t)
    t = re.sub(r"[^\w\s]", " ", t)
    out = []
    for w in t.split():
        # a number written in words or digits counts the same (the speech-to-text model picks either); Dutch writes
        # every number up to 999 as one word, so there both sides go to words
        if lang == "nl" and w == "één":
            w = "een"
        elif w.isdigit() and lang == "nl" and int(w) < 1000:
            w = nl_number(int(w))
        elif w.isdigit() and int(w) < len(NUM[lang]):
            w = NUM[lang][int(w)]
        out.append(w)
    return out


NL_LETTER_NAMES = dict(a="aa", b="bee", c="cee", d="dee", e="ee", f="ef", g="gee", h="haa", i="ie", j="jee", k="kaa",
                       l="el", m="em", n="en", o="oo", p="pee", q="kuu", r="er", s="es", t="tee", u="uu", v="vee",
                       w="wee", x="iks", y="ypsilon", z="zet")


def letters_as_names(want: list, got: list, lang: str) -> list:
    """A letter on its own said by its name is said right: where the sentence has a lone letter ("a tot z") and the
    speech-to-text model wrote its Dutch name ("aa tot zet", "ah"), the name counts as the letter."""
    if lang != "nl":
        return got
    names = {NL_LETTER_NAMES[w]: w for w in want if len(w) == 1 and w in NL_LETTER_NAMES}
    names.update({"ah": "a"} if "a" in want else {})
    return [names.get(g, g) for g in got]


def distance(a: list, b: list) -> int:
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        prev, d[0] = d[0], i
        for j, y in enumerate(b, 1):
            prev, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, prev + (x != y))
    return d[len(b)]


def check_dir(a) -> bool:
    """--dir: loose clips, one per row of --lines; prints each and the summary, True when below --min-words."""
    from faster_whisper import WhisperModel

    lang = (a.lang or ["nl"])[0]
    rows = [l.split("\t") for l in Path(a.lines).read_text().strip().splitlines()[1:]]
    head = Path(a.lines).read_text().splitlines()[0].split("\t")
    i_id, i_text = head.index("id"), head.index("text")
    stt = WhisperModel(a.model, device="cpu", compute_type="int8")
    right = total = c_right = c_total = 0
    res = []
    for r in rows:
        key, text = r[i_id], r[i_text]
        x, sr = sf.read(Path(a.dir) / f"{key}.wav", dtype="float32")
        if x.ndim > 1:
            x = x.mean(axis=1)
        segs, _ = stt.transcribe(soxr.resample(x, sr, 16000).astype(np.float32), language=lang, beam_size=5)
        heard = " ".join(s.text.strip() for s in segs)
        want, got = words(text, lang), words(heard, lang)
        got = letters_as_names(want, got, lang)
        err = distance(want, got)
        cw, cg = list("".join(want)), list("".join(got))
        cerr = distance(cw, cg)
        right += max(len(want) - err, 0)
        total += len(want)
        c_right += max(len(cw) - cerr, 0)
        c_total += len(cw)
        res.append({"id": key, "text": text, "heard": heard, "words": len(want), "wrong": err,
                    "seconds": round(len(x) / sr, 2)})
        mark = "  " if err == 0 else "!!"
        print(f"  {mark} {key} {text!r}\n     heard: {heard!r}")
    share, cshare = right / max(total, 1), c_right / max(c_total, 1)
    print(f"{a.dir}: speech-to-text on {len(rows)} clips: {share:.1%} of the words right "
          f"({cshare:.1%} of the letters, spaces taken out)")
    if a.json:
        Path(a.json).write_text(json.dumps({"dir": str(a.dir), "model": a.model, "words": round(share, 4),
                                            "letters": round(cshare, 4), "clips": res}, ensure_ascii=False, indent=1))
    return share < a.min_words


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--dir", help="check loose clips DIR/<id>.wav instead of the packs (needs --lines)")
    ap.add_argument("--lines", help="with --dir: a TSV with the columns id and text")
    ap.add_argument("--json", help="with --dir: write the results here")
    ap.add_argument("--lang", action="append")
    ap.add_argument("--sample", type=int, default=60, help="clips per language for speech-to-text (0: none)")
    ap.add_argument("--model", default="small")
    ap.add_argument("--min-words", type=float, default=0.85, help="the share of words that must be right")
    ap.add_argument("--keys", nargs="*", default=[], help="these keys too (always written down)")
    a = ap.parse_args()
    if a.dir:
        if not a.lines:
            ap.error("--dir needs --lines")
        sys.exit(1 if check_dir(a) else 0)
    stt = None
    bad = False
    for code in a.lang or ["nl", "en", "de"]:
        # a code is a language ("nl", its default voice) or a language's other voice ("nl-nathalie")
        lang = code.split("-")[0]
        idx = json.loads((OUT / f"{code}.json").read_text())
        packs = {}
        clips = {}
        for key, (pi, start, dur) in idx["s"].items():
            name = idx["packs"][pi]
            if name not in packs:
                packs[name], sr = sf.read(OUT / code / f"{name}.ogg", dtype="float32")
                assert sr == 24000, sr
            x = packs[name][start * 24 : (start + dur) * 24]
            clips[key] = x
        rms = {k: 20 * np.log10(max(np.sqrt((x**2).mean()), 1e-9)) for k, x in clips.items()}
        peak = {k: 20 * np.log10(max(np.abs(x).max(), 1e-9)) for k, x in clips.items()}
        dur = {k: len(x) / 24000 for k, x in clips.items()}
        cps = {k: len(k) / dur[k] for k in clips if len(k) >= 20}
        vals = np.array(list(rms.values()))
        print(f"{code}: {len(clips)} clips, {sum(dur.values()) / 60:.1f} min; RMS {np.median(vals):.1f} dB "
              f"(5%..95%: {np.percentile(vals, 5):.1f}..{np.percentile(vals, 95):.1f}); peak max {max(peak.values()):.1f} dB; "
              f"chars/s median {np.median(list(cps.values())):.1f}")
        for k in clips:
            if dur[k] < 0.15 or peak[k] < -30:
                print(f"  silent or empty? {k!r}: {dur[k]:.2f} s, peak {peak[k]:.1f} dB")
                bad = True
            elif k in cps and not (5 <= cps[k] <= 30):
                print(f"  odd pace {k!r}: {cps[k]:.1f} chars/s")
        if not a.sample and not a.keys:
            continue
        if stt is None:
            from faster_whisper import WhisperModel

            stt = WhisperModel(a.model, device="cpu", compute_type="int8")
        rnd = random.Random(f"voorlezen-{lang}")
        long = sorted(k for k in clips if len(k.split()) >= 3)
        pick = rnd.sample(long, min(a.sample, len(long))) + [k for k in a.keys if k in clips]
        right = total = 0
        for k in pick:
            # faster-whisper takes an array as 16 kHz
            segs, _ = stt.transcribe(soxr.resample(clips[k], 24000, 16000).astype(np.float32), language=lang, beam_size=5)
            heard = " ".join(s.text.strip() for s in segs)
            want, got = words(k, lang), words(heard, lang)
            got = letters_as_names(want, got, lang)
            err = distance(want, got)
            right += max(len(want) - err, 0)
            total += len(want)
            mark = "  " if err <= max(1, len(want) // 6) else "!!"
            if mark == "!!" or k in a.keys:
                print(f"  {mark} {k!r}\n     heard: {heard!r}")
        share = right / max(total, 1)
        print(f"{code}: speech-to-text on {len(pick)} clips: {share:.1%} of the words right")
        if share < a.min_words:
            bad = True
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
