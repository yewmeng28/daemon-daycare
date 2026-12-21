"""Procedural daycare environment (GDD s10.4): 768x448 world, 32px tiles.

Outputs (assets/env/): daycare_bg.png, layout.json
Run: python3 -I tools/art/daycare.py
"""
import json
import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from PIL import Image, ImageDraw  # noqa: E402

from engine import Scene, ell, leaf, box, roof, inside, ramp_w, mix, rgb  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "assets" / "env"
W, H = 768, 448
rng = random.Random(11)

GRASS = ["#7fc45c", "#8fcf6a", "#a0da78"]
TUFT, TUFT_L = "#6aa94d", "#b8e88d"
DIRT, DIRT_D, DIRT_L, DIRT_E = "#dcb67c", "#c79f66", "#ebcf9a", "#a97d48"
SAND = "#ecd9a0"
INK = "#2a1d2e"

# ---------------------------------------------------------------- layout
BUILDING = (296, 24)                  # sprite top-left; 176x128
PATHS = [
    (356, 144, 412, 268),             # door -> main path
    (140, 236, 644, 284),             # main east-west path
    (92, 160, 148, 284),              # to sleeping corner
    (560, 130, 612, 284),             # to feeding station
    (110, 284, 166, 322),             # to playground
    (596, 284, 640, 336),             # to pond
]
POND = (648, 376, 80, 46)             # cx, cy, rx, ry
SLEEP_AREA = (40, 84, 204, 176)
FEED_AREA = (516, 84, 652, 160)
SAND_AREA = (36, 312, 228, 424)


def hexrgb(h):
    return rgb(h) + (255,)


# ---------------------------------------------------------------- ground
def noise_field(cell=24, seed=3):
    r = random.Random(seed)
    gw, gh = W // cell + 2, H // cell + 2
    g = [[r.random() for _ in range(gw)] for _ in range(gh)]

    def f(x, y):
        gx, gy = x / cell, y / cell
        x0, y0 = int(gx), int(gy)
        tx, ty = gx - x0, gy - y0
        tx, ty = tx * tx * (3 - 2 * tx), ty * ty * (3 - 2 * ty)
        a = g[y0][x0] * (1 - tx) + g[y0][x0 + 1] * tx
        b = g[y0 + 1][x0] * (1 - tx) + g[y0 + 1][x0 + 1] * tx
        return a * (1 - ty) + b * ty
    return f


def make_ground():
    im = Image.new("RGBA", (W, H), hexrgb(GRASS[1]))
    nf = noise_field()
    px = im.load()
    g = [hexrgb(c) for c in GRASS]
    for y in range(H):
        for x in range(W):
            n = nf(x, y) + (rng.random() - 0.5) * 0.06
            px[x, y] = g[0] if n < 0.38 else g[2] if n > 0.62 else g[1]
    # grass tufts
    for _ in range(900):
        x, y = rng.randrange(2, W - 2), rng.randrange(3, H - 1)
        d = hexrgb(TUFT)
        for dx, dy in ((0, 0), (-1, -1), (1, -1), (0, -1)):
            px[x + dx, y + dy] = d
        if rng.random() < 0.5:
            px[x, y - 2] = hexrgb(TUFT_L)
    for _ in range(260):   # light specks
        x, y = rng.randrange(W), rng.randrange(H)
        px[x, y] = hexrgb(TUFT_L)
    return im


def rounded_mask(rects, r=14):
    m = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(m)
    for x0, y0, x1, y1 in rects:
        d.rounded_rectangle([x0, y0, x1, y1], radius=r, fill=255)
    return m


def paint_surface(im, mask, base, dark, light, edge, speck, density=0.03, seed=5):
    """Paint a flat surface (path/sand/hay) with a 1px lit top edge, dark bottom edge and specks."""
    r = random.Random(seed)
    px, mp = im.load(), mask.load()
    b, dk, lt, ed, sp = (hexrgb(c) for c in (base, dark, light, edge, speck))

    def on(x, y):
        return 0 <= x < W and 0 <= y < H and mp[x, y] > 127
    for y in range(H):
        for x in range(W):
            if not on(x, y):
                continue
            if not on(x, y - 1) or not on(x - 1, y):
                px[x, y] = lt
            elif not on(x, y + 1) or not on(x + 1, y):
                px[x, y] = dk
            else:
                px[x, y] = b
            if not (on(x - 1, y) and on(x + 1, y) and on(x, y - 1) and on(x, y + 1)):
                continue
            if r.random() < density:
                px[x, y] = sp
    # outer dark edge ring (outside the mask)
    for y in range(H):
        for x in range(W):
            if on(x, y):
                continue
            if on(x - 1, y) or on(x + 1, y) or on(x, y - 1) or on(x, y + 1):
                px[x, y] = ed


# ---------------------------------------------------------------- sprites
def sprite_tree(kind="green", seed=0):
    r = random.Random(seed)
    s = Scene(56, 64)
    s.add(box(24, 40, 32, 61, 2.5), ramp_w("#8a5a3a"))
    s.add(ell(28, 61, 8, 2.2), ramp_w("#6e4630"), flat=True)
    if kind == "green":
        cols = ["#3f8f45", "#4a9c4a", "#4a9c4a", "#58ad52", "#6bbf5a", "#6bbf5a"]
    else:  # cherry blossom
        cols = ["#d9739d", "#e486ab", "#e486ab", "#f09abb", "#f8b5cd", "#f8b5cd"]
    lobes = [(28, 24, 24, 20), (13, 31, 12, 11), (43, 31, 12, 11), (28, 37, 17, 8), (22, 17, 13, 11), (37, 20, 10, 9)]
    for (cx, cy, rx, ry), c in zip(lobes, cols):
        s.add(ell(cx, cy, rx, ry), c)
    spk = "#b9ee8c" if kind == "green" else "#ffe3ee"
    for _ in range(10):
        s.dot(r.randrange(10, 46), r.randrange(8, 38), spk)
    return s.finish()


def sprite_building():
    s = Scene(176, 128)
    s.add(box(128, 0, 144, 30, 2), ramp_w("#b4543f"))             # chimney
    s.add(box(126, 0, 146, 4, 1), ramp_w("#8c3f33"))
    # walls
    s.add(box(10, 66, 166, 124, 2), ramp_w("#f6e6c4"))
    s.add(box(10, 110, 166, 124, 2), ramp_w("#b9a58a"))              # stone base
    # door (arched) + steps
    s.add(box(76, 92, 100, 124, 2), ramp_w("#7a4a30"))
    s.add(ell(88, 93, 12, 10), ramp_w("#7a4a30"), clip=lambda x, y: y <= 93)
    s.add(box(68, 122, 108, 128, 1.5), ramp_w("#c9b99b"))
    # windows with shutters
    for wx in (24, 124):
        s.add(box(wx, 80, wx + 28, 104, 2), "#bfe6f5")
        s.add(box(wx - 5, 80, wx - 1, 104, 1.5), ramp_w("#4f9f9a"))
        s.add(box(wx + 29, 80, wx + 33, 104, 1.5), ramp_w("#4f9f9a"))
        s.add(box(wx - 2, 104, wx + 30, 110, 1.5), ramp_w("#8a5a3a"))   # flower box
    # roof
    s.add(roof(0, 6, 176, 68, 22), ramp_w("#d4573f"))
    s.add(box(0, 64, 176, 70, 1.5), ramp_w("#a8432f"))
    # sign on wall
    s.add(box(66, 72, 110, 88, 2), ramp_w("#d9a766"))
    s.finish  # (no-op; keeps linters quiet about unused attr)
    # roof tile texture
    rf = roof(0, 6, 176, 68, 22)
    dark = mix("#d4573f", "#5a1a3a", 0.45)
    for y in range(9, 64, 6):
        off = 0 if (y // 6) % 2 == 0 else 3
        for x in range(off, 176, 6):
            if rf(x + .5, y + .5) > 0:
                s.dots([(x, y), (x + 1, y), (x + 2, y)], dark)
    # window frames
    for wx in (24, 124):
        s.rect(wx + 13, 80, wx + 14, 103, "#fff4dc")
        s.rect(wx, 91, wx + 27, 92, "#fff4dc")
        for i, c in enumerate(("#ff8fb1", "#ffe36e", "#ff8fb1", "#ffffff", "#ffe36e", "#ff8fb1")):
            s.dot(wx + 1 + i * 5, 102 + (i % 2) * 0, c)
            s.dot(wx + 1 + i * 5, 103, "#4fae3f")
    # door details
    s.dots([(95, 109), (96, 109), (95, 110), (96, 110)], "#ffd34a")
    s.rect(88, 94, 88, 122, mix("#7a4a30", "#2a1d2e", 0.4))
    s.rect(80, 98, 85, 104, mix("#7a4a30", "#fff2b8", 0.25))
    s.rect(91, 98, 96, 104, mix("#7a4a30", "#fff2b8", 0.25))
    # paw emblem on the sign
    paw = "#7a4a30"
    s.dots([(86, 80), (87, 80), (88, 80), (89, 80), (85, 81), (86, 81), (87, 81), (88, 81), (89, 81), (90, 81),
            (85, 82), (86, 82), (87, 82), (88, 82), (89, 82), (90, 82), (86, 83), (87, 83), (88, 83), (89, 83)], paw)
    s.dots([(82, 77), (83, 77), (82, 78), (83, 78), (87, 75), (88, 75), (87, 76), (88, 76),
            (92, 75), (93, 75), (92, 76), (93, 76), (97, 77), (98, 77), (97, 78), (98, 78)], paw)
    return s.finish()


def sprite_fence(vertical=False):
    if not vertical:
        s = Scene(32, 24)
        s.add(box(0, 9, 32, 12, 1.2), ramp_w("#e2b374"))
        s.add(box(0, 15, 32, 18, 1.2), ramp_w("#e2b374"))
        s.add(box(1, 4, 7, 22, 2), ramp_w("#d9a766"))
        s.add(ell(4, 4, 3.2, 2), ramp_w("#f0c88c"))
        return s.finish(do_outline=True)
    s = Scene(12, 40)
    s.add(box(4, 0, 8, 40, 1.4), ramp_w("#e2b374"))
    s.add(box(1, 3, 11, 12, 2), ramp_w("#d9a766"))
    s.add(box(1, 29, 11, 38, 2), ramp_w("#d9a766"))
    return s.finish()


def sprite_bed(c1, c2):
    s = Scene(44, 30)
    s.add(ell(22, 18, 20, 10), ramp_w(c1))
    s.add(ell(22, 17, 15, 7), ramp_w(c2))
    s.add(ell(12, 13, 7, 4.5, -15), "#fff7e8")                    # pillow
    s.dots([(24, 17), (28, 19), (32, 17), (35, 19)], mix(c2, "#2a1d2e", 0.3))
    return s.finish()


def sprite_table():
    s = Scene(116, 60)
    s.add(box(6, 22, 12, 56, 1.5), ramp_w("#8a5a3a"))
    s.add(box(104, 22, 110, 56, 1.5), ramp_w("#8a5a3a"))
    s.add(box(2, 16, 114, 32, 2.5), ramp_w("#d9a766"))
    for i, (cx, c, food) in enumerate([(24, "#f4e4c0", "#e84a5f"), (58, "#f4e4c0", "#79c54f"), (92, "#f4e4c0", "#b4693a")]):
        s.add(ell(cx, 20, 13, 6), ramp_w("#c9784f"))
        s.add(ell(cx, 18, 10, 4), ramp_w(food))
    s.dots([(20, 16), (24, 15), (27, 17), (54, 15), (60, 16), (63, 17), (88, 16), (92, 15), (95, 17)],
           "#ffffff")
    s.add(box(2, 44, 20, 56, 2), ramp_w("#b98652"))               # berry crate
    s.dots([(5, 44), (9, 45), (13, 44), (17, 45)], "#e84a5f")
    return s.finish()


def sprite_seesaw():
    s = Scene(72, 30)
    s.add(leaf(36, 22, 7, 8, -90, 0.0), ramp_w("#8a8f9a"))
    s.add(ell(36, 12, 34, 3.6, -9, 3), ramp_w("#e2b374"))
    s.add(ell(8, 8, 3, 3), ramp_w("#d4573f"))
    s.add(ell(64, 15, 3, 3), ramp_w("#d4573f"))
    return s.finish()


def sprite_bench():
    s = Scene(44, 28)
    s.add(box(4, 14, 8, 26, 1.2), ramp_w("#8a5a3a"))
    s.add(box(36, 14, 40, 26, 1.2), ramp_w("#8a5a3a"))
    s.add(box(2, 4, 42, 10, 2), ramp_w("#d9a766"))
    s.add(box(2, 13, 42, 20, 2.5), ramp_w("#e2b374"))
    return s.finish()


def sprite_lantern():
    s = Scene(14, 40)
    s.add(box(6, 14, 8, 40, 1), ramp_w("#5a4a52"))
    s.add(box(2, 2, 12, 14, 2), ramp_w("#ffd36a"))
    s.add(box(1, 0, 13, 3, 1), ramp_w("#5a4a52"))
    return s.finish()


def sprite_barrel():
    s = Scene(20, 24)
    s.add(ell(10, 12, 9, 11), ramp_w("#b98652"))
    s.rect(2, 7, 17, 7, "#5a4a52")
    s.rect(2, 16, 17, 16, "#5a4a52")
    return s.finish()


def sprite_bush(c="#4a9c4a"):
    s = Scene(34, 22)
    s.add(ell(10, 14, 9, 7), c)
    s.add(ell(24, 14, 9, 7), c)
    s.add(ell(17, 10, 10, 8), mix(c, "#9fe07a", 0.25))
    return s.finish()


def sprite_rock(sz=1.0):
    s = Scene(int(22 * sz), int(16 * sz))
    s.add(ell(11 * sz, 9 * sz, 10 * sz, 6.5 * sz), "#9aa0ad")
    return s.finish()


def sprite_sandcastle():
    s = Scene(36, 28)
    s.add(box(4, 14, 32, 26, 2.5), ramp_w("#f4e4a8"))
    for x in (4, 14, 24):
        s.add(box(x, 8, x + 8, 15, 1.5), ramp_w("#f4e4a8"))
    s.add(box(15, 2, 21, 10, 1.2), ramp_w("#f4e4a8"))
    s.rect(17, 0, 17, 2, "#d4573f")
    s.dots([(18, 0), (19, 1)], "#d4573f")
    return s.finish()


def sprite_ball():
    s = Scene(14, 14)
    s.add(ell(7, 7, 6, 6), "#e8535f")
    s.dots([(6, 3), (7, 3), (5, 4), (8, 4), (4, 7), (9, 7)], "#ffffff")
    return s.finish()


def sprite_bucket():
    s = Scene(14, 14)
    s.add(ell(7, 8, 5.5, 5), ramp_w("#4fa8d8"))
    s.dots([(3, 4), (4, 3), (5, 2), (9, 2), (10, 3), (11, 4)], "#2a1d2e")
    return s.finish()


def sprite_sign():
    s = Scene(26, 30)
    s.add(box(11, 12, 15, 30, 1), ramp_w("#8a5a3a"))
    s.add(box(1, 2, 25, 16, 2), ramp_w("#d9a766"))
    s.dots([(8, 7), (9, 7), (11, 6), (12, 6), (14, 6), (15, 6), (17, 7), (18, 7), (11, 9), (12, 9), (13, 9), (14, 9)], "#7a4a30")
    return s.finish()


def flower(c, petal2):
    s = Scene(9, 11)
    s.rect(4, 5, 4, 10, "#4fae3f")
    s.dots([(3, 8), (5, 7)], "#4fae3f")
    s.dots([(4, 2), (3, 3), (5, 3), (4, 4), (2, 4), (6, 4)], c)
    s.dots([(4, 3)], petal2)
    return s.finish(do_outline=False)


# ---------------------------------------------------------------- compose
def shadow(layer, cx, cy, rx, ry, a=58):
    d = ImageDraw.Draw(layer)
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=(30, 20, 60, a))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    bg = make_ground()

    # surfaces
    paint_surface(bg, rounded_mask(PATHS, 12), DIRT, DIRT_D, DIRT_L, DIRT_E, "#c9a46c", 0.045, seed=1)
    paint_surface(bg, rounded_mask([SLEEP_AREA], 16), "#ecd48a", "#d4b96a", "#f6e6a8", "#a98a4c", "#c7a75a", 0.08, seed=2)
    paint_surface(bg, rounded_mask([FEED_AREA], 14), "#e0c28a", "#c9a46c", "#efd9a8", "#a97d48", "#b98f58", 0.05, seed=3)
    paint_surface(bg, rounded_mask([SAND_AREA], 16), SAND, "#d6c081", "#f6e8bc", "#a98a4c", "#cdb26e", 0.05, seed=4)

    # pond (water with depth bands, shore and ripples)
    pcx, pcy, prx, pry = POND
    shore = Image.new("L", (W, H), 0)
    ImageDraw.Draw(shore).ellipse([pcx - prx - 8, pcy - pry - 7, pcx + prx + 8, pcy + pry + 7], fill=255)
    paint_surface(bg, shore, "#e8d49a", "#cdb67a", "#f4e6b4", "#a98a4c", "#c7ad6e", 0.05, seed=6)
    px = bg.load()
    for y in range(H):
        for x in range(W):
            dx, dy = (x + .5 - pcx) / prx, (y + .5 - pcy) / pry
            r2 = dx * dx + dy * dy
            if r2 < 1:
                depth = math.sqrt(r2)
                c = "#7ccbe8" if depth > 0.88 else "#58b4de" if depth > 0.55 else "#3f9fd4" if depth > 0.25 else "#3590c8"
                if dy < -0.5 and depth > 0.55:   # lit upper rim
                    c = "#9ad9ee"
                px[x, y] = hexrgb(c)
    water = Image.new("L", (W, H), 0)
    ImageDraw.Draw(water).ellipse([pcx - prx, pcy - pry, pcx + prx, pcy + pry], fill=255)
    wp = water.load()
    for y in range(H):
        for x in range(W):
            if wp[x, y] > 127 and (not wp[min(x + 1, W - 1), y] > 127 or not wp[max(x - 1, 0), y] > 127
                                   or not wp[x, min(y + 1, H - 1)] > 127 or not wp[x, max(y - 1, 0)] > 127):
                px[x, y] = hexrgb("#2b6fa6")
    # ripples + sparkles (static; the prototype animates extras)
    for (rx_, ry_, w_) in [(-30, -6, 14), (22, 8, 18), (-8, 16, 12), (38, -14, 10)]:
        for i in range(w_):
            x = int(pcx + rx_ + i)
            y = int(pcy + ry_ + (1 if i in (0, w_ - 1) else 0))
            px[x, y] = hexrgb("#bfeaf7")
    bgd = ImageDraw.Draw(bg)

    # ----- objects -----------------------------------------------------
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    objs = []   # (base_y, sprite, x_left, y_top)

    props = []   # tall props are drawn at runtime, depth-sorted against the daemons

    def put(sp, cx, base_y, shw=None, dyn=False):
        x, y = int(cx - sp.width / 2), int(base_y - sp.height)
        (props if dyn else objs).append((base_y, sp, x, y))
        if shw:
            shadow(sh, cx, base_y - 1, *shw)

    # trees (top border + scattered)
    tg, tc = sprite_tree("green", 1), sprite_tree("cherry", 2)
    tree_pts = [(22, 60, tg), (84, 54, tc), (222, 58, tg), (262, 52, tg), (518, 54, tg), (582, 50, tc), (700, 58, tg),
                (748, 66, tg), (24, 230, tg), (752, 232, tc), (24, 436, tg), (252, 330, tc), (500, 330, tg), (720, 300, tg),
                (456, 410, tg), (300, 420, tc)]
    for x, by, t in tree_pts:
        put(t, x, by + 4, (17, 5), dyn=True)

    # building
    b = sprite_building()
    put(b, BUILDING[0] + 88, BUILDING[1] + 128, (92, 8), dyn=True)

    # sleeping corner: beds + fence
    for cx, cy, c1, c2 in [(88, 134, "#6c7fd1", "#8ea0ec"), (140, 124, "#e0748a", "#f3a0b0"), (176, 156, "#6aae8a", "#8cd0aa")]:
        put(sprite_bed(c1, c2), cx, cy + 14, (20, 5))
    fh, fv = sprite_fence(False), sprite_fence(True)
    sx0, sy0, sx1, sy1 = SLEEP_AREA
    for x in range(sx0, sx1 - 16, 32):
        put(fh, x + 16, sy0 + 20)
    for y in range(sy0 + 20, sy1 - 8, 28):
        put(fv, sx0, y + 40)
        put(fv, sx1 - 6, y + 40)
    put(sprite_lantern(), sx1 - 18, sy0 + 62, (6, 3), dyn=True)
    put(sprite_bush("#58ad52"), sx0 + 20, sy1 + 8, (14, 4), dyn=True)

    # feeding station
    put(sprite_table(), 584, 152, (52, 7), dyn=True)
    put(sprite_barrel(), 530, 150, (9, 3), dyn=True)
    put(sprite_barrel(), 640, 150, (9, 3), dyn=True)
    put(sprite_sign(), 626, 232, (10, 3), dyn=True)

    # playground
    for x in range(SAND_AREA[0] + 6, SAND_AREA[2] - 6, 32):      # log border (top/bottom)
        pass
    put(sprite_sandcastle(), 76, 368, (16, 4), dyn=True)
    put(sprite_seesaw(), 160, 392, (30, 5), dyn=True)
    put(sprite_ball(), 205, 376, (6, 2))
    put(sprite_bucket(), 108, 400, (6, 2))
    put(sprite_bush("#4a9c4a"), 242, 300, (14, 4), dyn=True)

    # decor
    put(sprite_bench(), 330, 232, (20, 4), dyn=True)
    put(sprite_bench(), 440, 232, (20, 4), dyn=True)
    put(sprite_lantern(), 346, 150, (6, 3), dyn=True)
    put(sprite_lantern(), 424, 150, (6, 3), dyn=True)
    put(sprite_bush("#4a9c4a"), 330, 152, (14, 4), dyn=True)
    put(sprite_bush("#4a9c4a"), 438, 152, (14, 4), dyn=True)
    put(sprite_bush("#58ad52"), 512, 300, (14, 4), dyn=True)
    put(sprite_bush("#58ad52"), 740, 420, (14, 4), dyn=True)
    for x, y, sz in [(572, 326, 1.0), (590, 342, 1.2), (722, 352, 1.1), (706, 420, 1.0), (610, 410, 0.9), (722, 392, 0.9)]:
        put(sprite_rock(sz), x, y, (10, 3), dyn=True)

    # bottom perimeter fence with a gate gap (x 340..420)
    for x in range(0, W, 32):
        if 336 <= x < 416:
            continue
        put(fh, x + 16, H)
    # lily pads + reeds on the pond
    for (lx, ly, c) in [(-34, 6, "#4fae3f"), (14, -16, "#58ad52"), (40, 14, "#4fae3f")]:
        pad = Scene(16, 10)
        pad.add(ell(8, 5, 7, 4), c)
        pad.dots([(8, 5), (9, 5), (8, 4)], "#ffb3cf")
        objs.append((pcy + ly + 2, pad.finish(), int(pcx + lx - 8), int(pcy + ly - 5)))

    # flowers: clusters on grass, away from surfaces/objects
    keep_out = [(0, 0, 0, 0)]
    solid = Image.new("L", (W, H), 0)
    sd = ImageDraw.Draw(solid)
    for x0, y0, x1, y1 in PATHS + [SLEEP_AREA, FEED_AREA, SAND_AREA]:
        sd.rectangle([x0 - 6, y0 - 6, x1 + 6, y1 + 6], fill=255)
    sd.ellipse([pcx - prx - 20, pcy - pry - 18, pcx + prx + 20, pcy + pry + 18], fill=255)
    sd.rectangle([BUILDING[0] - 6, BUILDING[1] - 6, BUILDING[0] + 182, BUILDING[1] + 134], fill=255)
    sd.rectangle([0, 396, W, H], fill=255)
    sd.rectangle([0, 0, W, 66], fill=255)
    sp = solid.load()
    cols = [("#ff8fb1", "#fff1f6"), ("#ffe36e", "#ff9a2e"), ("#ffffff", "#ffe36e"), ("#b79bff", "#ffffff"), ("#ff6b6b", "#ffe36e")]
    fl = [flower(*c) for c in cols]
    placed = 0
    while placed < 46:
        cx, cy = rng.randrange(20, W - 20), rng.randrange(80, 390)
        if sp[cx, cy]:
            continue
        k = rng.choice(fl)
        for _ in range(rng.randrange(2, 5)):
            fx, fy = cx + rng.randrange(-12, 13), cy + rng.randrange(-8, 9)
            if 0 <= fx < W - 9 and 0 <= fy < H - 11 and not sp[fx, fy]:
                objs.append((fy + 11, fl[cols.index(cols[fl.index(k)])] if False else k, fx, fy))
                placed += 1

    # composite
    bg.alpha_composite(sh)
    for _, sp_, x, y in sorted(objs, key=lambda o: o[0]):
        bg.alpha_composite(sp_, (x, y)) if 0 <= x and 0 <= y and x + sp_.width <= W and y + sp_.height <= H else _paste_clipped(bg, sp_, x, y)

    bg.save(OUT / "daycare_bg.png")

    # props atlas: sprites stacked vertically
    props.sort(key=lambda o: o[0])
    atlas = Image.new("RGBA", (max(o[1].width for o in props), sum(o[1].height for o in props)), (0, 0, 0, 0))
    prop_meta, ay = [], 0
    for base, sp_, x, y in props:
        atlas.alpha_composite(sp_, (0, ay))
        prop_meta.append([x, y, sp_.width, sp_.height, base, ay])
        ay += sp_.height
    atlas.save(OUT / "props.png")

    # layout for the prototype
    obstacles = [
        [BUILDING[0] + 4, BUILDING[1] + 20, BUILDING[0] + 172, BUILDING[1] + 134],
        [516, 110, 654, 158],                                              # feeding table + barrels
        [pcx - prx - 4, pcy - pry - 4, pcx + prx + 4, pcy + pry + 4],      # pond
        [SLEEP_AREA[0] - 4, SLEEP_AREA[1] + 8, SLEEP_AREA[2] + 4, SLEEP_AREA[1] + 26],   # pen fence: top
        [SLEEP_AREA[0] - 6, SLEEP_AREA[1] + 8, SLEEP_AREA[0] + 4, SLEEP_AREA[3]],       # left
        [SLEEP_AREA[2] - 8, SLEEP_AREA[1] + 8, SLEEP_AREA[2] + 4, SLEEP_AREA[3]],       # right
    ]
    for bx in (330, 440):
        obstacles.append([bx - 20, 228, bx + 20, 234])   # bench seat footprint
    for x, by, _ in tree_pts:
        if by > 90:
            obstacles.append([x - 28, by - 44, x + 28, by + 6])
    layout = dict(
        size=[W, H], tile=32,
        walk=[28, 96, 740, 414],
        obstacles=obstacles,
        props=prop_meta,   # [x, y, w, h, base_y, atlas_y]
        pond=dict(cx=pcx, cy=pcy, rx=prx, ry=pry),
        beds=[[88, 148], [140, 138], [176, 170]],
        hotspots=dict(gate=[120, 196], food=[584, 176], sand=[140, 346], pond=[548, 344], door=[384, 170],
                      bench=[385, 256]),
    )
    (OUT / "layout.json").write_text(json.dumps(layout, indent=2))
    print("wrote", OUT)


def _paste_clipped(bg, sp, x, y):
    bg.alpha_composite(sp, (max(0, x), max(0, y)), (max(0, -x), max(0, -y), min(sp.width, W - x), min(sp.height, H - y)))


main()
