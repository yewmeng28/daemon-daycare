"""Krambit line.  Krambit (round crab) -> Krambrine (wider armoured crab, big blades, a young conch sprouting,
64x58) -> Krambarnacle (king crab carrying a tall pearly conch tower, 80x72).  All front view."""
from engine import Scene, ell, leaf, minus, inside, ramp_w
from evokit import Pen
from fx import zs
from krambit import ANIMS as KRAMBIT_ANIMS

CORAL, DCORAL, SAND = "#ee7b62", "#c8503c", "#efd9a0"
INK = "#2a1d2e"
DEF = dict(dy=0, big=0, small=0, legs=0, tail=0, eyes="open", tuck=0, z=0, glow=0)


PEARL, ROSE, GOLD = "#f6d5dc", "#e58aa3", "#ffc83a"


def _conch(s, whorls, tip, dy):
    """Pearly spiral shell. Rose stripe + gold rim are flat layers added per whorl, so anything drawn later covers them."""
    for cx, cy, rx, ry in whorls:
        cy += dy
        whorl = ell(cx, cy, rx, ry)
        s.add(whorl, PEARL)
        s.add(minus(ell(cx, cy + ry * .22, rx * .94, ry * .8), ell(cx, cy + ry * .22 - 1.8, rx * .94, ry * .8)), ROSE, clip=inside(whorl), flat=True)
        s.add(minus(whorl, ell(cx, cy + 1.5, rx, ry)), GOLD, flat=True)
    tx, ty, ra = tip
    s.add(leaf(tx, ty + dy, ra, 3.0, -90, .3), PEARL)


def _eyeball(p, ex, ey, r, d, lid=True):
    if d["eyes"] == "open":
        p.e(ex + .5, ey, r, r, "#fdfdf5", rz=r - .2)
        p.r(ex - 1, ey - 1, ex, ey + 2, INK)
        p.d([(ex - 1, ey - 1), (ex - 1, ey)], "#ffffff")
        if lid:
            p.d([(ex + i, ey - int(r) + 1) for i in range(-int(r) + 2, int(r))], INK)
    else:
        p.e(ex + .5, ey + 1, r - .2, r - 1.2, "#fdfdf5", rz=2.2)
        pts = {"happy": [(ex - 1, ey + 2), (ex, ey + 1), (ex + 1, ey + 1), (ex + 2, ey + 2)],
               "sleep": [(ex - 1, ey + 1), (ex, ey + 2), (ex + 1, ey + 2), (ex + 2, ey + 1)],
               "blink": [(ex - 1, ey + 1), (ex, ey + 1), (ex + 1, ey + 1), (ex + 2, ey + 1)]}[d["eyes"]]
        p.d(pts, INK)


# --------------------------------------------------------------------------- Krambrine
def build_krambrine(pose=None):
    """Stage 2: a wider, armoured Krambit with bigger blades and a young conch shell sprouting on its back."""
    d = {**DEF, **(pose or {})}
    dy, big, small, lg, tuck = d["dy"], d["big"], d["small"], d["legs"], d["tuck"]
    TEAL, DEEP = "#2a9fb2", "#2b6fc0"
    s = Scene(64, 58)
    p = Pen(s, 0, 0)
    t = tuck * 7
    for i, (y, a) in enumerate([(46, -28), (51, -12), (56, 6)]):
        ph = lg if i % 2 == 0 else -lg
        lift, sx = (1.7 if ph > 0 else 0), ph * 1.8
        p.e(9 - i * .5 - sx, y - lift + dy * .5, 7.4, 2.5, CORAL, a)
        p.e(55 + i * .5 + sx, y - lift + dy * .5, 7.4, 2.5, CORAL, -a)
    _conch(s, [(32, 30 + dy, 11, 9), (33, 21 + dy, 7.4, 6.4)], (33, 14.5, 5.6), 0)
    body = p.ie(32, 44 + dy, 19.5, 11.5)
    p.e(32, 44 + dy, 19.5, 11.5, TEAL)
    p.e(32, 52 + dy, 19.5, 6.5, DEEP, clip=lambda x, y: body(x, y) and y > 49 + dy)
    p.e(26, 39 + dy, 7, 2.6, "#74e3d6", clip=body)
    p.e(32, 54 + dy * .5, 11, 2.4, SAND)
    ey = tuck * 3 + dy
    p.e(26, 39 + ey, 1.9, 4.2 - tuck, CORAL)
    p.e(38, 39 + ey, 1.9, 4.2 - tuck, CORAL)
    _eyeball(p, 26, 34 + ey, 4, d, lid=False)
    _eyeball(p, 38, 34 + ey, 4, d, lid=False)
    if d["eyes"] == "sleep":
        p.d([(30, 47 + dy), (31, 47 + dy), (32, 47 + dy), (33, 47 + dy)], INK)
    else:
        p.d([(28, 46 + dy), (29, 47 + dy), (30, 47 + dy), (31, 47 + dy), (32, 47 + dy), (33, 47 + dy), (34, 47 + dy), (35, 46 + dy)], INK)
    p.r(20, 46 + dy, 21, 47 + dy, "#ff9fa0")
    p.r(43, 46 + dy, 44, 47 + dy, "#ff9fa0")
    p.e(15.5, 42 + dy + t * .5, 3.4, 5.4, CORAL, -30)
    s.add(minus(ell(11, 29 - big + dy + t, 10.8, 12.6), ell(17.6, 22.6 - big + dy + t, 9.6, 11.2)), ramp_w("#e8644e"))
    p.e(48.5, 42.5 + dy + t * .5, 3, 4.6, CORAL, 30)
    s.add(minus(ell(53, 32 - small + dy + t, 8.8, 10.4), ell(47.4, 26.6 - small + dy + t, 7.8, 9.2)), ramp_w("#e8644e"))
    p.d([(5, 17 - big + dy + t), (5, 18 - big + dy + t), (6, 18 - big + dy + t)], GOLD)
    zs(s, 46, 12, d["z"])
    return s.finish()


# --------------------------------------------------------------------------- Krambarnacle
def build_krambarnacle(pose=None):
    """Hermit-style king crab: smooth armoured body, a tall pearly conch shell on its back, two huge blades."""
    d = {**DEF, **(pose or {})}
    dy, big, small, lg, tuck = d["dy"], d["big"], d["small"], d["legs"], d["tuck"]
    TEAL, DEEP = "#2a8fb0", "#25569f"
    s = Scene(80, 72)
    p = Pen(s, 0, 0)
    t = tuck * 8
    # legs: three thick ones per side
    for i, (y, a) in enumerate([(54, -28), (60, -12), (66, 6)]):
        ph = lg if i % 2 == 0 else -lg
        lift, sx = (1.8 if ph > 0 else 0), ph * 2
        p.e(11 - i * .6 - sx, y - lift + dy * .5, 8.6, 2.9, CORAL, a)
        p.e(69 + i * .6 + sx, y - lift + dy * .5, 8.6, 2.9, CORAL, -a)
    # the conch shell (drawn before the body and eyes, so they sit in front of it)
    _conch(s, [(40, 40, 17, 13.5), (41, 27, 12.5, 10.2), (42, 17, 8.6, 7.6)], (42.5, 8, 7.5), dy)
    # armoured body
    body = p.ie(40, 57 + dy, 22, 13.5)
    p.e(40, 57 + dy, 22, 13.5, TEAL)
    p.e(40, 66 + dy, 22, 7, DEEP, clip=lambda x, y: body(x, y) and y > 62 + dy)
    p.e(32, 51 + dy, 9, 3, "#74d6e6", clip=body)
    p.e(40, 67 + dy * .5, 13, 2.8, SAND)
    p.d([(34, 55 + dy), (35, 55 + dy), (45, 55 + dy), (46, 55 + dy)], "#9fe9f2")
    # eyes on short stalks, in front of the shell
    ey = tuck * 3 + dy
    p.e(33, 47 + ey, 2.1, 5 - tuck, CORAL)
    p.e(47, 47 + ey, 2.1, 5 - tuck, CORAL)
    _eyeball(p, 33, 41 + ey, 4.4, d, lid=False)
    _eyeball(p, 47, 41 + ey, 4.4, d, lid=False)
    # smile + blush
    if d["eyes"] == "sleep":
        p.d([(37, 60 + dy), (38, 60 + dy), (39, 60 + dy), (40, 60 + dy), (41, 60 + dy), (42, 60 + dy)], INK)
    else:
        p.d([(35, 59 + dy), (36, 60 + dy), (37, 60 + dy), (38, 60 + dy), (39, 60 + dy), (40, 60 + dy), (41, 60 + dy), (42, 60 + dy), (43, 60 + dy), (44, 59 + dy)], INK)
    p.r(27, 59 + dy, 29, 60 + dy, "#ff9fa0")
    p.r(51, 59 + dy, 53, 60 + dy, "#ff9fa0")
    # two huge crescent blades with gold tips
    p.e(19.5, 54 + dy + t * .5, 4.6, 7.4, CORAL, -30)
    s.add(minus(ell(15, 34 - big + dy + t, 14.6, 17), ell(24, 26 - big + dy + t, 13, 15)), ramp_w("#e8644e"))
    p.e(60.5, 54.5 + dy + t * .5, 4, 6, CORAL, 30)
    s.add(minus(ell(66, 40 - small + dy + t, 11.6, 13.6), ell(60, 34.4 - small + dy + t, 10, 11.6)), ramp_w("#e8644e"))
    p.d([(9, 17 - big + dy + t), (9, 18 - big + dy + t), (10, 18 - big + dy + t), (10, 19 - big + dy + t)], GOLD)
    p.d([(72, 28 - small + dy + t), (72, 29 - small + dy + t), (73, 29 - small + dy + t)], GOLD)
    zs(s, 56, 8, d["z"])
    return s.finish()


# --------------------------------------------------------------------------- animations
ANIMS_KRAMBRINE = KRAMBIT_ANIMS
ANIMS_KRAMBARNACLE = {k: dict(fps=v["fps"], frames=[{**f, "glow": i} for i, f in enumerate(v["frames"])]) for k, v in KRAMBIT_ANIMS.items()}
