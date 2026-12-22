"""Render every starter animation.

Outputs (assets/anim/):
  <name>_<anim>.png    horizontal spritesheet, 48x48 frames
  <name>_<anim>.gif    8x preview on grass
  anims.json           frame counts + fps (consumed by the prototype)
  contact_sheet.png    every frame of every animation, for review
Run: python3 -I tools/art/animate.py
"""
import importlib
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import engine  # noqa: E402
engine.DEFAULT_MARGIN = 12
from PIL import Image, ImageDraw  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "assets" / "anim"
NAMES = ["borkchoy", "barkale", "howlettuce", "salamber", "magmander", "calderander", "krambit", "krambrine", "krambarnacle",
         "fuzzap", "voltram", "tempestram", "dotlet", "stagarab", "titanthorn", "chirpuff", "gustrel", "zephyrion"]
GRASS = (143, 207, 106, 255)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    meta, rows = {}, []
    for n in NAMES:
        mod = importlib.import_module(n)
        meta[n] = {}
        for an, spec in mod.ANIMS.items():
            frames = [mod.build(p) for p in spec["frames"]]
            w, h = frames[0].size
            sheet = Image.new("RGBA", (w * len(frames), h), (0, 0, 0, 0))
            for i, f in enumerate(frames):
                sheet.paste(f, (i * w, 0))
            sheet.save(OUT / f"{n}_{an}.png")
            k = 8
            gif = []
            for f in frames:
                bg = Image.new("RGBA", (w, h), GRASS)
                bg.alpha_composite(f)
                gif.append(bg.resize((w * k, h * k), Image.NEAREST).convert("P", palette=Image.ADAPTIVE))
            gif[0].save(OUT / f"{n}_{an}.gif", save_all=True, append_images=gif[1:],
                        duration=int(1000 / spec["fps"]), loop=0)
            meta[n][an] = dict(frames=len(frames), fps=spec["fps"], size=[w, h])
            rows.append((f"{n}/{an}", frames))
    (OUT / "anims.json").write_text(json.dumps(meta, indent=2))

    # contact sheet (3x scale)
    k, pad = 3, 6
    maxn = max(len(f) for _, f in rows)
    C = 96
    W = maxn * (C * k + pad) + pad
    H = len(rows) * (C * k + pad) + pad
    cs = Image.new("RGBA", (W, H), GRASS)
    d = ImageDraw.Draw(cs)
    for r, (label, frames) in enumerate(rows):
        for i, f in enumerate(frames):
            cs.alpha_composite(f.resize((f.width * k, f.height * k), Image.NEAREST), (pad + i * (C * k + pad), pad + r * (C * k + pad) + (C - f.height) * k))
        d.text((pad + 2, pad + r * (C * k + pad) + 2), label, fill=(20, 20, 40, 255))
    cs.save(OUT / "contact_sheet.png")
    print({n: list(v) for n, v in meta.items()})


main()
