from engine import Scene, ell, leaf, inside
from fx import zs, eyes_closed

CREAM, WHITE = "#f6e9c4", "#fffaf0"
LEAF, LEAF2, STALK = "#4fae3f", "#7fcf55", "#e6f2bd"
INK = "#2a1d2e"

DEF = dict(dy=0, hy=0, tail=0, sway=0, ear=0, pl=0, pr=0, eyes="open", tongue=True, z=0)


def build(pose=None):
    d = {**DEF, **(pose or {})}
    dy, dh = d["dy"], d["dy"] + d["hy"]
    tail, sway, ear = d["tail"], d["sway"], d["ear"]
    s = Scene()
    # tail with leaf tip (behind body)
    s.add(ell(38.5 + tail * 1.2, 35 + dy - tail * 0.8, 6.5, 3.2, -35 + tail * 18), CREAM)
    s.add(leaf(42.5 + tail * 2.6, 28.5 + dy - tail * 1.5, 6, 3.2, -62 + tail * 22, 0.4), LEAF2)
    # body + paws
    body = ell(24, 37 + dy, 12, 9.5)
    s.add(body, CREAM)
    s.add(ell(17.5, 44 - d["pl"], 4.8, 3.2), CREAM)
    s.add(ell(30.5, 44 - d["pr"], 4.8, 3.2), CREAM)
    s.add(ell(24, 39.5 + dy, 6.5, 6), WHITE, clip=inside(body))
    # floppy leaf ears (behind head)
    s.add(leaf(9.5, 26 + dh + ear, 9, 4.6, 98 - ear * 4, -0.25), LEAF)
    s.add(leaf(38.5, 26 + dh + ear, 9, 4.6, 82 + ear * 4, -0.25), LEAF)
    # head + muzzle
    s.add(ell(24, 24 + dh, 15, 12.5), CREAM)
    s.add(ell(24, 29.5 + dh, 7, 4.8), WHITE)
    # bok choy crown
    s.add(leaf(20.5, 12 + dh, 6.5, 2.6, 105), STALK)
    s.add(leaf(27.5, 12 + dh, 6.5, 2.6, 75), STALK)
    s.add(leaf(24, 11.5 + dh, 7, 3, 90), STALK)
    s.add(leaf(16.5 - sway, 6.5 + dh + sway * 0.5, 8, 4.6, -158 + sway * 6, 0.15), LEAF)
    s.add(leaf(31.5 - sway, 6.5 + dh - sway * 0.5, 8, 4.6, -22 + sway * 6, 0.15), LEAF)
    s.add(leaf(24 - sway * 0.5, 4.5 + dh, 6.5, 4.3, -90 + sway * 5, 0.1), LEAF2)

    # face
    for ex in (17, 29):
        if d["eyes"] == "open":
            s.rect(ex, 22 + dh, ex + 2, 26 + dh, INK)
            s.dots([(ex, 22 + dh), (ex + 1, 22 + dh), (ex, 23 + dh)], "#ffffff")
            s.dot(ex + 2, 26 + dh, "#6b5a78")
        else:
            eyes_closed(s, ex, 24 + dh, d["eyes"])
    s.rect(23, 28 + dh, 24, 29 + dh, "#3b2230")            # nose
    s.dots([(22, 28 + dh), (25, 28 + dh)], "#3b2230")
    s.dot(23, 28 + dh, "#7a5668")
    s.dots([(23, 30 + dh), (24, 30 + dh), (21, 31 + dh), (26, 31 + dh), (22, 31 + dh), (25, 31 + dh)], "#3b2230")
    if d["tongue"]:
        s.dots([(23, 31 + dh), (24, 31 + dh), (23, 32 + dh), (24, 32 + dh)], "#e8777f")
    s.rect(13, 28 + dh, 15, 29 + dh, "#f4a39d")            # blush
    s.rect(33, 28 + dh, 35, 29 + dh, "#f4a39d")
    zs(s, 38, 16, d["z"])
    return s.finish()


ANIMS = {
    # breathing head bob, tail wag, leaf sway, a blink
    "idle": dict(fps=6, frames=[
        dict(tail=-1, sway=-1), dict(tail=0, sway=0), dict(tail=1, sway=1, hy=0),
        dict(tail=0, sway=0, hy=1), dict(tail=-1, sway=-1, hy=1, eyes="blink"), dict(tail=0, sway=0, hy=0)]),
    # waddling hop, paws alternate, ears bounce
    "walk": dict(fps=8, frames=[
        dict(dy=0, pl=0, pr=0, tail=1, ear=0), dict(dy=-1, pl=2, pr=0, tail=0, ear=1),
        dict(dy=0, pl=0, pr=0, tail=-1, ear=0), dict(dy=-1, pl=0, pr=2, tail=0, ear=1)]),
    "sleep": dict(fps=2, frames=[
        dict(dy=2, hy=2, eyes="sleep", tongue=False, z=1), dict(dy=2, hy=3, eyes="sleep", tongue=False, z=2),
        dict(dy=2, hy=3, eyes="sleep", tongue=False, z=3), dict(dy=2, hy=2, eyes="sleep", tongue=False, z=2)]),
    "happy": dict(fps=10, frames=[
        dict(dy=0, eyes="happy", tail=1), dict(dy=-3, eyes="happy", tail=-1, sway=1, pl=1, pr=1),
        dict(dy=-5, eyes="happy", tail=1, sway=-1, pl=2, pr=2), dict(dy=-3, eyes="happy", tail=-1, sway=1, pl=1, pr=1),
        dict(dy=0, eyes="happy", tail=1), dict(dy=1, hy=0, eyes="happy", tail=0)]),
}
