"""Electric line.  Fuzzap (static-wool lamb, front view) -> Voltram (crackling ram, side view, faces left)
-> Tempestram (storm-cloud colossus ram, faces left)."""
import math

from engine import Scene, ell, minus, leaf, ramp
from evokit import Pen
from fx import zs, eyes_closed

WOOL, WOOL_L = "#ffe27a", "#fff3b8"
VIOLET, VIOLET_D = "#7b6cf0", "#4b3fb0"
GOLD, CYAN, BOLT = "#ffd23a", "#7fe8ff", "#fff7a0"
CLOUD, CLOUD_D = "#5a5fa8", "#3c4080"
INK = "#2a1d2e"
DEF = dict(dy=0, hy=0, a=(0, 0), b=(0, 0), eyes="open", spark=0, z=0, tail=0, flick=0)

BOLT_S = [(0, 0), (1, 0), (0, 1), (-1, 2), (0, 2), (-1, 3), (-2, 4), (-1, 4), (0, 3)]
BOLT_L = [(0, 0), (1, 0), (2, 0), (1, 1), (0, 2), (1, 2), (0, 3), (-1, 4), (0, 4)]


def bolt(target, x, y, col, big=False, flip=1):
    """small zig-zag lightning bolt with its top at (x, y); works on a Scene or a Pen"""
    pts = [(x + flip * px, y + py) for px, py in (BOLT_L if big else BOLT_S)]
    (target.d if isinstance(target, Pen) else target.dots)(pts, col)


def _eyes_closed(s, x, y, kind):
    eyes_closed(s, x, y, kind, 3)


# --------------------------------------------------------------------------- Fuzzap
def build_fuzzap(pose=None):
    d = {**DEF, **(pose or {})}
    dy, hy = d["dy"], d["hy"]
    (adx, al), (bdx, bl) = d["a"], d["b"]
    s = Scene()
    s.add(ell(17 + adx, 45 - al, 4.4, 2.4), ramp(VIOLET_D))
    s.add(ell(31 + bdx, 45 - bl, 4.4, 2.4), ramp(VIOLET_D))
    # ears + little horns behind the wool
    s.add(leaf(8.5, 24 + dy, 5.6, 2.8, 195, 0.2), ramp(VIOLET))
    s.add(leaf(39.5, 24 + dy, 5.6, 2.8, -15, 0.2), ramp(VIOLET))
    s.add(leaf(16, 15 + dy, 5.5, 2.2, -125, 0.3), ramp(GOLD))
    s.add(leaf(32, 15 + dy, 5.5, 2.2, -55, 0.3), ramp(GOLD))
    # fluffy wool body made of overlapping puffs
    s.add(ell(24, 30 + dy, 15.5, 13.5), ramp(WOOL))
    for x, y, r in [(10, 24, 4.6), (38, 24, 4.6), (13, 17, 4.4), (35, 17, 4.4), (24, 14, 5.2), (9, 33, 4), (39, 33, 4)]:
        s.add(ell(x, y + dy, r, r * 0.9), ramp(WOOL))
    # face
    fy = dy + hy
    s.add(ell(24, 32 + fy, 10, 8.4), ramp(VIOLET))
    for ex in (18, 28):
        if d["eyes"] == "open":
            s.rect(ex, 28 + fy, ex + 1, 31 + fy, INK)
            s.dots([(ex, 28 + fy), (ex, 29 + fy)], "#ffffff")
        else:
            _eyes_closed(s, ex - 1, 29 + fy, d["eyes"])
    s.dots([(22, 35 + fy), (23, 36 + fy), (24, 36 + fy), (25, 36 + fy), (26, 35 + fy)], INK)
    s.rect(15, 33 + fy, 16, 34 + fy, "#ff9fb8")
    s.rect(31, 33 + fy, 32, 34 + fy, "#ff9fb8")
    # static crackle: a bolt tuft on the forehead + drifting sparks
    bolt(s, 25, 5 + dy, BOLT)
    pts = [(6, 14), (42, 12), (4, 28), (44, 30), (24, 2), (10, 8), (38, 6)]
    for i in range(d["spark"]):
        s.dots([pts[i % len(pts)]], CYAN if i % 2 == 0 else BOLT)
    zs(s, 36, 10, d["z"])
    return s.finish()


ANIMS_FUZZAP = {
    "idle": dict(fps=6, frames=[
        dict(), dict(spark=1), dict(spark=2, dy=-1), dict(spark=1, hy=1), dict(eyes="blink", hy=1), dict(spark=2)]),
    "walk": dict(fps=8, frames=[
        dict(dy=0, a=(-2, 0), b=(2, 0)), dict(dy=-1, a=(0, 0), b=(0, 2)), dict(dy=0, a=(2, 0), b=(-2, 0)), dict(dy=-1, a=(0, 2), b=(0, 0))]),
    "sleep": dict(fps=2, frames=[
        dict(dy=3, hy=1, eyes="sleep", z=1), dict(dy=3, hy=2, eyes="sleep", z=2), dict(dy=3, hy=2, eyes="sleep", z=3), dict(dy=3, hy=1, eyes="sleep", z=2)]),
    "happy": dict(fps=10, frames=[
        dict(eyes="happy", spark=1), dict(dy=-4, eyes="happy", spark=3, a=(0, 1), b=(0, 1)), dict(dy=-7, eyes="happy", spark=5, a=(0, 2), b=(0, 2)),
        dict(dy=-4, eyes="happy", spark=3, a=(0, 1), b=(0, 1)), dict(eyes="happy", spark=1), dict(dy=1, eyes="happy")]),
}


# --------------------------------------------------------------------------- shared quadruped legs
def _legs(p, d, xs, ytop, hh, col, dark):
    """xs = (far-hind, far-front, near-hind, near-front); a = front pair, b = hind pair"""
    (adx, al), (bdx, bl) = d["a"], d["b"]
    for x, dx, lift in ((xs[0], bdx, bl), (xs[1], adx, al)):
        p.e(x + dx, ytop + hh * 0.5 - lift, 2.6, hh * 0.5 + 1, dark)
    for x, dx, lift in ((xs[2], bdx, bl), (xs[3], adx, al)):
        p.e(x + dx, ytop + hh * 0.5 - lift, 3, hh * 0.5 + 1, col)
        p.e(x + dx - 0.5, ytop + hh + 0.8 - lift, 3.6, 1.8, dark)


# --------------------------------------------------------------------------- Voltram (ram, faces left)
def build_voltram(pose=None):
    d = {**DEF, **(pose or {})}
    dy, dh, fl, tail = d["dy"], d["dy"] + d["hy"], d["flick"], d["tail"]
    s = Scene(68, 52)
    p = Pen(s, 2, 0)
    # far legs are x-mirrored: far-front sits near the head, far-hind near the tail
    _legs(p, d, (30, 50, 26, 46), 36, 11, VIOLET, VIOLET_D)
    bolt(p, 62, 22 + dy + tail, BOLT, big=True, flip=-1)
    # body: a big wool mass of puffs
    p.e(38, 30 + dy, 17.5, 11.5, WOOL)
    for x, y, r in [(24, 24, 6), (32, 21, 6.4), (41, 20, 6.4), (50, 23, 6), (55, 30, 5.4), (23, 33, 5.4), (30, 38, 5), (43, 38, 5), (52, 36, 5)]:
        p.e(x, y + dy, r, r * 0.9, WOOL)
    p.e(40, 25 + dy, 5.5, 2.6, WOOL_L, clip=p.ie(38, 30 + dy, 17.5, 11.5), flat=True)
    # neck + head (violet face) and a curled gold horn
    p.e(19, 29 + dh, 7, 8, WOOL)
    p.e(13, 31 + dh, 9, 7.2, VIOLET)
    p.e(7, 34 + dh, 5.4, 3.8, "#9b8dff")
    s.add(minus(ell(15 + p.ox, 25 + dh, 8, 8), ell(17.5 + p.ox, 25.5 + dh, 5, 5)), ramp(GOLD))
    p.e(20, 26 + dh, 3.6, 2, VIOLET_D, ang=-30)
    if d["eyes"] == "open":
        p.r(11, 28 + dh, 12, 31 + dh, INK)
        p.d([(11, 28 + dh), (11, 29 + dh)], "#ffffff")
    else:
        _eyes_closed(s, 10 + p.ox, 29 + dh, d["eyes"])
    p.d([(3, 35 + dh), (4, 36 + dh), (5, 36 + dh), (1, 34 + dh)], INK)
    pts = [(8, 12), (14, 8), (22, 12), (4, 20), (24, 5)]
    for i in range(d["spark"] + (1 if fl else 0)):
        x, y = pts[i % len(pts)]
        p.d([(x, y + dy)], CYAN if i % 2 else BOLT)
    zs(s, 24, 14, d["z"])
    return s.finish()


ANIMS_VOLTRAM = {
    "idle": dict(fps=6, frames=[dict(), dict(spark=1, tail=-1), dict(spark=2, tail=-1, flick=1), dict(spark=1, hy=1), dict(eyes="blink", hy=1), dict(spark=2, tail=1)]),
    "walk": dict(fps=8, frames=[
        dict(dy=0, a=(-3, 0), b=(3, 0), tail=-1), dict(dy=-1, a=(0, 0), b=(0, 3), tail=0, spark=1),
        dict(dy=0, a=(3, 0), b=(-3, 0), tail=1), dict(dy=-1, a=(0, 3), b=(0, 0), tail=0, spark=1)]),
    "sleep": dict(fps=2, frames=[dict(dy=4, hy=2, eyes="sleep", z=1), dict(dy=4, hy=3, eyes="sleep", z=2), dict(dy=4, hy=3, eyes="sleep", z=3), dict(dy=4, hy=2, eyes="sleep", z=2)]),
    "happy": dict(fps=10, frames=[
        dict(eyes="happy", spark=1), dict(dy=-4, eyes="happy", spark=3, a=(0, 1.5), b=(0, 1.5)), dict(dy=-7, eyes="happy", spark=5, a=(0, 3), b=(0, 3)),
        dict(dy=-4, eyes="happy", spark=3, a=(0, 1.5), b=(0, 1.5)), dict(eyes="happy", spark=1), dict(dy=1, eyes="happy")]),
}


# --------------------------------------------------------------------------- Tempestram (colossus, faces left)
def _arc(p, x0, y0, x1, y1, ph, col):
    """jagged lightning arc between two points; `ph` re-rolls the zig-zag so it crackles"""
    n = int(max(abs(x1 - x0), abs(y1 - y0)))
    pts = []
    for t in range(n + 1):
        f = t / max(n, 1)
        off = math.sin(t * 1.7 + ph * 2.3) * 2.2 * math.sin(f * math.pi)
        pts.append((x0 + (x1 - x0) * f + off * 0.4, y0 + (y1 - y0) * f + off))
    p.d(pts, col)


def build_tempestram(pose=None):
    d = {**DEF, **(pose or {})}
    dy, dh, fl, tail = d["dy"], d["dy"] + d["hy"], d["flick"], d["tail"]
    s = Scene(80, 72)
    p = Pen(s, 2, 0)
    _legs(p, d, (38, 62, 34, 58), 52, 17, CLOUD, CLOUD_D)
    bolt(p, 74, 32 + dy + tail, BOLT, big=True, flip=-1)
    bolt(p, 73, 37 + dy + tail, GOLD, big=True, flip=-1)
    # body wool: storm blue with a glowing underside
    p.e(46, 44 + dy, 22, 14.5, CLOUD)
    p.e(46, 52 + dy, 19, 6, "#7d82d6", clip=p.ie(46, 44 + dy, 22, 14.5), flat=True)
    for x, y, r in [(30, 34, 8), (42, 30, 8.4), (54, 30, 8.4), (64, 36, 7.4), (28, 46, 7), (38, 54, 6.6), (56, 54, 6.6), (66, 48, 6.4)]:
        p.e(x, y + dy, r, r * 0.9, CLOUD)
    for x, y in [(34, 28), (46, 25), (58, 27), (66, 33), (26, 40)]:
        p.e(x, y + dy, 3, 1.6, BOLT, flat=True)
    # storm-cloud mane around the neck
    for x, y, r, c in [(22, 26, 8.4, CLOUD_D), (30, 22, 8, CLOUD), (16, 36, 7.4, CLOUD_D), (26, 42, 7, CLOUD), (36, 18, 6.6, CLOUD_D)]:
        p.e(x, y + dh, r, r * 0.85, c)
    p.e(15, 36 + dh, 10.4, 8.4, VIOLET)
    p.e(8, 39 + dh, 6.2, 4.4, "#9b8dff")
    # great gold horns with glowing tips
    s.add(minus(ell(20 + p.ox, 26 + dh, 12, 12), ell(23.5 + p.ox, 27 + dh, 8, 8)), ramp(GOLD))
    s.add(minus(ell(26 + p.ox, 20 + dh, 8, 8), ell(28.5 + p.ox, 20.5 + dh, 4.6, 4.6)), ramp(GOLD))
    p.e(7, 22 + dh, 2.4, 2.4, BOLT, flat=True)
    p.e(31, 12 + dh, 2.2, 2.2, BOLT, flat=True)
    if d["spark"] or fl:
        _arc(p, 7, 22 + dh, 18, 14 + dh, d["spark"] + fl, BOLT)
        _arc(p, 31, 12 + dh, 40, 6 + dh, d["spark"] + fl + 2, CYAN)
    if d["eyes"] == "open":
        p.r(11, 33 + dh, 13, 37 + dh, INK)
        p.d([(11, 33 + dh), (12, 33 + dh), (11, 34 + dh)], "#ffffff")
        p.d([(12, 37 + dh), (13, 37 + dh)], BOLT)
    else:
        _eyes_closed(s, 10 + p.ox, 34 + dh, d["eyes"])
    p.d([(3, 41 + dh), (4, 42 + dh), (5, 42 + dh), (6, 42 + dh), (1, 39 + dh), (2, 39 + dh)], INK)
    zs(s, 30, 8, d["z"])
    return s.finish()


ANIMS_TEMPESTRAM = {
    "idle": dict(fps=6, frames=[dict(spark=1), dict(tail=-1, flick=1), dict(spark=1, tail=-1), dict(hy=1, flick=1), dict(eyes="blink", hy=1), dict(spark=1, tail=1)]),
    "walk": dict(fps=8, frames=[
        dict(dy=0, a=(-4, 0), b=(4, 0), tail=-1, spark=1), dict(dy=-1, a=(0, 0), b=(0, 4)), dict(dy=0, a=(4, 0), b=(-4, 0), tail=1, spark=1), dict(dy=-1, a=(0, 4), b=(0, 0))]),
    "sleep": dict(fps=2, frames=[dict(dy=5, hy=2, eyes="sleep", z=1), dict(dy=5, hy=3, eyes="sleep", z=2), dict(dy=5, hy=3, eyes="sleep", z=3), dict(dy=5, hy=2, eyes="sleep", z=2)]),
    "happy": dict(fps=10, frames=[
        dict(eyes="happy", spark=1), dict(dy=-4, eyes="happy", spark=2, a=(0, 2), b=(0, 2)), dict(dy=-8, eyes="happy", spark=3, a=(0, 4), b=(0, 4)),
        dict(dy=-4, eyes="happy", spark=2, a=(0, 2), b=(0, 2)), dict(eyes="happy", spark=1), dict(dy=1, eyes="happy")]),
}
