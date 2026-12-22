"""Bug line.  Dotlet (round ladybird-style beetle, front view) -> Stagarab (emerald stag beetle, side view, faces left)
-> Titanthorn (colossal bronze rhino beetle with amber gems, faces left)."""
import math

from engine import Scene, ell, leaf, minus, ramp
from evokit import Pen
from fx import zs, eyes_closed

RED, RED_D = "#e0443c", "#a82a3a"
CREAM = "#fff0cf"
EMERALD, EMERALD_D, GILT = "#2fb88a", "#1b7a6a", "#f2c14e"
BRONZE, BRONZE_D, BRONZE_L = "#8a5a32", "#5a3a22", "#c28a52"
AMBER = "#ffb02e"
WING = "#dff6ff"
INK = "#2a1d2e"
DEF = dict(dy=0, hy=0, a=(0, 0), b=(0, 0), eyes="open", wing=0, z=0, feel=0, spark=0)


def _eyes_closed(s, x, y, kind):
    eyes_closed(s, x, y, kind, 3)


# --------------------------------------------------------------------------- Dotlet (front view)
def build_dotlet(pose=None):
    d = {**DEF, **(pose or {})}
    dy, hy, wing, feel = d["dy"], d["hy"], d["wing"], d["feel"]
    (adx, al), (bdx, bl) = d["a"], d["b"]
    s = Scene()
    # tiny wings peeking out when it flutters (happy)
    if wing:
        s.add(leaf(9, 22 + dy, 9, 3.4, 200 - wing * 18, 0.1), ramp(WING))
        s.add(leaf(39, 22 + dy, 9, 3.4, -20 + wing * 18, 0.1), ramp(WING))
    # legs: three per side, alternating
    for i, y in enumerate((36, 40, 44)):
        lift = (al if i % 2 == 0 else bl)
        s.add(ell(9 - i * 0.5 + (adx if i % 2 == 0 else bdx), y - lift, 4.4, 1.5, -20 + i * 18), ramp(INK))
        s.add(ell(39 + i * 0.5 - (adx if i % 2 == 0 else bdx), y - lift, 4.4, 1.5, 20 - i * 18), ramp(INK))
    # antennae with knobs
    sway = feel
    s.add(leaf(18 + sway, 12 + dy + hy, 6, 1.1, -115, 0.2), ramp(INK))
    s.add(leaf(30 - sway, 12 + dy + hy, 6, 1.1, -65, 0.2), ramp(INK))
    s.add(ell(15.5 + sway * 1.5, 7 + dy + hy, 2, 2), ramp(AMBER))
    s.add(ell(32.5 - sway * 1.5, 7 + dy + hy, 2, 2), ramp(AMBER))
    # shell (dome) with centre seam and dots
    shell = ell(24, 28 + dy, 17, 15.5)
    s.add(shell, ramp(RED))
    s.rect(24, 15 + dy, 24, 40 + dy, RED_D)
    for x, y, r in [(15, 24, 2.4), (33, 24, 2.4), (13, 33, 2), (35, 33, 2), (19, 18, 1.8), (29, 18, 1.8)]:
        s.add(ell(x, y + dy, r, r), INK, flat=True)
    s.add(ell(16, 20 + dy, 3.4, 1.8, -35), "#ff9a8f", clip=lambda x, y: shell(x, y) > 0, flat=True)  # sheen
    # head: cream face at the front
    s.add(ell(24, 36 + dy + hy, 11, 8.2), ramp(CREAM))
    fy = dy + hy
    for ex in (18, 28):
        if d["eyes"] == "open":
            s.rect(ex, 33 + fy, ex + 1, 36 + fy, INK)
            s.dots([(ex, 33 + fy), (ex, 34 + fy)], "#ffffff")
        else:
            _eyes_closed(s, ex - 1, 34 + fy, d["eyes"])
    s.dots([(22, 39 + fy), (23, 40 + fy), (24, 40 + fy), (25, 40 + fy), (26, 39 + fy)], INK)
    s.rect(15, 38 + fy, 16, 39 + fy, "#ff9fb8")
    s.rect(32, 38 + fy, 33, 39 + fy, "#ff9fb8")
    pts = [(5, 12), (43, 10), (3, 26), (45, 28)]
    for i in range(d["spark"]):
        s.dots([pts[i % len(pts)]], "#fff7a0")
    zs(s, 36, 10, d["z"])
    return s.finish()


ANIMS_DOTLET = {
    "idle": dict(fps=6, frames=[dict(), dict(feel=1), dict(feel=2, dy=-1), dict(feel=1, hy=1), dict(eyes="blink", hy=1), dict(feel=-1)]),
    "walk": dict(fps=9, frames=[
        dict(dy=0, a=(-2, 0), b=(2, 0), feel=1), dict(dy=-1, a=(0, 0), b=(0, 2), feel=0), dict(dy=0, a=(2, 0), b=(-2, 0), feel=-1), dict(dy=-1, a=(0, 2), b=(0, 0), feel=0)]),
    "sleep": dict(fps=2, frames=[dict(dy=3, hy=1, eyes="sleep", z=1), dict(dy=3, hy=2, eyes="sleep", z=2), dict(dy=3, hy=2, eyes="sleep", z=3), dict(dy=3, hy=1, eyes="sleep", z=2)]),
    "happy": dict(fps=10, frames=[
        dict(eyes="happy", wing=1), dict(dy=-4, eyes="happy", wing=-1, spark=2), dict(dy=-7, eyes="happy", wing=1, spark=3),
        dict(dy=-4, eyes="happy", wing=-1, spark=2), dict(eyes="happy", wing=1), dict(dy=1, eyes="happy")]),
}


# --------------------------------------------------------------------------- shared six-legged side-view helpers
def _bug_legs(p, d, xs, y, ln, col, dark):
    """three leg pairs (front, mid, hind); a/b alternate; far legs darker"""
    (adx, al), (bdx, bl) = d["a"], d["b"]
    ph = [(adx, al), (bdx, bl), (adx, al)]
    for i, x in enumerate(xs):
        dx, lift = ph[i]
        p.l(x - 3 + dx, y - lift - 2, 8, 1.5, 100 + i * 8, dark)          # far leg
    for i, x in enumerate(xs):
        dx, lift = ph[(i + 1) % 3]
        p.l(x + dx, y - lift, 8.5, 1.9, 82 - i * 6, col)
        p.e(x + dx + (2 - i), y + 7.2 - lift, 2.6, 1.3, dark)


# --------------------------------------------------------------------------- Stagarab (stag beetle, faces left)
def build_stagarab(pose=None):
    d = {**DEF, **(pose or {})}
    dy, dh, wing, feel = d["dy"], d["dy"] + d["hy"], d["wing"], d["feel"]
    s = Scene(68, 52)
    p = Pen(s, 2, 0)
    # wings behind the shell
    if wing:
        p.l(46, 22 + dy, 15, 4.6, -35 - wing * 14, WING)
    _bug_legs(p, d, (28, 38, 48), 38 + dy * 0.3, 9, EMERALD_D, "#0f4a44")
    # abdomen + wing cases (elytra) with gilt edge and seam
    p.e(46, 31 + dy, 17, 11.5, EMERALD)
    p.e(46, 36 + dy, 15, 5, "#7fe6c0", clip=p.ie(46, 31 + dy, 17, 11.5), flat=True)
    p.r(32, 31 + dy, 62, 31 + dy, EMERALD_D)
    p.e(46, 31 + dy, 17, 11.5, EMERALD)
    p.d([(34, 23 + dy), (38, 21 + dy), (44, 20 + dy), (50, 20 + dy), (56, 22 + dy), (60, 25 + dy)], GILT)
    for x, y in [(40, 27), (47, 26), (54, 28)]:
        p.d([(x, y + dy), (x + 1, y + dy)], "#bff5e0")
    # pronotum (thorax shield) and head
    p.e(27, 29 + dy, 8.6, 8.4, EMERALD_D)
    p.e(25, 26 + dy, 3.6, 1.8, "#4fe0b0", flat=True)
    p.e(15, 31 + dh, 8.4, 6.8, "#16594f")
    # great curved mandibles
    p.l(6, 25 + dh, 11, 2.6, 215 - feel * 4, GILT, 0.2)
    p.l(6, 36 + dh, 10, 2.4, 150 + feel * 4, "#d99a2e", 0.2)
    # antennae
    p.l(14, 22 + dh, 8, 1.1, -130 + feel * 8, INK, 0.2)
    p.e(7, 17 + dh, 1.8, 1.8, AMBER)
    # eye
    if d["eyes"] == "open":
        p.r(13, 28 + dh, 15, 31 + dh, INK)
        p.d([(13, 28 + dh), (14, 28 + dh), (13, 29 + dh)], "#ffffff")
    else:
        _eyes_closed(s, 12 + p.ox, 29 + dh, d["eyes"])
    for i in range(d["spark"]):
        p.d([(6 + i * 7, 12 - (i % 2) * 3)], "#fff7a0")
    zs(s, 24, 14, d["z"])
    return s.finish()


ANIMS_STAGARAB = {
    "idle": dict(fps=6, frames=[dict(), dict(feel=1), dict(feel=2, wing=1), dict(feel=1, hy=1), dict(eyes="blink", hy=1), dict(feel=-1)]),
    "walk": dict(fps=8, frames=[
        dict(dy=0, a=(-3, 0), b=(3, 0), feel=1), dict(dy=-1, a=(0, 0), b=(0, 3)), dict(dy=0, a=(3, 0), b=(-3, 0), feel=-1), dict(dy=-1, a=(0, 3), b=(0, 0))]),
    "sleep": dict(fps=2, frames=[dict(dy=4, hy=2, eyes="sleep", z=1), dict(dy=4, hy=3, eyes="sleep", z=2), dict(dy=4, hy=3, eyes="sleep", z=3), dict(dy=4, hy=2, eyes="sleep", z=2)]),
    "happy": dict(fps=10, frames=[
        dict(eyes="happy", wing=1), dict(dy=-4, eyes="happy", wing=-1, spark=2, a=(0, 1.5), b=(0, 1.5)), dict(dy=-7, eyes="happy", wing=1, spark=3, a=(0, 3), b=(0, 3)),
        dict(dy=-4, eyes="happy", wing=-1, spark=2, a=(0, 1.5), b=(0, 1.5)), dict(eyes="happy", wing=1), dict(dy=1, eyes="happy")]),
}


# --------------------------------------------------------------------------- Titanthorn (colossus, faces left)
def build_titanthorn(pose=None):
    d = {**DEF, **(pose or {})}
    dy, dh, wing, feel = d["dy"], d["dy"] + d["hy"], d["wing"], d["feel"]
    s = Scene(80, 72)
    p = Pen(s, 2, 0)
    if wing:
        p.l(56, 30 + dy, 20, 6, -30 - wing * 12, WING)
    _bug_legs(p, d, (34, 48, 62), 54 + dy * 0.3, 14, BRONZE_D, "#3a2616")
    # armoured shell: dome with gilt plates and glowing amber gems
    p.e(54, 42 + dy, 22, 16, BRONZE)
    p.e(54, 52 + dy, 20, 6, BRONZE_L, clip=p.ie(54, 42 + dy, 22, 16), flat=True)
    p.r(32, 42 + dy, 76, 42 + dy, BRONZE_D)
    for x, y in [(40, 36), (50, 32), (60, 32), (70, 37)]:
        p.e(x, y + dy, 4.2, 3.4, GILT)
        p.e(x, y + dy, 2.2, 1.8, AMBER, flat=True)
    p.d([(36, 46 + dy), (44, 50 + dy), (54, 52 + dy), (64, 50 + dy), (72, 46 + dy)], GILT)
    # thorax shield + head
    p.e(33, 40 + dy, 11.4, 11, BRONZE_D)
    p.e(30, 34 + dy, 4.4, 2.2, BRONZE_L, flat=True)
    p.e(19, 44 + dh, 10, 8, "#4a3018")
    # the great horn (head) and a second horn (thorax), both curving up
    p.l(11, 26 + dh, 17, 3.8, -78 - feel * 3, BRONZE_L, 0.35)
    p.l(11, 24 + dh, 12, 1.8, -78 - feel * 3, GILT, 0.35)
    p.l(30, 24 + dy, 9, 3.2, -95, BRONZE_L, 0.3)
    p.e(11, 13 + dh, 2.4, 2.4, AMBER, flat=True)
    # antennae + eye
    p.l(17, 36 + dh, 8, 1.2, -150 + feel * 8, INK, 0.2)
    if d["eyes"] == "open":
        p.r(16, 41 + dh, 18, 45 + dh, INK)
        p.d([(16, 41 + dh), (17, 41 + dh), (16, 42 + dh)], "#ffffff")
        p.d([(17, 45 + dh), (18, 45 + dh)], AMBER)
    else:
        _eyes_closed(s, 15 + p.ox, 42 + dh, d["eyes"])
    p.d([(8, 50 + dh), (9, 51 + dh), (10, 51 + dh), (11, 51 + dh)], INK)
    for i in range(d["spark"]):
        p.d([(6 + i * 8, 10 - (i % 2) * 3)], "#fff7a0")
    zs(s, 30, 12, d["z"])
    return s.finish()


ANIMS_TITANTHORN = {
    "idle": dict(fps=6, frames=[dict(), dict(feel=1), dict(feel=2, wing=1), dict(feel=1, hy=1), dict(eyes="blink", hy=1), dict(feel=-1)]),
    "walk": dict(fps=7, frames=[
        dict(dy=0, a=(-4, 0), b=(4, 0), feel=1), dict(dy=-1, a=(0, 0), b=(0, 4)), dict(dy=0, a=(4, 0), b=(-4, 0), feel=-1), dict(dy=-1, a=(0, 4), b=(0, 0))]),
    "sleep": dict(fps=2, frames=[dict(dy=5, hy=2, eyes="sleep", z=1), dict(dy=5, hy=3, eyes="sleep", z=2), dict(dy=5, hy=3, eyes="sleep", z=3), dict(dy=5, hy=2, eyes="sleep", z=2)]),
    "happy": dict(fps=10, frames=[
        dict(eyes="happy", wing=1), dict(dy=-4, eyes="happy", wing=-1, spark=2, a=(0, 2), b=(0, 2)), dict(dy=-8, eyes="happy", wing=1, spark=3, a=(0, 4), b=(0, 4)),
        dict(dy=-4, eyes="happy", wing=-1, spark=2, a=(0, 2), b=(0, 2)), dict(eyes="happy", wing=1), dict(dy=1, eyes="happy")]),
}
