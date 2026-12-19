"""Pixel-art UI kit: icons (16/24 px) and 9-slice panels/buttons.

Outputs (assets/ui/): icon_*.png, panel_*.png (24x24, slice 8), btn_*.png
Run: python3 -I tools/art/ui.py
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from PIL import Image  # noqa: E402

from engine import Scene, ell, leaf, box, roof, minus, ramp_w, mix, rgb  # noqa: E402

OUT = Path(__file__).resolve().parents[2] / "assets" / "ui"
INK = "#2a1d2e"


# ------------------------------------------------------------------ icons
def i_home():
    s = Scene(24, 24)
    s.add(box(5, 11, 19, 21, 1.5), ramp_w("#f6e6c4"))
    s.add(roof(2, 4, 22, 13, 5), ramp_w("#d4573f"))
    s.add(box(10, 14, 14, 21, 1), ramp_w("#7a4a30"))
    s.add(box(6, 13, 9, 17, 1), "#bfe6f5")
    s.add(box(15, 13, 18, 17, 1), "#bfe6f5")
    return s.finish()


def i_paw():
    s = Scene(24, 24)
    c = "#e2a45a"
    s.add(ell(12, 16, 6.5, 5.2), ramp_w(c))
    for x, y, r in [(5, 10, 2.4), (9.5, 5.5, 2.5), (14.5, 5.5, 2.5), (19, 10, 2.4)]:
        s.add(ell(x, y, r, r * 1.25), ramp_w(c))
    return s.finish()


def i_clip():
    s = Scene(24, 24)
    s.add(box(4, 4, 20, 22, 1.5), ramp_w("#fff4dc"))
    s.add(box(4, 4, 20, 9, 1.5), ramp_w("#e8745e"))
    s.add(box(9, 2, 15, 6, 1), ramp_w("#8a8f9a"))
    for y in (12, 15, 18):
        s.rect(7, y, 16, y, "#b9a58a")
    s.dots([(7, 18), (8, 18)], "#4fae3f")
    return s.finish()


def i_egg():
    s = Scene(24, 24)
    s.add(ell(12, 13, 7, 9.2), ramp_w("#f6e9c4"))
    s.dots([(9, 10), (10, 10), (13, 16), (14, 16), (14, 17), (9, 17), (15, 11), (16, 11)], "#58b4a0")
    s.dots([(11, 13), (12, 13)], "#f08a9a")
    return s.finish()


def i_bag():
    s = Scene(24, 24)
    s.add(minus(ell(12, 9, 5.5, 6), ell(12, 9.5, 3.4, 4)), ramp_w("#8a5a3a"))
    s.add(box(5, 10, 19, 22, 2), ramp_w("#e2b374"))
    s.dots([(11, 15), (12, 15), (11, 16), (12, 16)], "#d4573f")
    s.rect(7, 12, 17, 12, "#c98f52")
    return s.finish()


def i_book():
    s = Scene(24, 24)
    s.add(box(3, 4, 21, 21, 2), ramp_w("#3f8fc4"))
    s.add(box(5, 6, 21, 19, 1.2), ramp_w("#fff4dc"))
    s.rect(11, 6, 11, 19, "#c9b99b")
    s.dots([(7, 9), (8, 9), (9, 9), (13, 9), (14, 9), (15, 9), (13, 12), (14, 12), (7, 12), (8, 12)], "#b9a58a")
    s.dots([(8, 15), (9, 15), (10, 15), (14, 15), (15, 15), (16, 15), (17, 15)], "#b9a58a")
    return s.finish()


def i_coin():
    s = Scene(16, 16)
    s.add(ell(8, 8, 6.5, 6.5), ramp_w("#ffc83a"))
    s.add(ell(8, 8, 4, 4), ramp_w("#ffe27a"))
    s.rect(7, 5, 8, 10, "#c8871f")
    return s.finish()


def i_sun():
    s = Scene(16, 16)
    s.add(ell(8, 8, 4.4, 4.4), ramp_w("#ffd34a"))
    s.dots([(8, 1), (8, 14), (1, 8), (14, 8), (3, 3), (12, 3), (3, 12), (12, 12)], "#ffb02e")
    return s.finish()


def i_bell():
    s = Scene(16, 16)
    s.add(ell(8, 8, 5, 5.5), ramp_w("#ffc83a"))
    s.add(box(2, 11, 14, 13, 1), ramp_w("#ffc83a"))
    s.add(ell(8, 14, 2, 1.6), ramp_w("#c8871f"))
    return s.finish()


def i_berry():
    s = Scene(16, 16)
    s.add(ell(8, 9, 5.5, 5.2), ramp_w("#e84a5f"))
    s.add(leaf(8, 3.2, 3, 1.4, -20, 0.3), ramp_w("#58b043"))
    s.dots([(6, 8), (9, 10), (7, 11)], "#ffd0d6")
    return s.finish()


def i_smile():
    s = Scene(16, 16)
    s.add(ell(8, 8, 6.4, 6.4), ramp_w("#ffd34a"))
    s.dots([(5, 6), (5, 7), (10, 6), (10, 7)], INK)
    s.dots([(5, 10), (6, 11), (7, 11), (8, 11), (9, 11), (10, 10)], INK)
    return s.finish()


def i_bolt():
    s = Scene(16, 16)
    pts = [(9, 1), (8, 1), (7, 2), (6, 3), (5, 4), (5, 5), (4, 6), (4, 7), (5, 7), (6, 7), (7, 7), (6, 8), (6, 9), (5, 10),
           (5, 11), (4, 12), (8, 12), (9, 11), (10, 9)]
    s.add(ell(8, 8, 0.1, 0.1), "#ffd34a")
    for y, (a, b) in enumerate([(8, 11), (7, 10), (7, 10), (6, 9), (6, 9), (5, 8), (4, 11), (4, 11), (8, 10), (7, 9), (7, 9), (6, 8), (6, 8), (5, 7)], start=1):
        s.rect(a, y, b, y, "#ffd34a")
    s.dots([(8, 1), (7, 2), (6, 4), (5, 6)], "#fff3a6")
    s.dots([(10, 7), (9, 9), (8, 11), (7, 13)], "#e8a21f")
    del pts
    return s.finish()


def i_bubble():
    s = Scene(16, 16)
    s.add(ell(8, 8, 5.6, 5.6), ramp_w("#8fd6f0"))
    s.dots([(5, 5), (6, 4), (5, 6)], "#ffffff")
    s.add(ell(12.5, 3.5, 2, 2), ramp_w("#8fd6f0"))
    return s.finish()


def i_cross():
    s = Scene(16, 16)
    s.add(box(5, 1, 11, 15, 1.5), ramp_w("#e8535f"))
    s.add(box(1, 5, 15, 11, 1.5), ramp_w("#e8535f"))
    s.add(box(6, 6, 10, 10, 1), ramp_w("#ff8a94"))
    return s.finish()


def i_heart():
    s = Scene(16, 16)
    s.add(ell(5.2, 6, 3.9, 3.9), ramp_w("#ff6b8a"))
    s.add(ell(10.8, 6, 3.9, 3.9), ramp_w("#ff6b8a"))
    s.add(leaf(8, 8.4, 6.6, 6, 90, 0.2), ramp_w("#ff6b8a"))
    s.dots([(4, 4), (5, 3)], "#ffd0dc")
    return s.finish()


ICONS = dict(home=i_home, daemons=i_paw, bookings=i_clip, nursery=i_egg, shop=i_bag, journal=i_book,
             coin=i_coin, sun=i_sun, bell=i_bell, hunger=i_berry, happiness=i_smile, energy=i_bolt,
             cleanliness=i_bubble, health=i_cross, affection=i_heart)


# ------------------------------------------------------------------ 9-slice
def nine(fill, edge_light, edge_dark, outline, size=24, r=5, shade=0.12):
    """Rounded 9-slice with outline, 1px light top-left edge, 2px dark bottom edge."""
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    px = im.load()
    f, el, ed, ol = (rgb(c) + (255,) for c in (fill, edge_light, edge_dark, outline))
    fs = mix(fill, "#3a1f4d", shade) + (255,)

    def inside(x, y, inset):
        x0 = y0 = inset
        x1 = y1 = size - 1 - inset
        rr = max(r - inset, 0)
        cx = min(max(x, x0 + rr), x1 - rr)
        cy = min(max(y, y0 + rr), y1 - rr)
        return (x - cx) ** 2 + (y - cy) ** 2 <= rr * rr + 0.4
    for y in range(size):
        for x in range(size):
            if not inside(x, y, 0):
                continue
            if not inside(x, y, 1):
                px[x, y] = ol
            elif not inside(x, y, 2):
                px[x, y] = el if (x + y) < size else ed
            elif not inside(x, y - 2 + 0, 2) or not inside(x, y + 2, 2) and y > size // 2:
                px[x, y] = fs if y > size // 2 else f
            else:
                px[x, y] = f
    return im


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name, fn in ICONS.items():
        fn().save(OUT / f"icon_{name}.png")
    nine("#fff4dc", "#ffffff", "#d9c8a0", "#6a4a3a").save(OUT / "panel_cream.png")
    nine("#d9a766", "#f0c88c", "#a8743f", "#4a2f24").save(OUT / "panel_wood.png")
    nine("#6dc263", "#a6ec8a", "#3f8f45", "#24502c").save(OUT / "btn_green.png")
    nine("#4fa05a", "#7fd37c", "#2f7a3a", "#1d4a26", shade=0.2).save(OUT / "btn_green_down.png")
    nine("#ef8a6e", "#ffb89c", "#c25a45", "#5a2a2a").save(OUT / "btn_coral.png")
    nine("#e9d9b4", "#fff4dc", "#c9b88c", "#6a4a3a").save(OUT / "btn_sand.png")
    nine("#7a5a4a", "#9a7a66", "#5a3f33", "#2a1d2e").save(OUT / "bar_frame.png")
    print("wrote", OUT)


main()
