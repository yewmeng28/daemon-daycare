"""Generate the PWA icons from the Borkchoy sprite: python3 -I tools/make_icons.py -> public/icons/*.png"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
sheet = Image.open(ROOT / "assets/anim/borkchoy_idle.png").convert("RGBA")
frame = sheet.crop((0, 0, 48, 48))
frame = frame.crop(frame.getbbox())          # trim the transparent margin
out = ROOT / "public/icons"
out.mkdir(parents=True, exist_ok=True)


def icon(size: int, fill: float, name: str, round_corners: bool) -> None:
    bg = Image.new("RGBA", (size, size), (143, 211, 106, 255))
    k = max(1, int(size * fill) // max(frame.size))
    sprite = frame.resize((frame.width * k, frame.height * k), Image.NEAREST)
    bg.alpha_composite(sprite, ((size - sprite.width) // 2, (size - sprite.height) // 2))
    if round_corners:
        mask = Image.new("L", (size, size), 0)
        from PIL import ImageDraw
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, size - 1, size - 1), size // 6, fill=255)
        bg.putalpha(mask)
    bg.save(out / name)
    print("wrote", name)


icon(192, 0.7, "icon-192.png", True)
icon(512, 0.7, "icon-512.png", True)
icon(512, 0.5, "icon-maskable-512.png", False)   # full-bleed, sprite inside the safe zone
icon(180, 0.7, "apple-touch-icon.png", False)
