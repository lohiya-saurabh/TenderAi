"""Speak one sentence with Kokoro (Apache 2.0, runs locally): kokoro_tts.py VOICE SPEED TEXT OUT.wav

Model files (kokoro-v1.0.onnx, voices-v1.0.bin from the kokoro-onnx v1.0 release) are read from
KOKORO_DIR, default ~/.cache/tenderpulse-video/kokoro. Run through uv, see scripts/media.mjs.
"""

import os
import sys
from pathlib import Path

import soundfile as sf
from kokoro_onnx import Kokoro

voice, speed, text, out = sys.argv[1], float(sys.argv[2]), sys.argv[3], sys.argv[4]
models = Path(
    os.environ.get("KOKORO_DIR", Path.home() / ".cache/tenderpulse-video/kokoro")
)
kokoro = Kokoro(str(models / "kokoro-v1.0.onnx"), str(models / "voices-v1.0.bin"))
samples, rate = kokoro.create(text, voice=voice, speed=speed, lang="en-us")
sf.write(out, samples, rate)
