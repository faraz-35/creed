"""Render locally with Phonon (ptts), numpy and ffmpeg. Run from the repo root."""
import json
import re
import subprocess
import time
from multiprocessing import Pool
from pathlib import Path

import numpy as np
import ptts

ROOT = Path("public/books/zarathustra")
VOICE = "Preston"


def segments(paragraphs):
    for i, p in enumerate(paragraphs):
        text = re.sub("<[^>]+>", "", p["html"].replace("<br>", " "))
        if re.fullmatch(r"\d+\.", text):
            continue
        for match in re.finditer(r'[^.!?]+[.!?]*[”’"]*', text):
            start, end = match.span()
            while start < end:
                stop = end
                if end - start > 240:
                    window = text[start+100:start+240]
                    split = max(window.rfind(c) for c in ";:,—")
                    stop = start + 101 + (split if split >= 0 else window.rfind(" "))
                raw = text[start:stop]
                line = raw.strip()
                if re.search(r"\w", line):
                    offset = start + len(raw) - len(raw.lstrip())
                    spoken = re.sub(r"\b[A-Z]{2,}\b", lambda m: m[0].lower(), line)
                    spoken = re.sub(r"[,;:]?—+", ", ", spoken).strip(" ,")
                    yield i, offset, len(line), spoken
                start = stop


def initialize():
    global model
    ptts.set_num_threads(2)
    model = ptts.TTS(lang="en", device="cpu", voice=VOICE, temperature=.26)


def render(path):
    mp3 = ROOT / "audio" / (path.stem + ".mp3")
    timings = mp3.with_suffix(".timing.json")
    if timings.exists() and mp3.exists() and json.loads(timings.read_text())["voice"] == VOICE:
        return path.stem, "cached"
    rate = model.sample_rate
    pcm = bytearray()
    cues = []
    for i, offset, length, line in segments(json.loads(path.read_text())["paragraphs"]):
        for seed in [1234, 5762, 8713]:
            audio = model.synth(line, seed=seed)
            duration = len(audio) / rate
            if max(.19, len(line)/28) < duration < 2.8 + len(line)/6 and np.max(abs(audio)) > .015:
                break
        else:
            print("Review", path.stem, i, duration, line, flush=True)
        assert len(audio) and np.isfinite(audio).all() and np.max(abs(audio)) > .001
        if cues:
            gap = .39 if cues[-1][1] != i else .19
            pcm.extend(bytes(round(gap * rate) * 2))
        cues.append([round(len(pcm)*500/rate), i, offset, length])
        pcm.extend((np.clip(audio, -1, 1)*32767).astype("<i2").tobytes())
    tmp = mp3.with_suffix(".tmp.mp3")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "s16le", "-ar", str(rate),
                    "-ac", "1", "-i", "-", "-af", "loudnorm=I=-18:TP=-2:LRA=10",
                    "-ar", "24000", "-b:a", "48k", str(tmp)], input=pcm, check=True)
    tmp.replace(mp3)
    timings.write_text(json.dumps(dict(voice=VOICE, cues=cues), separators=(",", ":")) + "\n")
    return path.stem, len(cues), round(len(pcm)/2/rate)


if __name__ == "__main__":
    paths = sorted((ROOT/"chapters").glob("*.json"), key=lambda p: json.loads(p.read_text())["order"])
    start = time.monotonic()
    with Pool(4, initializer=initialize) as pool:
        for count, info in enumerate(pool.imap_unordered(render, paths), 1):
            print(count, round(time.monotonic()-start), *info, flush=True)
