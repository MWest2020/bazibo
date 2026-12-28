#!/usr/bin/env python3
"""Make Boerderijgeluiden's eight animal calls (web/games/geluiden/sounds/*.mp3) from their CC0 recordings.

The sources, authors and licences are in docs/reference/sound-credits.md. Put each source's Freesound preview
(the "hq" MP3 named there) in one folder as <sound id>.mp3, then:

    python3 tools/geluiden-sounds.py <folder>            # FFMPEG=/path/to/ffmpeg if it is not on PATH
    python3 tools/geluiden-sounds.py <folder> kip hond   # only these animals (their sources only)

Per animal: the cut below, two 2-pole high-passes and a low-pass, a light FFT denoise (afftdn), a short fade in and
out, then the gain that brings it to -16 LUFS integrated with the true peak at most -1.5 dBTP (a soft limiter only
where the peaks would pass it), encoded as mono MP3, 64 kbps CBR, 44.1 kHz, without tags (bit-exact, so the same input
gives the same bytes). Prints the measured loudness and peak of every file.
"""
import os
import re
import subprocess
import sys
import tempfile

FF = os.environ.get("FFMPEG", "ffmpeg")
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "web", "games", "geluiden", "sounds")
TARGET, TP_MAX = -16.0, -1.5
# animal: (Freesound id, start s, end s, high-pass Hz, low-pass Hz, denoise dB, fade in s, fade out s)
PLAN = {
    "koe": ("163727", 0.12, 2.36, 70, 3800, 10, 0.04, 0.30),
    "schaap": ("210511", 26.92, 28.06, 150, 7000, 10, 0.04, 0.15),
    "varken": ("158746", 8.10, 9.90, 70, 6000, 10, 0.03, 0.20),
    "kip": ("607245", 0.0, 0.99, 250, 7500, 10, 0.01, 0.035),
    "eend": ("233103", 1.45, 2.74, 250, 7000, 20, 0.02, 0.15),
    "paard": ("59569", 0.015, 1.805, 150, 7500, 12, 0.04, 0.25),
    "hond": ("449490", 7.04, 8.02, 120, 7000, 12, 0.01, 0.12),
    "kat": ("412017", 0.22, 1.12, 200, 7500, 10, 0.03, 0.12),
}


def ff(*args):
    return subprocess.run([FF, "-hide_banner", "-nostats", *args], capture_output=True, text=True, check=False)


def measure(path):
    err = ff("-i", path, "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-").stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", err)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", err)[-1])


def make(src_dir, animal, tmp):
    sid, a, b, hp, lp, nr, fade_in, fade_out = PLAN[animal]
    dur = b - a
    chain = (
        f"highpass=f={hp}:poles=2,highpass=f={hp}:poles=2,lowpass=f={lp}:poles=2,afftdn=nr={nr}:nf=-45:tn=1,"
        f"afade=t=in:st=0:d={fade_in}:curve=qsin,afade=t=out:st={dur - fade_out:.3f}:d={fade_out}:curve=qsin"
    )
    r = ff("-y", "-ss", f"{a}", "-t", f"{dur:.3f}", "-i", os.path.join(src_dir, f"{sid}.mp3"), "-ac", "1", "-ar", "44100",
           "-af", chain, "-c:a", "pcm_f32le", tmp)
    if r.returncode:
        sys.exit(r.stderr)
    lufs, tp = measure(tmp)
    gain = TARGET - lufs
    final = os.path.join(OUT, f"{animal}.mp3")
    for _ in range(6):
        limit = ""
        if tp + gain > TP_MAX - 0.5:
            limit = f",alimiter=limit={10 ** ((TP_MAX - 1.0) / 20):.4f}:level=false:attack=2:release=40:asc=1"
        r = ff("-y", "-i", tmp, "-af", f"volume={gain:.2f}dB{limit}", "-ac", "1", "-ar", "44100", "-c:a", "libmp3lame",
               "-b:a", "64k", "-write_xing", "1", "-map_metadata", "-1", "-id3v2_version", "0", "-write_id3v1", "0",
               "-fflags", "+bitexact", "-flags:a", "+bitexact", final)
        if r.returncode:
            sys.exit(r.stderr)
        got, peak = measure(final)
        if peak <= TP_MAX and abs(got - TARGET) <= 0.2:
            break
        gain += TARGET - got
        if peak > TP_MAX:
            gain -= (peak - TP_MAX) * 0.5
    print(f"{animal}: {got} LUFS, true peak {peak} dBTP, {os.path.getsize(final)} bytes")


if __name__ == "__main__":
    if len(sys.argv) < 2 or any(a not in PLAN for a in sys.argv[2:]):
        sys.exit(__doc__)
    fd, tmp = tempfile.mkstemp(suffix=".wav")
    os.close(fd)
    try:
        for name in sys.argv[2:] or PLAN:
            make(sys.argv[1], name, tmp)
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)
