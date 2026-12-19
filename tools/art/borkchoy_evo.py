"""Borkchoy line.  Borkchoy (chubby front-view pup) -> Barkale (lean side-view hound, 68x56)
-> Howlettuce (regal wolf with a peacock fan of leaves, 76x72).  Both evolutions face left."""
from engine import Scene, ell, inside
from evokit import Pen, QUAD_ANIMS
from fx import zs

CREAM, SNOUT, WHITE, TAN, DTAN = "#f6e9c4", "#fff3d6", "#fffaf0", "#e6d09a", "#d9c28a"
KALE, LEAF, LEAF2, STALK = "#2f8a4a", "#4fae3f", "#86d45a", "#e6f2bd"
INK = "#2a1d2e"
DEF = dict(dy=0, hy=0, tail=0, sway=0, a=(0, 0), b=(0, 0), eyes="open", tongue=True, z=0, spark=0, flame=0)


def _eye(p, x, y, d, h=4):
    if d["eyes"] == "open":
        p.r(x, y, x + 1, y + h - 1, INK)
        p.d([(x, y), (x, y + 1)], "#ffffff")
        p.d([(x - 1, y - 2), (x, y - 2), (x + 1, y - 3), (x + 2, y - 3)], INK)       # confident brow
    elif d["eyes"] == "happy":
        p.d([(x - 1, y + 3), (x, y + 2), (x + 1, y + 2), (x + 2, y + 3)], INK)
    elif d["eyes"] == "sleep":
        p.d([(x - 1, y + 2), (x, y + 3), (x + 1, y + 3), (x + 2, y + 2)], INK)
    else:
        p.d([(x - 1, y + 3), (x, y + 3), (x + 1, y + 3), (x + 2, y + 3)], INK)


def build_barkale(pose=None):
    d = {**DEF, **(pose or {})}
    dy, dh, tail, sway = d["dy"], d["dy"] + d["hy"], d["tail"], d["sway"]
    (adx, alift), (bdx, blift) = d["a"], d["b"]
    s = Scene(68, 56)
    p = Pen(s, 4, 0)
    # long leafy plume tail
    pts = [(50, 32, 4.8), (54, 29, 4.2), (56.5, 24, 3.5), (57.5, 19, 3.0)]
    lx, ly = 57, 19
    for i, (cx, cy, r) in enumerate(pts):
        lx, ly = cx + tail * 0.8 * i, cy + dy * (1 if i < 2 else .5)
        p.e(lx, ly, r, r, CREAM)
    p.l(lx, ly - 5, 8, 3.4, -85 + tail * 8, LEAF2, .3)
    p.l(lx + 2, ly - 3, 7, 3, -55 + tail * 8, LEAF, .3)
    p.l(lx - 2, ly - 3, 7, 3, -115 + tail * 8, KALE, .3)
    # far legs
    p.e(41 + adx, 46 - alift, 3.2, 8.4, DTAN)
    p.e(19 + bdx, 46 - blift, 3, 8, DTAN)
    p.e(42 + adx, 53.8 - alift, 4, 2, DTAN)
    p.e(18 + bdx, 53.8 - blift, 3.8, 2, DTAN)
    # body
    body = p.ie(35, 33 + dy, 17, 9.2)
    p.e(35, 33 + dy, 17, 9.2, CREAM)
    p.e(35, 28.5 + dy, 16, 4, TAN, clip=body)
    p.e(33, 38 + dy, 12, 4, WHITE, clip=body)
    # near legs + paws
    p.e(46 + bdx, 46 - blift + dy * .5, 3.8, 9.6, CREAM)
    p.e(25 + adx, 46 - alift + dy * .5, 3.4, 9, CREAM)
    p.e(47 + bdx, 53.8 - blift, 4.8, 2.1, CREAM)
    p.e(24 + adx, 53.8 - alift, 4.6, 2.1, CREAM)
    # the bok choy is now a leafy back-pack instead of a head crown
    for ang, cx in ((100, 30), (80, 36), (90, 33)):
        p.l(cx, 27 + dy, 7, 2.6, ang, STALK)
    p.l(26 - sway, 18 + dy, 9.5, 4.8, -155 + sway * 5, LEAF, .15)
    p.l(40 - sway, 18 + dy, 9.5, 4.8, -25 + sway * 5, LEAF, .15)
    p.l(33 - sway * .5, 13 + dy, 8, 4.8, -90 + sway * 5, LEAF2, .1)
    # far ear, kale ruff, head
    p.l(23, 17 + dh, 8, 3.4, -78, KALE, .2)
    p.l(21, 26 + dh, 7, 3.2, -150, KALE)
    p.l(20, 31 + dh, 7.4, 3.4, 180, LEAF)
    p.l(21, 36 + dh, 7, 3.2, 150, KALE)
    p.e(14, 25 + dh, 9.6, 8.2, CREAM)
    p.e(7.5, 29 + dh, 6.8, 4.4, SNOUT)
    p.l(17, 15 + dh, 9, 3.8, -100, LEAF2, .2)
    _eye(p, 10, 22 + dh, d)
    p.r(0, 27 + dh, 1, 28 + dh, "#3b2230")
    p.d([(3, 32 + dh), (4, 33 + dh), (5, 33 + dh), (6, 33 + dh), (7, 32 + dh)], "#3b2230")
    if d["tongue"] and d["eyes"] != "sleep":
        p.d([(4, 34 + dh), (5, 34 + dh), (4, 35 + dh), (5, 35 + dh)], "#e8777f")
    p.r(12, 29 + dh, 14, 30 + dh, "#f4a39d")
    zs(s, 6, 8, d["z"])
    for i in range(d["spark"]):
        p.d([(26 + i * 6, 6 + (i % 2) * 5)], "#ffe36e")
    return s.finish()


def build_howlettuce(pose=None):
    d = {**DEF, **(pose or {})}
    dy, dh, tail, sway = d["dy"], d["dy"] + d["hy"], d["tail"], d["sway"]
    (adx, alift), (bdx, blift) = d["a"], d["b"]
    s = Scene(76, 72)
    p = Pen(s, 7, 0)
    # peacock fan of leaves rising from the back
    ring = [-172, -154, -136, -118, -100, -82, -64, -46, -28, -10]
    ring = [a + sway * 2 for a in ring]
    p.fan(38, 38 + dy, 13, 14, 5.2, ring, [KALE, LEAF, LEAF2, LEAF], 0.1)
    p.fan(38, 38 + dy, 7, 8, 3.4, [a + 9 for a in ring[:-1]], [LEAF2, STALK], 0.1)
    # brush tail
    p.e(55 + tail, 52 + dy - tail, 8, 3.6, CREAM, -35)
    p.l(61 + tail * 2, 45 + dy, 9, 3.6, -60 + tail * 8, LEAF2, .3)
    p.l(62 + tail * 2, 51 + dy, 8, 3.2, -28 + tail * 8, LEAF, .3)
    # far legs
    p.e(46 + adx, 58 - alift, 3.8, 10.5, DTAN)
    p.e(23 + bdx, 58 - blift, 3.6, 10, DTAN)
    p.e(47 + adx, 69.3 - alift, 4.6, 2.3, DTAN)
    p.e(22 + bdx, 69.3 - blift, 4.4, 2.3, DTAN)
    # body
    body = p.ie(38, 47 + dy, 19.5, 11)
    p.e(38, 47 + dy, 19.5, 11, CREAM)
    p.e(38, 41 + dy, 19, 4.2, TAN, clip=body)
    p.e(28, 52 + dy, 9, 7, WHITE, clip=body)
    # near legs + paws
    p.e(52 + bdx, 58 - blift + dy * .5, 4.4, 11, CREAM)
    p.e(27 + adx, 58 - alift + dy * .5, 4, 10.6, CREAM)
    p.e(53 + bdx, 69.3 - blift, 5.6, 2.4, CREAM)
    p.e(26 + adx, 69.3 - alift, 5.2, 2.4, CREAM)
    # lettuce chest ruff
    p.e(21, 41 + dh, 7, 5.5, LEAF2)
    p.e(19, 47 + dh, 6.5, 5, LEAF)
    p.e(23, 52 + dh, 6.5, 4.6, KALE)
    p.e(16, 42 + dh, 5, 4, KALE)
    # head, long muzzle, crest of bok choy stalks, tall leaf ears
    p.l(22, 21 + dh, 9, 3.6, -70, KALE, .2)
    p.e(15, 33 + dh, 10.6, 9, CREAM)
    p.e(8, 37 + dh, 7.6, 4.8, SNOUT)
    p.l(14, 22 + dh, 10, 2.8, -108, STALK)
    p.l(19, 23 + dh, 9, 2.6, -86, STALK)
    p.l(10, 12 + dh, 8, 4.2, -118 + sway * 4, LEAF2, .2)
    p.l(19, 12 + dh, 8, 4.2, -76 + sway * 4, LEAF2, .2)
    p.l(15, 8 + dh, 6, 3.4, -92, LEAF, .2)
    _eye(p, 11, 30 + dh, d, 5)
    p.r(0, 35 + dh, 1, 36 + dh, "#3b2230")
    p.d([(3, 41 + dh), (4, 42 + dh), (5, 42 + dh), (6, 42 + dh), (7, 42 + dh), (8, 41 + dh)], "#3b2230")
    p.d([(5, 42 + dh), (5, 43 + dh)], "#ffffff")                       # little fang
    p.r(13, 38 + dh, 15, 39 + dh, "#f4a39d")
    # bok choy blossoms across the fan
    for a in (-150, -122, -94, -66, -38):
        import math
        x, y = 38 + math.cos(math.radians(a + sway * 2)) * 22, 38 + dy + math.sin(math.radians(a + sway * 2)) * 22
        p.d([(x, y), (x + 1, y), (x, y + 1), (x + 1, y + 1)], "#ffe36e")
        p.d([(x, y)], "#ff9a2e")
    for i in range(d["spark"]):                                           # drifting petals
        p.d([(14 + i * 9, 4 + (i % 3) * 4), (15 + i * 9, 4 + (i % 3) * 4)], "#fff7c2")
    zs(s, 38, 6, d["z"])
    return s.finish()


ANIMS_BARKALE = QUAD_ANIMS
ANIMS_HOWLETTUCE = QUAD_ANIMS
