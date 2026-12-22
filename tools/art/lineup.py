"""Evolution line-up sheet: assets/concepts/evolutions.png.  Run: python3 -I tools/art/lineup.py"""
import importlib
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import engine  # noqa: E402
engine.DEFAULT_MARGIN = 12
from PIL import Image, ImageDraw  # noqa: E402

OUT = Path(__file__).resolve().parents[2] / "assets" / "concepts" / "evolutions.png"
LINES = [["borkchoy", "barkale", "howlettuce"], ["salamber", "magmander", "calderander"], ["krambit", "krambrine", "krambarnacle"],
         ["fuzzap", "voltram", "tempestram"], ["dotlet", "stagarab", "titanthorn"], ["chirpuff", "gustrel", "zephyrion"]]
k, pad = 5, 14
cell = 80 * k
sheet = Image.new("RGBA", (3 * cell + 4 * pad, len(LINES) * (cell + 16) + 4 * pad), (143, 207, 106, 255))
d = ImageDraw.Draw(sheet)
for r, line in enumerate(LINES):
    for c, n in enumerate(line):
        im = importlib.import_module(n).build()
        big = im.resize((im.width * k, im.height * k), Image.NEAREST)
        x = pad + c * (cell + pad) + (cell - big.width) // 2
        y = pad + r * (cell + 16 + pad) + (cell - big.height)
        sheet.alpha_composite(big, (x, y))
        d.text((pad + c * (cell + pad) + 2, pad + r * (cell + 16 + pad) + cell + 2), f"{n}  ({im.width}px)", fill=(20, 20, 40, 255))
sheet.save(OUT)
print("wrote", OUT)
