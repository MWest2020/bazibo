#!/usr/bin/env python3
"""Voorlezen's own voice, step 2 of 2: speak the plan (docs/reference/shell-ui.md#voorlezen).

    node tools/voorlezen/plan.mjs > /tmp/voorlezen-plan.json
    python3 tools/voorlezen/render.py /tmp/voorlezen-plan.json [--lang nl] [--models DIR] [--shard 1/2]

Speaks every pack of the plan that is not in web/voorlezen/<code>/ yet with Piper (offline; the voices in
voices.json, fetched once into --models from Hugging Face at the pinned revision and checked by sha256), and writes
web/voorlezen/<code>.json, the index the app looks sentences up in. A code is a language ("nl": its default voice) or
a language's other voice ("nl-nathalie", voices.json "alt"); --lang takes either. A pack that is already there keeps its file and
its place in the old index, or in the note render.py keeps beside the voices (--models/spans/; a pack's name is its
content); a pack no longer in the plan is removed. With --shard k/n a run speaks only every n-th pack (from the k-th)
and writes no index: run the shards at once, then once without --shard to write the index.

Each sentence: Piper at the voice's pace (lengthScale), silence trimmed at both ends, brought to one loudness
(-20 dBFS RMS, peaks at most -1 dBFS), resampled to 24 kHz; a pack is its sentences with 0.15 s between them, as Ogg
Opus at about 12 kbit/s, mono.

Needs (build machine only, never shipped): piper-tts (GPL-3.0, with espeak-ng), numpy, soundfile (libsndfile with
Opus), soxr. For example: uv venv /tmp/tts && VIRTUAL_ENV=/tmp/tts uv pip install piper-tts soundfile numpy soxr
"""
import argparse
import hashlib
import json
import os
import sys
import urllib.request
from pathlib import Path

import numpy as np
import soundfile as sf
import soxr

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "web" / "voorlezen"
VOICES = json.loads((Path(__file__).parent / "voices.json").read_text())
RATE = 24000
GAP = 0.15  # seconds of silence between two sentences in a pack (Opus spreads a little across them)
LEAD = 0.10  # silence at the start of a pack
OPUS_LEVEL = 0.98  # libsndfile's compression level for Opus: about 12 kbit/s for this speech
TARGET_RMS_DB = -20.0
PEAK_DB = -1.0


def sha256(p: Path) -> str:
    h = hashlib.sha256()
    with p.open("rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def model(v: dict, models: Path) -> Path:
    models.mkdir(parents=True, exist_ok=True)
    onnx = models / f"{v['name']}.onnx"
    for ext, want in ((".onnx", v["onnx"]), (".onnx.json", v["json"])):
        f = models / f"{v['name']}{ext}"
        if not f.exists():
            url = f"https://huggingface.co/rhasspy/piper-voices/resolve/{VOICES['revision']}/{v['path']}{ext}"
            print(f"fetching {url}", file=sys.stderr)
            urllib.request.urlretrieve(url, f)
        if sha256(f) != want:
            raise SystemExit(f"{f}: sha256 does not match voices.json")
    return onnx


def trim(x: np.ndarray, sr: int) -> np.ndarray:
    """Silence off both ends: below -40 dB of the peak, with 20 ms kept."""
    if not len(x):
        return x
    thr = np.abs(x).max() * 10 ** (-40 / 20)
    loud = np.where(np.abs(x) > thr)[0]
    if not len(loud):
        return x[:0]
    pad = int(0.02 * sr)
    return x[max(0, loud[0] - pad) : min(len(x), loud[-1] + pad)]


def level(x: np.ndarray) -> np.ndarray:
    """One loudness for every clip: RMS over the voiced part to TARGET_RMS_DB, peaks at most PEAK_DB."""
    if not len(x):
        return x
    frame = 480
    n = len(x) // frame
    if n:
        f = x[: n * frame].reshape(n, frame)
        e = np.sqrt((f**2).mean(axis=1))
        voiced = f[e > e.max() * 0.1]
        rms = np.sqrt((voiced**2).mean()) if len(voiced) else np.sqrt((x**2).mean())
    else:
        rms = np.sqrt((x**2).mean())
    g = 10 ** (TARGET_RMS_DB / 20) / max(rms, 1e-6)
    peak = np.abs(x).max() * g
    if peak > 10 ** (PEAK_DB / 20):
        g *= 10 ** (PEAK_DB / 20) / peak
    return (x * g).astype(np.float32)


def swap_phonemes(voice, swaps: dict):
    """A voice's sound swaps (voices.json "phonemes", e.g. Nathalie's {"ɲ": "nʲ"}): espeak-ng's phoneme replaced by one
    the voice says well, in every word, before the voice gets it. A voice fixed without retraining it."""
    if not swaps:
        return voice
    orig = voice.phonemize
    # each phoneme is one symbol of the voice's map: a swap to "nʲ" is the two symbols n and ʲ
    voice.phonemize = lambda text: [[q for p in s for q in (list(swaps[p]) if p in swaps else [p])] for s in orig(text)]
    return voice


def speak(voice, cfg, text: str) -> np.ndarray:
    parts = []
    sr = voice.config.sample_rate
    for chunk in voice.synthesize(text, cfg):
        a = trim(chunk.audio_float_array.astype(np.float32), sr)
        if len(a):
            if parts:
                parts.append(np.zeros(int(0.12 * sr), np.float32))
            parts.append(a)
    if not parts:
        raise SystemExit(f"no audio for {text!r}")
    x = np.concatenate(parts)
    return level(soxr.resample(x, sr, RATE).astype(np.float32))


def render_lang(lang: str, plan: dict, models: Path, shard=None):
    """One clip code (a language, or a language's other voice: "nl-nathalie") of the plan."""
    from piper_tts import PiperVoice  # imported here: only the build machine has it
    from piper_tts.config import SynthesisConfig

    d = OUT / lang
    d.mkdir(parents=True, exist_ok=True)
    old_path = OUT / f"{lang}.json"
    old = json.loads(old_path.read_text()) if old_path.exists() else {"packs": [], "s": {}}
    # what the old index says about each pack it kept: name -> [(key, start, dur)]
    old_items = {}
    for key, (pi, start, dur) in old.get("s", {}).items():
        old_items.setdefault(old["packs"][pi], []).append((key, start, dur))

    spans_dir = models / "spans" / lang
    spans_dir.mkdir(parents=True, exist_ok=True)
    voice = None
    cfg = None
    packs = []
    s = {}
    made = 0
    for i, p in enumerate(plan["packs"]):
        name = p["id"]
        f = d / f"{name}.ogg"
        keys = [it["key"] for it in p["items"]]
        note = spans_dir / f"{name}.json"
        kept = old_items.get(name) or (json.loads(note.read_text()) if note.exists() else None)
        if shard and i % shard[1] != shard[0] - 1:
            continue
        if f.exists() and kept and sorted(k for k, _, _ in kept) == sorted(keys):
            if shard:
                continue
            pi = len(packs)
            packs.append(name)
            for key, start, dur in kept:
                s[key] = [pi, start, dur]
            continue
        if voice is None:
            voice = swap_phonemes(PiperVoice.load(str(model(plan["voice"], models))), plan["voice"].get("phonemes"))
            cfg = SynthesisConfig(length_scale=plan["voice"]["lengthScale"], normalize_audio=False)
        audio = [np.zeros(int(LEAD * RATE), np.float32)]
        at = len(audio[0])
        spans = []
        for it in p["items"]:
            x = speak(voice, cfg, it["say"])
            spans.append((it["key"], at, len(x)))
            audio += [x, np.zeros(int(GAP * RATE), np.float32)]
            at += len(x) + int(GAP * RATE)
        sf.write(f, np.concatenate(audio), RATE, format="OGG", subtype="OPUS", compression_level=OPUS_LEVEL)
        pi = len(packs)
        packs.append(name)
        # whole milliseconds: the start rounded down, the length up (a clip never loses its last sound)
        ms = [[key, start * 1000 // RATE, -(-n * 1000 // RATE)] for key, start, n in spans]
        note.write_text(json.dumps(ms, ensure_ascii=False))
        for key, start, dur in ms:
            s[key] = [pi, start, dur]
        made += 1
        print(f"{lang} {name}: {len(spans)} sentences, {f.stat().st_size // 1024} KB", file=sys.stderr)
    if shard:
        print(f"{lang} shard {shard[0]}/{shard[1]}: {made} packs made", file=sys.stderr)
        return None
    keep = {f"{n}.ogg" for n in packs}
    for f in d.glob("*.ogg"):
        if f.name not in keep:
            f.unlink()
    index = {"v": 1, "lang": plan.get("lang", lang), "voice": plan["voice"]["name"], "packs": packs, "s": dict(sorted(s.items())), "t": plan["t"]}
    old_path.write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")) + "\n")
    size = sum(f.stat().st_size for f in d.glob("*.ogg"))
    print(f"{lang}: {made} packs made, {len(packs)} in all, {size / 1e6:.1f} MB", file=sys.stderr)
    return index


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("plan")
    ap.add_argument("--lang", action="append", help="only these languages (default: all in the plan)")
    ap.add_argument("--models", default=os.path.expanduser("~/.cache/bazibo-voorlezen"), help="where the voices are kept")
    ap.add_argument("--shard", help="k/n: only every n-th pack from the k-th, no index")
    a = ap.parse_args()
    shard = tuple(int(x) for x in a.shard.split("/")) if a.shard else None
    plan = json.loads(Path(a.plan).read_text())
    if plan.get("revision") != VOICES["revision"]:
        raise SystemExit("the plan was made with other voices.json: run plan.mjs again")
    for lang in a.lang or list(plan["langs"]):
        render_lang(lang, plan["langs"][lang], Path(a.models), shard)


if __name__ == "__main__":
    main()
