from engine import Scene, ell, leaf, inside, ramp_w
from fx import zs

ORANGE, DEEP, PALE = "#f08a30", "#cf5a24", "#ffc680"
BACK = "#4a2f3c"
INK = "#2a1d2e"
LAVA, HOT, EMBER = "#ffd34a", "#ff7a2a", "#ffe9a0"

DEF = dict(dy=0, hy=0, tail=0, flame=0, a=(0, 0), b=(0, 0), eyes="open", spark=(), z=0)
# a = near-front + far-back legs, b = near-back + far-front legs: (dx, lift)


def build(pose=None):
    d = {**DEF, **(pose or {})}
    dy, dh = d["dy"], d["dy"] + d["hy"]
    tail = d["tail"]
    (adx, alift), (bdx, blift) = d["a"], d["b"]
    s = Scene()
    # tail: S-curve, tapering; sways with `tail`, flame flickers with `flame`
    pts = [(35, 36, 5.0, ORANGE), (40, 38.5, 4.0, ORANGE), (44.5, 36.5, 3.4, ORANGE),
           (46, 31.5, 3.0, DEEP), (45.5, 27, 2.6, DEEP), (43.5, 23.2, 2.3, DEEP)]
    last = (43.5, 23.2)
    for i, (cx, cy, r, col) in enumerate(pts):
        k = max(0, i - 1) * 0.55
        cx2, cy2 = cx + tail * k, cy + dy * (1 if i < 3 else 0.5)
        s.add(ell(cx2, cy2, r, r), ramp_w(col))
        last = (cx2, cy2)
    fl = d["flame"]
    s.add(leaf(last[0], last[1] - 7.5 - fl, 8.5 + fl, 3.9 - fl * 0.3, -88 - tail * 10, 0.35 + fl * 0.1), ramp_w("#ff9a2e"))
    s.add(leaf(last[0] + 0.2, last[1] - 5.6 - fl, 5 + fl * 0.5, 2.0, -88 - tail * 10, 0.35), ramp_w("#ffe58a"))
    # far legs
    s.add(ell(27.5 + adx, 41 - alift + dy * 0.5, 3.6, 4.5), ramp_w(DEEP))
    s.add(ell(11 + bdx, 41.5 - blift + dy * 0.5, 3, 4), ramp_w(DEEP))
    # crest flames behind head
    s.add(leaf(12.5, 15 + dh, 7.5 + fl * 0.5, 3.2, -100, 0.35), ramp_w("#ff9a2e"))
    s.add(leaf(18.5, 16.5 + dh, 6.5 - fl * 0.5, 2.8, -68, 0.35), ramp_w("#ff7a2a"))
    s.add(leaf(7, 17.5 + dh, 5.5 + fl * 0.5, 2.4, -125, 0.35), ramp_w("#ffb02e"))
    # body: dark volcanic back strip, orange flank, pale belly
    body = ell(25, 33 + dy, 14.5, 8.8)
    s.add(body, ramp_w(ORANGE))
    s.add(ell(25, 26.6 + dy, 13.8, 4.0), BACK, clip=inside(body))
    s.add(ell(23, 39.5 + dy, 11, 4.4), ramp_w(PALE), clip=inside(body))
    # near legs + feet
    s.add(ell(33 + bdx, 40 - blift + dy * 0.5, 4.6, 5), ramp_w(ORANGE))
    s.add(ell(17.5 + adx, 40.5 - alift + dy * 0.5, 3.9, 4.8), ramp_w(ORANGE))
    s.add(ell(34 + bdx, 45.3 - blift, 5, 2.1), ramp_w(ORANGE))
    s.add(ell(16.5 + adx, 45.3 - alift, 4.4, 2.1), ramp_w(ORANGE))
    # head + snout
    s.add(ell(12.5, 26 + dh, 11.8, 9.6), ramp_w(ORANGE))
    s.add(ell(6.8, 29.5 + dh, 6.2, 4.4), ramp_w("#f7a24e"))

    # lava markings: spots on the dark back, glowing chevrons down the flank
    for x, y in [(16, 25), (21, 24), (27, 24), (32, 26)]:
        s.rect(x, y + dy, x + 1, y + 1 + dy, LAVA)
        s.dots([(x - 1, y + dy), (x + 2, y + 1 + dy)], HOT)
    for x in (18, 23, 28):
        s.dots([(x, 31 + dy), (x + 1, 32 + dy), (x + 2, 31 + dy)], HOT)
        s.dot(x + 1, 31 + dy, LAVA)
    # face
    if d["eyes"] == "open":
        s.rect(12, 22 + dh, 14, 26 + dh, INK)
        s.dots([(12, 22 + dh), (13, 22 + dh), (12, 23 + dh)], "#ffffff")
        s.dots([(14, 26 + dh), (13, 26 + dh)], "#c8571f")
    elif d["eyes"] == "happy":
        s.dots([(12, 25 + dh), (13, 24 + dh), (14, 25 + dh)], INK)
    elif d["eyes"] == "sleep":
        s.dots([(12, 24 + dh), (13, 25 + dh), (14, 24 + dh)], INK)
    else:
        s.dots([(12, 25 + dh), (13, 25 + dh), (14, 25 + dh)], INK)
    s.dots([(2, 32 + dh), (3, 33 + dh), (4, 33 + dh), (5, 33 + dh), (6, 33 + dh), (7, 33 + dh), (8, 32 + dh), (9, 31 + dh)], "#7a2a18")
    s.dots([(2, 28 + dh), (3, 28 + dh)], "#7a2a18")
    s.rect(15, 29 + dh, 17, 30 + dh, LAVA)
    s.dots(list(d["spark"]), EMBER)
    zs(s, 25, 14, d["z"])
    return s.finish()


ANIMS = {
    # flame flicker, tail flick, blink, an occasional spark
    "idle": dict(fps=6, frames=[
        dict(tail=0, flame=0), dict(tail=-1, flame=1, spark=[(3, 21)]), dict(tail=-2, flame=0, spark=[(1, 17), (4, 19)]),
        dict(tail=-1, flame=1, hy=1), dict(tail=0, flame=0, hy=1, eyes="blink"), dict(tail=1, flame=1)]),
    # quick scampering trot (fast legs, big tail swing)
    "walk": dict(fps=10, frames=[
        dict(dy=0, a=(-2.5, 0), b=(2.5, 0), tail=-1, flame=0), dict(dy=-1, a=(0, 0), b=(0, 2), tail=0, flame=1),
        dict(dy=0, a=(2.5, 0), b=(-2.5, 0), tail=1, flame=0), dict(dy=-1, a=(0, 2), b=(0, 0), tail=0, flame=1)]),
    # curled up and glowing softly
    "sleep": dict(fps=2, frames=[
        dict(dy=3, hy=2, eyes="sleep", flame=-1, z=1), dict(dy=3, hy=3, eyes="sleep", flame=-1, z=2),
        dict(dy=3, hy=3, eyes="sleep", flame=-1, z=3), dict(dy=3, hy=2, eyes="sleep", flame=-1, z=2)]),
    "happy": dict(fps=10, frames=[
        dict(eyes="happy", tail=-2, flame=1),
        dict(dy=-3, eyes="happy", tail=2, flame=0, a=(0, 1), b=(0, 1), spark=[(3, 17), (20, 11)]),
        dict(dy=-5, eyes="happy", tail=-2, flame=1, a=(0, 2), b=(0, 2), spark=[(1, 14), (22, 8), (6, 11)]),
        dict(dy=-3, eyes="happy", tail=2, flame=0, a=(0, 1), b=(0, 1), spark=[(4, 18)]),
        dict(eyes="happy", tail=-2, flame=1), dict(dy=1, eyes="happy", tail=0, flame=0)]),
}
