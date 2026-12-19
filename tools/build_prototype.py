"""Inline animation + layout metadata into prototype/data.js (works from file://).

Run after tools/art/animate.py and tools/art/daycare.py:  python3 -I tools/build_prototype.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
data = {
    "anims": json.loads((ROOT / "assets/anim/anims.json").read_text()),
    "layout": json.loads((ROOT / "assets/env/layout.json").read_text()),
}
(ROOT / "prototype").mkdir(exist_ok=True)
(ROOT / "prototype/data.js").write_text("window.DATA = " + json.dumps(data) + ";\n")
print("wrote prototype/data.js")
