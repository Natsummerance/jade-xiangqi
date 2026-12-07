"""Verify a complete, locally produced cast without accessing reference audio."""
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2] / "web"
CAST = ROOT / "public" / "audio" / "private"
CHAPTERS = json.loads((ROOT / "src/chronicles/zh.json").read_text())
NARRATORS = ("ink", "bell", "jade", "rain", "rouge", "dawn")


def check(name, reading):
    path = CAST / (name + ".mp3")
    raw = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries",
        "stream=codec_name,codec_type,sample_rate,duration", "-of", "json", str(path),
    ])
    streams = json.loads(raw)["streams"]
    if len(streams) != 1 or streams[0]["codec_name"] != "mp3":
        raise ValueError(f"Expected a single MP3 track in {name}")
    duration = float(streams[0]["duration"])
    low, high = (2, 120) if reading else (0.22, 4)
    if not low < duration < high:
        raise ValueError(f"{name} duration {duration:.2f}s")
    result = subprocess.run([
        "ffmpeg", "-hide_banner", "-nostats", "-xerror", "-i", str(path),
        "-af", "silencedetect=noise=-42dB:d=2,volumedetect", "-f", "null", "-",
    ], capture_output=True, text=True, check=True)
    peak = re.search(r"max_volume: ([-0-9.]+) dB", result.stderr)
    if not peak or not -30 < float(peak.group(1)) < 0:
        raise ValueError(f"{name} silent or clipping")
    if "silence_start:" in result.stderr:
        raise ValueError(f"{name} has a gap of at least two seconds")
    return duration


def main():
    if not CAST.is_dir():
        raise SystemExit("No local voice pack installed. See docs/audio.md.")
    lines = [
        f"{side}{role}{kind}"
        for side in "rb" for role in "KABNRCP" for kind in ("", "-capture")
    ] + ["rK-fall", "bK-fall"]
    for voice in NARRATORS:
        speech = sum(check(f"cast/{voice}/{line}", False) for line in lines)
        print(f"{voice:6} {len(lines)} game clips ({speech:.1f}s)")
        recordings = [
            f"history/{voice}/{edition}{chapter['id']}"
            for edition in ("", "text") for chapter in CHAPTERS
        ]
        total = sum(check(key, True) for key in recordings)
        print(f"{voice:6} {len(recordings)} readings ({total:.1f}s)")


if __name__ == "__main__":
    main()
