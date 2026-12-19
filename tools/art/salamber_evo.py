"""Salamber line.  Salamber (chunky gecko) -> Magmander (serpentine fire salamander with flame gills, 72x48)
-> Calderander (colossus with an erupting volcano on its back, 80x72).  Both evolutions face left."""
import math

from engine import Scene, ell, leaf, inside, tri, ramp_w
from evokit import Pen, QUAD_ANIMS
from fx import zs

ORANGE, DEEP, PALE = "#ee7f2c", "#c8481f", "#ffc680"
CHAR, ROCK, ROCK_D, ROCK_L = "#3a2a34", "#56414c", "#3f2f3a", "#7a6068"
INK = "#2a1d2e"
LAVA, HOT, EMBER = "#ffd34a", "#ff7a2a", "#ffe9a0"
DEF = dict(dy=0, hy=0, tail=0, flame=0, a=(0, 0), b=(0, 0), eyes="open", spark=0, z=0, wave=0.0, sway=0)


def _eye(p, x, y, d, h=4):
    if d["eyes"] == "open":
        p.r(x, y, x + 2, y + h - 1, INK)
        p.d([(x, y), (x + 1, y), (x, y + 1)], "#ffffff")
        p.d([(x + 1, y + h - 1), (x + 2, y + h - 1)], "#ffb02e")
        p.d([(x - 1, y - 2), (x, y - 2), (x + 1, y - 3), (x + 2, y - 3)], CHAR)
    elif d["eyes"] == "happy":
        p.d([(x, y + 3), (x + 1, y + 2), (x + 2, y + 3)], INK)
    elif d["eyes"] == "sleep":
        p.d([(x, y + 2), (x + 1, y + 3), (x + 2, y + 2)], INK)
    else:
        p.d([(x, y + 3), (x + 1, y + 3), (x + 2, y + 3)], INK)


# --------------------------------------------------------------------------- Magmander
def build_magmander(pose=None):
    d = {**DEF, **(pose or {})}
    dy, dh, fl, wave = d["dy"], d["dy"] + d["hy"], d["flame"], d["wave"]
    (adx, alift), (bdx, blift) = d["a"], d["b"]
    s = Scene(72, 50)
    p = Pen(s, 2, 0)
    N = 10
    seg = []
    for i in range(N):                       # i=0 tail tip ... i=9 neck
        r = 2.8 + 0.6 * i
        x = 60 - i * 4.9
        y = 33 + 3.4 * math.sin(i * 0.75 + wave) * (1 - i / 14) + dy
        seg.append((x, y, r))
    # tail fin flame
    x0, y0, _ = seg[0]
    p.l(x0 + 6, y0 - 1, 10 + fl, 3.6, -18 - 6 * math.sin(wave), "#ff9a2e", .35)
    p.l(x0 + 5, y0 - 1, 6 + fl * .5, 2, -18 - 6 * math.sin(wave), "#ffe58a", .35)
    # far legs
    p.e(22 + adx + 4, 44 - alift, 3, 4.4, DEEP)
    p.e(48 + bdx + 4, 44 - blift, 3, 4.4, DEEP)
    for i, (x, y, r) in enumerate(seg):
        body = p.ie(x, y, r, r)
        p.e(x, y, r, r, CHAR)
        p.e(x, y + r * .62, r * .85, r * .5, "#e2562a", clip=body)                      # glowing red belly
        p.e(x, y - r * .5, r * .62, r * .36, LAVA if i % 2 else HOT, clip=body, flat=True)  # lava blotches
        if i >= 2 and i % 2 == 0:                                                         # dorsal fire fin
            p.l(x, y - r - 3 - fl * .6, 5 + fl * .5, 2, -90, "#ffb02e" if i % 4 == 0 else "#ff7a2a", .35)
    # near legs (stubby)
    p.e(20 + adx, 43 - alift, 3.4, 5, ORANGE)
    p.e(46 + bdx, 43 - blift, 3.4, 5, ORANGE)
    p.e(19 + adx, 47.2 - alift, 4.4, 2, ORANGE)
    p.e(45 + bdx, 47.2 - blift, 4.4, 2, ORANGE)
    # flame gills like an axolotl's
    for ang, ra, col in ((-132, 11, "#ffb02e"), (-110, 11.5, "#ff7a2a"), (-88, 10, "#ffd34a"), (-66, 9, "#ff9a2e")):
        p.l(18 + math.cos(math.radians(ang)) * 3 + 1, 28 + dh + math.sin(math.radians(ang)) * 3, ra + fl * .6, 2.8, ang + 8 * math.sin(wave), col, .35)
    # head: broad flat salamander head
    p.e(12, 32 + dh, 10.4, 7.2, CHAR)
    p.e(5, 34 + dh, 6, 4.2, "#4a3642")
    p.e(10, 36 + dh, 7, 3.2, "#e2562a", clip=p.ie(12, 32 + dh, 10.4, 7.2), flat=True)
    p.e(15, 28.6 + dh, 3, 1.8, LAVA, flat=True)
    p.e(7, 29 + dh, 2.2, 1.4, HOT, flat=True)
    _eye(p, 10, 28 + dh, d, 4)
    p.d([(1, 35 + dh), (2, 36 + dh), (3, 36 + dh), (4, 36 + dh), (5, 36 + dh)], "#e2562a")
    p.d([(0, 32 + dh), (1, 32 + dh)], "#e2562a")
    for k in range(d["spark"]):
        p.d([(4 + k * 5, 18 - (k % 2) * 4)], EMBER)
    zs(s, 26, 14, d["z"])
    return s.finish()


# --------------------------------------------------------------------------- Calderander
def _lava_river(p, x0, y0, x1, y1, dy, fl):
    n = int(abs(y1 - y0))
    for t in range(n + 1):
        f = t / max(n, 1)
        x = x0 + (x1 - x0) * f + math.sin(t * 0.9) * 1.3
        y = y0 + (y1 - y0) * f + dy
        p.d([(x, y), (x + 1, y)], HOT)
        if (t + fl) % 3 == 0:
            p.d([(x, y)], LAVA)


def build_calderander(pose=None):
    d = {**DEF, **(pose or {})}
    dy, dh, tail, fl = d["dy"], d["dy"] + d["hy"], d["tail"], d["flame"]
    (adx, alift), (bdx, blift) = d["a"], d["b"]
    s = Scene(80, 72)
    p = Pen(s, 2, 0)
    # tail with lava rings and an ember tip
    pts = [(66, 56, 7), (72, 58, 5.8), (75.5, 54, 4.6), (76.5, 48, 3.8)]
    lx, ly = 76.5, 48
    for i, (cx, cy, r) in enumerate(pts):
        lx, ly = cx + tail * .5 * i, cy + dy * (1 if i < 2 else .5)
        p.e(lx, ly, r, r, ROCK)
        p.d([(lx - 1, ly), (lx, ly + 1), (lx + 1, ly)], HOT)
    p.l(lx, ly - 8 - fl, 9 + fl, 3.8, -88 - tail * 6, "#ff9a2e", .35)
    p.l(lx, ly - 6 - fl, 5.5 + fl * .5, 2, -88 - tail * 6, "#ffe58a", .35)
    # far legs (rock pillars)
    p.e(52 + adx, 62 - alift, 5.6, 8.6, ROCK_D)
    p.e(14 + bdx, 62 - blift, 5.2, 8.4, ROCK_D)
    p.e(52 + adx, 68.8 - alift, 6.6, 2.4, ROCK_D)
    p.e(13 + bdx, 68.8 - blift, 6.2, 2.4, ROCK_D)
    # flame mane behind the head
    for cx, cy, ra, rb, ang, col in [(20, 38, 11, 4, -95, "#ff9a2e"), (27, 41, 9.5, 3.6, -68, "#ff7a2a"),
                                      (12, 41, 9, 3.4, -125, "#ffb02e"), (24, 33, 8, 3.2, -85, "#ffcf4a")]:
        p.l(cx, cy + dh, ra + fl * .5, rb, ang, col, .35)
    # body and glowing belly
    body = p.ie(42, 54 + dy, 26, 12.5)
    p.e(42, 54 + dy, 26, 12.5, ROCK)
    p.e(40, 61 + dy, 17, 5.5, "#ff9a3a", clip=body)
    # the volcano on its back
    s.add(tri(46 + 2, 21 + dy, 47 + dy, 23), ROCK_L)
    p.e(46, 22.5 + dy, 6.8, 2.6, "#2a1d26")
    p.e(46, 22.5 + dy, 5, 1.7, "#ffb02e", flat=True)
    p.l(46, 15 + dy - fl, 9 + fl, 4.2, -90, "#ff9a2e", .35)
    p.l(46, 17 + dy - fl, 5.5 + fl * .5, 2, -90, "#ffe58a", .35)
    _lava_river(p, 44, 24, 33, 47, dy, fl)
    _lava_river(p, 48, 24, 58, 47, dy, fl)
    _lava_river(p, 46, 25, 47, 40, dy, fl + 1)
    p.e(44, 8 + dy - fl, 3.4, 2.4, "#8a8590", flat=True)
    p.e(48.5, 4.5 + dy - fl, 2.8, 2, "#a8a3ad", flat=True)
    p.e(52, 1.5 + dy, 2.2, 1.6, "#bdb8c2", flat=True)
    # legs + glowing toes
    p.e(62 + bdx, 62 - blift + dy * .5, 6.8, 9.2, ROCK)
    p.e(26 + adx, 62 - alift + dy * .5, 6.4, 9.2, ROCK)
    p.e(63 + bdx, 68.8 - blift, 7.6, 2.5, ROCK_L)
    p.e(25 + adx, 68.8 - alift, 7.2, 2.5, ROCK_L)
    p.d([(59 + bdx, 69 - blift), (63 + bdx, 69 - blift), (67 + bdx, 69 - blift), (21 + adx, 69 - alift), (25 + adx, 69 - alift), (29 + adx, 69 - alift)], HOT)
    # head
    p.l(12, 36 + dh, 7, 2.8, -118, CHAR, .3)
    p.l(21, 35 + dh, 7, 2.8, -78, CHAR, .3)
    head = p.ie(15, 48 + dh, 13, 10.5)
    p.e(15, 48 + dh, 13, 10.5, "#e0572a")
    p.e(6, 52 + dh, 8.5, 5.6, "#f08a3a")
    p.e(16, 41.5 + dh, 10.5, 3.6, CHAR, -10, clip=head)
    _eye(p, 14, 44 + dh, d, 5)
    p.d([(0, 56 + dh), (1, 57 + dh), (2, 58 + dh), (3, 58 + dh), (4, 58 + dh), (5, 58 + dh), (6, 58 + dh), (7, 58 + dh), (8, 57 + dh), (9, 56 + dh)], LAVA)
    p.d([(3, 55 + dh), (6, 55 + dh)], "#ffffff")
    p.r(18, 52 + dh, 20, 53 + dh, LAVA)
    for k in range(d["spark"]):
        p.d([(30 + k * 7, 6 + (k % 2) * 5), (31 + k * 7, 6 + (k % 2) * 5)], EMBER)
    zs(s, 62, 14, d["z"])
    return s.finish()


# --------------------------------------------------------------------------- animations
_W = [0.0, 0.9, 1.8, 2.7, 3.6, 4.5]
ANIMS_MAGMANDER = {
    "idle": dict(fps=6, frames=[dict(wave=_W[i], flame=i % 2, spark=1 if i == 2 else 0, eyes="blink" if i == 4 else "open", hy=1 if i in (3, 4) else 0) for i in range(6)]),
    "walk": dict(fps=10, frames=[
        dict(wave=0.0, dy=0, a=(-2, 0), b=(2, 0), flame=0), dict(wave=1.6, dy=-1, a=(0, 0), b=(0, 2), flame=1),
        dict(wave=3.2, dy=0, a=(2, 0), b=(-2, 0), flame=0), dict(wave=4.8, dy=-1, a=(0, 2), b=(0, 0), flame=1)]),
    "sleep": dict(fps=2, frames=[dict(dy=2, hy=1, eyes="sleep", wave=0.4 * i, flame=-1, z=z) for i, z in enumerate((1, 2, 3, 2))]),
    "happy": dict(fps=10, frames=[
        dict(eyes="happy", wave=0, flame=1), dict(dy=-4, eyes="happy", wave=1.5, flame=0, spark=2, a=(0, 1.5), b=(0, 1.5)),
        dict(dy=-7, eyes="happy", wave=3, flame=1, spark=3, a=(0, 3), b=(0, 3)), dict(dy=-4, eyes="happy", wave=4.5, flame=0, spark=2),
        dict(eyes="happy", wave=6, flame=1), dict(dy=1, eyes="happy", wave=0, flame=0)]),
}
ANIMS_CALDERANDER = QUAD_ANIMS
