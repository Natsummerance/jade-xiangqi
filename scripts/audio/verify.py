"""Check the delivered soundtrack without loading a model. Requires FFmpeg."""
from array import array
from math import isfinite
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[2] / "web" / "public" / "audio"
MUSIC = [f"bgm-{n}" for n in range(1, 4)]
CUES = "move select capture flip shuffle undo check win".split()
LINES = [
    f"voice/{side}{kind}{suffix}"
    for side in "rb" for kind in "KABNRCP" for suffix in ("", "-capture")
]


def measure(name):
    samples = array("f")
    samples.frombytes(subprocess.check_output([
        "ffmpeg", "-v", "error", "-xerror", "-i", str(ROOT / f"{name}.mp3"),
        "-ar", "44100", "-ac", "2", "-f", "f32le", "-",
    ]))
    if sys.byteorder == "big":
        samples.byteswap()
    length = len(samples) / 88200
    peak = max(map(abs, samples), default=0.0)
    if not all(map(isfinite, samples)) or not 0.02 < peak < 1.0:
        raise ValueError(f"{name} invalid sample or peak {peak}")
    low, high = (60, 100) if name in MUSIC else (0.09, 5)
    if not low < length < high:
        raise ValueError(f"{name} unexpected length {length}s")
    print(f"{name:22s} {length:6.2f}s   peak {peak:.3f}")
    return length


if __name__ == "__main__":
    music = sum(map(measure, MUSIC))
    for item in CUES + LINES:
        measure(item)
    print(f"{len(MUSIC)} tracks ({music:.2f}s), {len(CUES)} cues, {len(LINES)} lines")
