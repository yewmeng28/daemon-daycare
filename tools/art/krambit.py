from engine import Scene, ell, minus, inside, ramp_w
from fx import zs

TEAL, BLUE, SAND, CORAL = "#2fb3b0", "#2b86c4", "#efd9a0", "#ee7b62"
INK = "#2a1d2e"

DEF = dict(dy=0, big=0, small=0, legs=0, eyes="open", tuck=0, z=0)
# big/small = claw raise (+up) in px; legs = scuttle phase (-1/0/1); tuck = claws+eyes pulled in (sleep)


def build(pose=None):
    d = {**DEF, **(pose or {})}
    dy, big, small, lg, tuck = d["dy"], d["big"], d["small"], d["legs"], d["tuck"]
    s = Scene()
    # legs: alternate legs step in opposite phase
    for i, (y, a) in enumerate([(35, -30), (39.5, -12), (44, 8)]):
        ph = lg if i % 2 == 0 else -lg
        lift = 1.5 if ph > 0 else 0
        sx = ph * 1.5
        s.add(ell(9 - i * 0.5 - sx, y - lift + dy * 0.5, 5.6, 1.9, a), ramp_w(CORAL))
        s.add(ell(39 + i * 0.5 + sx, y - lift + dy * 0.5, 5.6, 1.9, -a), ramp_w(CORAL))
    # sandy underbelly, then shell
    s.add(ell(24, 40.5, 11.5, 4.5), SAND)
    shell = ell(24, 33 + dy, 15, 11)
    s.add(shell, TEAL)
    s.add(ell(24, 42 + dy, 15, 7), BLUE, clip=lambda x, y: inside(shell)(x, y) and y > 38 + dy)
    s.add(ell(14.5, 31 + dy, 2.6, 4.5, 20), "#74e3d6", clip=inside(shell))        # soft sheen
    # shell ridge + coral accents
    for x in (15, 20, 28, 33):
        s.dots([(x, 35 + dy), (x + 1, 36 + dy)], "#1f8f98")
    s.dots([(23, 37 + dy), (24, 37 + dy), (25, 37 + dy)], CORAL)
    # arms + claws (big left, small right): crescent = disc minus offset disc
    t = tuck * 6
    s.add(ell(11.5, 27 + dy + t * 0.5, 2.8, 4, -30), ramp_w(CORAL))
    s.add(minus(ell(7.5, 16 - big + dy + t, 9, 9.8), ell(12.2, 12.2 - big + dy + t, 8.2, 8.6)), ramp_w(CORAL))
    s.add(ell(36.5, 27.5 + dy + t * 0.5, 2.4, 3.6, 30), ramp_w(CORAL))
    s.add(minus(ell(40.5, 19.5 - small + dy + t, 6.6, 7.2), ell(37, 16.4 - small + dy + t, 5.8, 6.1)), ramp_w(CORAL))
    # eye stalks + eyes
    ey = tuck * 3 + dy
    s.add(ell(19.5, 22 + ey, 1.7, 4 - tuck), ramp_w(CORAL))
    s.add(ell(28.5, 22 + ey, 1.7, 4 - tuck), ramp_w(CORAL))
    for ex in (19, 29):
        if d["eyes"] == "open":
            s.add(ell(ex + 0.5, 18 + ey, 3.6, 3.6, 0, 3.4), "#fdfdf5")
            s.rect(ex, 18 + ey, ex + 1, 20 + ey, INK)
            s.dots([(ex, 18 + ey), (ex, 19 + ey)], "#ffffff")
        else:
            s.add(ell(ex + 0.5, 19 + ey, 3.4, 2.4, 0, 2.2), "#fdfdf5")
            pts = {"happy": [(ex - 1, 20 + ey), (ex, 19 + ey), (ex + 1, 19 + ey), (ex + 2, 20 + ey)],
                   "sleep": [(ex - 1, 19 + ey), (ex, 20 + ey), (ex + 1, 20 + ey), (ex + 2, 19 + ey)],
                   "blink": [(ex - 1, 19 + ey), (ex, 19 + ey), (ex + 1, 19 + ey), (ex + 2, 19 + ey)]}[d["eyes"]]
            s.dots(pts, INK)
    # face
    if d["eyes"] == "sleep":
        s.dots([(23, 31 + dy), (24, 31 + dy), (25, 31 + dy)], INK)
    else:
        s.dots([(21, 30 + dy), (22, 31 + dy), (23, 31 + dy), (24, 31 + dy), (25, 31 + dy), (26, 31 + dy), (27, 30 + dy)], INK)
    s.rect(15, 30 + dy, 16, 31 + dy, "#ff9fa0")
    s.rect(32, 30 + dy, 33, 31 + dy, "#ff9fa0")
    zs(s, 21, 11, d["z"])
    return s.finish()


ANIMS = {
    # claws wave, a click, a blink
    "idle": dict(fps=6, frames=[
        dict(big=0, small=0), dict(big=1, small=-1), dict(big=2, small=1), dict(big=1, small=2),
        dict(big=0, small=1, eyes="blink"), dict(big=-1, small=0)]),
    # sideways scuttle (move the sprite horizontally in-game; no flip needed)
    "walk": dict(fps=8, frames=[
        dict(legs=1, dy=0, big=1, small=0), dict(legs=0, dy=-1, big=0, small=1),
        dict(legs=-1, dy=0, big=0, small=1), dict(legs=0, dy=-1, big=1, small=0)]),
    # hides in its shell: claws and eyes tucked in
    "sleep": dict(fps=2, frames=[
        dict(dy=1, tuck=1, eyes="sleep", z=1), dict(dy=2, tuck=1, eyes="sleep", z=2),
        dict(dy=2, tuck=1, eyes="sleep", z=3), dict(dy=1, tuck=1, eyes="sleep", z=2)]),
    "happy": dict(fps=10, frames=[
        dict(eyes="happy", big=2, small=2), dict(dy=-3, eyes="happy", big=4, small=3, legs=1),
        dict(dy=-5, eyes="happy", big=5, small=4), dict(dy=-3, eyes="happy", big=4, small=3, legs=-1),
        dict(eyes="happy", big=2, small=2), dict(dy=1, eyes="happy", big=1, small=1)]),
}
