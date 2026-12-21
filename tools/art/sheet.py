"""Build all starter sprites and a preview sheet.  Run: python3 -I tools/art/sheet.py"""
import importlib
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import engine  # noqa: E402
engine.DEFAULT_MARGIN = 12
from PIL import Image, ImageDraw  # noqa: E402

OUT = Path(__file__).resolve().parents[2] / "assets" / "concepts"
NAMES = ["borkchoy", "salamber", "krambit"]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    sprites = {}
    for n in NAMES:
        try:
            sprites[n] = importlib.import_module(n).build()
        except ModuleNotFoundError:
            pass
    k, pad = 10, 24
    cw = max(s.width for s in sprites.values()) * k
    ch = max(s.height for s in sprites.values()) * k
    W = len(sprites) * cw + (len(sprites) + 1) * pad
    H = ch + 3 * pad + 60
    sheet = Image.new("RGBA", (W, H), (143, 207, 106, 255))
    d = ImageDraw.Draw(sheet)
    for ty in range(0, H, 32):
        for tx in range(0, W, 32):
            if (tx // 32 + ty // 32) % 2:
                d.rectangle([tx, ty, tx + 31, ty + 31], fill=(134, 197, 98, 255))
    for i, (n, im) in enumerate(sprites.items()):
        x = pad + i * (cw + pad)
        big = im.resize((im.width * k, im.height * k), Image.NEAREST)
        sheet.alpha_composite(big, (x + (cw - big.width) // 2, pad))
        sheet.alpha_composite(im, (x + cw // 2 - im.width // 2, pad + ch + pad))
        im.save(OUT / f"{n}.png")
        big.save(OUT / f"{n}_preview.png")
    sheet.save(OUT / "starters_sheet.png")
    print(list(sprites))


main()
