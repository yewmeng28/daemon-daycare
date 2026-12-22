"""Flying line.  Chirpuff (round chick, front view) -> Gustrel (swift swallow, side view, faces left)
-> Zephyrion (wind-bird with a feather crest and ribbon tail, faces left)."""
import math

from engine import Scene, ell, leaf, ramp
from evokit import Pen
from fx import zs, eyes_closed

SKY, SKY_D, SKY_L = "#8fcdf5", "#4f93d8", "#d6efff"
CREAM = "#fff6dc"
BEAK, FEET = "#ff9f3a", "#ff8a2e"
NAVY, TEAL = "#2f5fae", "#3fb6c4"
GOLD = "#f2c14e"
WINDW = "#eaf8ff"
INK = "#2a1d2e"
DEF = dict(dy=0, hy=0, a=(0, 0), b=(0, 0), eyes="open", wing=0, z=0, tail=0, spark=0)


def _eyes_closed(s, x, y, kind):
    eyes_closed(s, x, y, kind, 3)


# --------------------------------------------------------------------------- Chirpuff (front view)
def build_chirpuff(pose=None):
    d = {**DEF, **(pose or {})}
    dy, hy, wing = d["dy"], d["hy"], d["wing"]
    (adx, al), (bdx, bl) = d["a"], d["b"]
    s = Scene()
    # feet
    s.add(ell(18 + adx, 45 - al, 4, 2), ramp(FEET))
    s.add(ell(30 + bdx, 45 - bl, 4, 2), ramp(FEET))
    # tiny wings flap out to the sides
    s.add(leaf(8, 31 + dy - wing * 4, 8, 3.6, 205 - wing * 28, 0.2), ramp(SKY_D))
    s.add(leaf(40, 31 + dy - wing * 4, 8, 3.6, -25 + wing * 28, 0.2), ramp(SKY_D))
    # round puffball body with a cream belly
    body = ell(24, 29 + dy, 16, 15)
    s.add(body, ramp(SKY))
    s.add(ell(24, 37 + dy, 10.5, 8.2), ramp(CREAM), clip=lambda x, y: body(x, y) > 0)
    # feather tuft on top
    s.add(leaf(21, 10 + dy, 6, 1.9, -115, 0.3), ramp(SKY_D))
    s.add(leaf(26, 9 + dy, 6.5, 2.1, -80, 0.3), ramp(SKY_D))
    s.add(leaf(30.5, 11 + dy, 5.5, 1.8, -50, 0.3), ramp(SKY_D))
    fy = dy + hy
    for ex in (17, 29):
        if d["eyes"] == "open":
            s.rect(ex, 24 + fy, ex + 1, 28 + fy, INK)
            s.dots([(ex, 24 + fy), (ex, 25 + fy)], "#ffffff")
        else:
            _eyes_closed(s, ex - 1, 25 + fy, d["eyes"])
    s.add(leaf(24, 31 + fy, 3.4, 2.2, 90, 0.0), ramp(BEAK))        # tiny beak
    s.rect(13, 30 + fy, 14, 31 + fy, "#ff9fb8")
    s.rect(34, 30 + fy, 35, 31 + fy, "#ff9fb8")
    pts = [(4, 14), (44, 12), (2, 26), (46, 28), (24, 3)]
    for i in range(d["spark"]):
        s.dots([pts[i % len(pts)]], WINDW)
    zs(s, 36, 8, d["z"])
    return s.finish()


ANIMS_CHIRPUFF = {
    "idle": dict(fps=6, frames=[dict(), dict(wing=1), dict(wing=0, dy=-1), dict(wing=1, hy=1), dict(eyes="blink", hy=1), dict(wing=0)]),
    "walk": dict(fps=9, frames=[
        dict(dy=0, a=(-2, 0), b=(2, 0), wing=0), dict(dy=-2, a=(0, 1), b=(0, 1), wing=1), dict(dy=0, a=(2, 0), b=(-2, 0), wing=0), dict(dy=-2, a=(0, 1), b=(0, 1), wing=1)]),
    "sleep": dict(fps=2, frames=[dict(dy=3, hy=1, eyes="sleep", z=1), dict(dy=3, hy=2, eyes="sleep", z=2), dict(dy=3, hy=2, eyes="sleep", z=3), dict(dy=3, hy=1, eyes="sleep", z=2)]),
    "happy": dict(fps=10, frames=[
        dict(eyes="happy", wing=-1), dict(dy=-5, eyes="happy", wing=2, spark=2, a=(0, 2), b=(0, 2)), dict(dy=-9, eyes="happy", wing=-2, spark=4, a=(0, 3), b=(0, 3)),
        dict(dy=-5, eyes="happy", wing=2, spark=2, a=(0, 2), b=(0, 2)), dict(eyes="happy", wing=-1), dict(dy=1, eyes="happy")]),
}


# --------------------------------------------------------------------------- Gustrel (swallow, faces left)
def _bird_legs(p, d, x, y, col):
    (adx, al), (bdx, bl) = d["a"], d["b"]
    for dx, lift, shade in ((bdx, bl, "#d9741f"), (adx, al, col)):
        p.e(x + dx - (2 if shade != col else 0), y - lift, 1.1, 4.2, shade)
        p.e(x + dx - 1 - (2 if shade != col else 0), y + 4 - lift, 3, 1.2, shade)


def build_gustrel(pose=None):
    d = {**DEF, **(pose or {})}
    dy, dh, wing, tail = d["dy"], d["dy"] + d["hy"], d["wing"], d["tail"]
    s = Scene(68, 52)
    p = Pen(s, 2, 0)
    # far wing (behind the body)
    p.l(40, 26 + dy - wing * 3, 14, 5, -60 - wing * 18, SKY_D, 0.2)
    _bird_legs(p, d, 36, 40 + dy * 0.2, FEET)
    # forked tail
    p.l(60, 33 + dy + tail, 13, 2.6, 8 + tail * 3, NAVY, 0.2)
    p.l(60, 38 + dy - tail, 12, 2.4, 28 - tail * 3, TEAL, 0.2)
    # body: sleek teardrop, cream belly
    body = p.ie(36, 31 + dy, 17, 9.6, -6)
    p.e(36, 31 + dy, 17, 9.6, NAVY, ang=-6)
    p.e(34, 37 + dy, 14, 5.6, CREAM, clip=body, flat=True)
    p.e(36, 26 + dy, 11, 3.4, TEAL, clip=body, flat=True)
    # head, throat patch and beak
    p.e(17, 28 + dh, 8.6, 7.6, NAVY)
    p.e(15, 34 + dh, 6, 3.6, "#ff8a6a", clip=p.ie(17, 28 + dh, 8.6, 7.6), flat=True)
    p.l(7, 29 + dh, 7, 2.4, 180, BEAK, 0.0)
    if d["eyes"] == "open":
        p.r(14, 25 + dh, 15, 28 + dh, INK)
        p.d([(14, 25 + dh), (14, 26 + dh)], "#ffffff")
    else:
        _eyes_closed(s, 13 + p.ox, 26 + dh, d["eyes"])
    # near wing, flapping
    p.l(34, 27 + dy - wing * 4, 16, 6, -35 - wing * 22, SKY, 0.15)
    p.l(33, 27 + dy - wing * 4, 10, 2.6, -35 - wing * 22, SKY_L, 0.15)
    for i in range(d["spark"]):
        p.d([(8 + i * 8, 10 - (i % 2) * 4)], WINDW)
    zs(s, 24, 12, d["z"])
    return s.finish()


ANIMS_GUSTREL = {
    "idle": dict(fps=6, frames=[dict(), dict(wing=1, tail=1), dict(wing=0, tail=1), dict(hy=1, tail=0), dict(eyes="blink", hy=1), dict(wing=1, tail=-1)]),
    "walk": dict(fps=9, frames=[
        dict(dy=0, a=(-3, 0), b=(3, 0), wing=0, tail=1), dict(dy=-2, a=(0, 1), b=(0, 1), wing=2, tail=0), dict(dy=0, a=(3, 0), b=(-3, 0), wing=0, tail=-1), dict(dy=-2, a=(0, 1), b=(0, 1), wing=2, tail=0)]),
    "sleep": dict(fps=2, frames=[dict(dy=4, hy=2, eyes="sleep", wing=-2, z=1), dict(dy=4, hy=3, eyes="sleep", wing=-2, z=2), dict(dy=4, hy=3, eyes="sleep", wing=-2, z=3), dict(dy=4, hy=2, eyes="sleep", wing=-2, z=2)]),
    "happy": dict(fps=10, frames=[
        dict(eyes="happy", wing=-1), dict(dy=-5, eyes="happy", wing=3, spark=2, a=(0, 2), b=(0, 2)), dict(dy=-9, eyes="happy", wing=-2, spark=4, a=(0, 3), b=(0, 3)),
        dict(dy=-5, eyes="happy", wing=3, spark=2, a=(0, 2), b=(0, 2)), dict(eyes="happy", wing=-1), dict(dy=1, eyes="happy")]),
}


# --------------------------------------------------------------------------- Zephyrion (wind-bird, faces left)
def build_zephyrion(pose=None):
    d = {**DEF, **(pose or {})}
    dy, dh, wing, tail = d["dy"], d["dy"] + d["hy"], d["wing"], d["tail"]
    s = Scene(80, 72)
    p = Pen(s, 2, 0)
    # ribbon tail: wind-blown trail of feathers
    for i in range(7):
        x = 56 + i * 3.2
        y = 46 + dy + math.sin(i * 0.9 + tail) * 3 + i * 0.4
        p.e(x, y, 5 - i * 0.35, 2.6 - i * 0.12, SKY_L if i % 2 else SKY)
    p.l(70, 44 + dy + tail, 10, 2.2, -10 + tail * 4, TEAL, 0.2)
    # far wing
    p.l(46, 34 + dy - wing * 3, 22, 8, -62 - wing * 14, SKY_D, 0.15)
    # legs with golden talons
    _bird_legs(p, d, 40, 54 + dy * 0.2, GOLD)
    # body: stately, cream chest with a gem
    body = p.ie(44, 44 + dy, 20, 13, -8)
    p.e(44, 44 + dy, 20, 13, SKY_D, ang=-8)
    p.e(40, 52 + dy, 16, 7, CREAM, clip=body, flat=True)
    p.e(44, 36 + dy, 15, 4.6, SKY, clip=body, flat=True)
    p.e(30, 47 + dy, 2.6, 2.6, TEAL)
    p.e(30, 47 + dy, 1.2, 1.2, "#eaffff", flat=True)
    # neck, head, beak
    p.e(25, 38 + dh, 8, 9.4, SKY)
    p.e(20, 31 + dh, 9.4, 8.2, SKY_L)
    p.l(11, 34 + dh, 6.5, 2.0, 178, GOLD, 0.0)               # small sharp beak (not a duck's bill)
    p.d([(4, 35 + dh), (4, 36 + dh)], GOLD)                   # hooked tip
    p.e(15, 38 + dh, 5.6, 3.4, GOLD, clip=p.ie(20, 31 + dh, 9.4, 8.2), flat=True)
    # feather crest: a fan of leaves
    for i, ang in enumerate((-150, -128, -106, -84, -62)):
        rad = math.radians(ang)
        p.l(21 + math.cos(rad) * 9, 24 + dh + math.sin(rad) * 9 + (wing * 0.5), 9 - abs(i - 2) * 0.8, 2.4, ang, (SKY_L, TEAL, SKY, TEAL, SKY_L)[i], 0.2)
    if d["eyes"] == "open":
        p.r(17, 28 + dh, 19, 31 + dh, INK)
        p.d([(17, 28 + dh), (18, 28 + dh), (17, 29 + dh)], "#ffffff")
        p.d([(18, 31 + dh)], GOLD)
    else:
        _eyes_closed(s, 16 + p.ox, 29 + dh, d["eyes"])
    # near wing, big and half open, with wind swirls
    p.l(44, 36 + dy - wing * 5, 26, 10, -38 - wing * 20, SKY, 0.15)
    p.l(42, 36 + dy - wing * 5, 17, 4, -38 - wing * 20, SKY_L, 0.15)
    p.l(52, 34 + dy - wing * 5, 14, 3, -22 - wing * 20, TEAL, 0.15)
    for i in range(d["spark"]):
        x = 10 + i * 9
        p.d([(x, 12 - (i % 2) * 4), (x + 1, 12 - (i % 2) * 4)], WINDW)
    zs(s, 30, 8, d["z"])
    return s.finish()


ANIMS_ZEPHYRION = {
    "idle": dict(fps=6, frames=[dict(), dict(wing=1, tail=1, spark=1), dict(wing=0, tail=2), dict(hy=1, tail=1, spark=1), dict(eyes="blink", hy=1), dict(wing=1, tail=-1)]),
    "walk": dict(fps=8, frames=[
        dict(dy=0, a=(-3, 0), b=(3, 0), wing=0, tail=1), dict(dy=-2, a=(0, 1), b=(0, 1), wing=2, tail=0, spark=1), dict(dy=0, a=(3, 0), b=(-3, 0), wing=0, tail=-1), dict(dy=-2, a=(0, 1), b=(0, 1), wing=2, tail=0, spark=1)]),
    "sleep": dict(fps=2, frames=[dict(dy=5, hy=2, eyes="sleep", wing=-2, z=1), dict(dy=5, hy=3, eyes="sleep", wing=-2, z=2), dict(dy=5, hy=3, eyes="sleep", wing=-2, z=3), dict(dy=5, hy=2, eyes="sleep", wing=-2, z=2)]),
    "happy": dict(fps=10, frames=[
        dict(eyes="happy", wing=-1), dict(dy=-5, eyes="happy", wing=3, spark=3, a=(0, 2), b=(0, 2)), dict(dy=-10, eyes="happy", wing=-2, spark=5, a=(0, 4), b=(0, 4)),
        dict(dy=-5, eyes="happy", wing=3, spark=3, a=(0, 2), b=(0, 2)), dict(eyes="happy", wing=-1), dict(dy=1, eyes="happy")]),
}
