"""Quick look at forms: python3 -I tools/art/preview_new.py OUT.png module [module ...]

Renders idle / walk / happy / sleep (two frames each) of every form at 5x, one form per row.
Each form lives in tools/art/<name>.py exposing build(pose) and ANIMS.
"""
import importlib
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import engine  # noqa: E402
engine.DEFAULT_MARGIN = 12
from PIL import Image  # noqa: E402

out, names = sys.argv[1], sys.argv[2:]
k = 5
rows = []
for n in names:
    mod = importlib.import_module(n)
    frames = []
    for an in ("idle", "walk", "happy", "sleep"):
        fr = mod.ANIMS[an]["frames"]
        frames += [mod.build(fr[0]), mod.build(fr[min(2, len(fr) - 1)])]
    rows.append(frames)
W = max(sum(f.width * k + 6 for f in r) for r in rows)
H = sum(max(f.height for f in r) * k + 6 for r in rows)
sheet = Image.new("RGBA", (W, H), (143, 207, 106, 255))
y = 0
for r in rows:
    x = 0
    rh = max(f.height for f in r) * k
    for f in r:
        sheet.alpha_composite(f.resize((f.width * k, f.height * k), Image.NEAREST), (x, y + rh - f.height * k))
        x += f.width * k + 6
    y += rh + 6
sheet.save(out)
print("wrote", out, sheet.size)
