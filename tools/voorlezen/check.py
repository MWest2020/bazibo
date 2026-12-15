#!/usr/bin/env python3
"""Voorlezen's own voice, the check: does each clip say its sentence, at one loudness?

    python3 tools/voorlezen/check.py [--lang nl] [--sample 60] [--model small]

Without a pair of ears: every clip of web/voorlezen/<lang>/ is cut out of its pack by the index, and measured
(length per character, loudness, peak); a sample of them (seeded, so a run can be repeated) is written down by an
offline speech-to-text model (faster-whisper, MIT; the model is fetched once) and compared with the sentence, word by
word. Prints the clips that are off and a summary; exits 1 when the words are too far off (below --min-words).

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


def words(text: str, lang: str) -> list:
    t = unicodedata.normalize("NFC", text.lower())
    t = re.sub(r"[^\w\s]", " ", t)
    out = []
    for w in t.split():
        # a number written in words or digits counts the same (the speech-to-text model picks either)
        if w.isdigit() and int(w) < len(NUM[lang]):
            w = NUM[lang][int(w)]
        out.append(w)
    return out


def distance(a: list, b: list) -> int:
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        prev, d[0] = d[0], i
        for j, y in enumerate(b, 1):
            prev, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, prev + (x != y))
    return d[len(b)]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--lang", action="append")
    ap.add_argument("--sample", type=int, default=60, help="clips per language for speech-to-text (0: none)")
    ap.add_argument("--model", default="small")
    ap.add_argument("--min-words", type=float, default=0.85, help="the share of words that must be right")
    ap.add_argument("--keys", nargs="*", default=[], help="these keys too (always written down)")
    a = ap.parse_args()
    stt = None
    bad = False
    for lang in a.lang or ["nl", "en", "de"]:
        idx = json.loads((OUT / f"{lang}.json").read_text())
        packs = {}
        clips = {}
        for key, (pi, start, dur) in idx["s"].items():
            name = idx["packs"][pi]
            if name not in packs:
                packs[name], sr = sf.read(OUT / lang / f"{name}.ogg", dtype="float32")
                assert sr == 24000, sr
            x = packs[name][start * 24 : (start + dur) * 24]
            clips[key] = x
        rms = {k: 20 * np.log10(max(np.sqrt((x**2).mean()), 1e-9)) for k, x in clips.items()}
        peak = {k: 20 * np.log10(max(np.abs(x).max(), 1e-9)) for k, x in clips.items()}
        dur = {k: len(x) / 24000 for k, x in clips.items()}
        cps = {k: len(k) / dur[k] for k in clips if len(k) >= 20}
        vals = np.array(list(rms.values()))
        print(f"{lang}: {len(clips)} clips, {sum(dur.values()) / 60:.1f} min; RMS {np.median(vals):.1f} dB "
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
            err = distance(want, got)
            right += max(len(want) - err, 0)
            total += len(want)
            mark = "  " if err <= max(1, len(want) // 6) else "!!"
            if mark == "!!" or k in a.keys:
                print(f"  {mark} {k!r}\n     heard: {heard!r}")
        share = right / max(total, 1)
        print(f"{lang}: speech-to-text on {len(pick)} clips: {share:.1%} of the words right")
        if share < a.min_words:
            bad = True
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
