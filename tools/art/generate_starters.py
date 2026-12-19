"""Hand-authored pixel sprites for the three Daemon Daycare starters (GDD s2, s10).

Run: python3 -I tools/art/generate_starters.py
Each sprite is an ASCII grid + palette. Symmetric sprites give the left half
(centre column on the right edge) and are mirrored; asymmetric bits are stamped on after.
"""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[2] / "assets" / "concepts"


def rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (255,)


def mirror(block, w=20):
    rows = [r for r in block.strip("\n").split("\n")]
    out = []
    for i, r in enumerate(rows):
        assert len(r) == w, f"half row {i} has len {len(r)}: {r}"
        out.append(r + r[::-1])
    return out


def full(block, w):
    rows = block.strip("\n").split("\n")
    for i, r in enumerate(rows):
        assert len(r) == w, f"row {i} has len {len(r)} (want {w}): {r}"
    return rows


def stamp(rows, x, y, patch):
    rows = [list(r) for r in rows]
    for dy, pr in enumerate(patch.strip("\n").split("\n")):
        for dx, ch in enumerate(pr):
            if ch != "." and 0 <= y + dy < len(rows) and 0 <= x + dx < len(rows[0]):
                rows[y + dy][x + dx] = ch
    return ["".join(r) for r in rows]


def render(rows, pal):
    h, w = len(rows), len(rows[0])
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch != ".":
                im.putpixel((x, y), rgb(pal[ch]))
    return im


# ================================================================= Borkchoy
BORK_PAL = dict(
    k="#2a1d2e", G="#58b043", g="#2f8239", l="#9bdc6a",
    s="#eef6c8", S="#bcd68f",
    c="#f8eed0", d="#dcc896", w="#fffaf0",
    e="#2a1d2e", h="#ffffff", n="#3b2230", p="#f2a0a0", t="#e8777f",
)
#          01234567890123456789
BORK = """
..............kkkkkk
...........kkkGGGGll
.........kkGGGGllGGG
........kGGGlllGGGGG
.......kGGlGGGGGgGGG
......kGGGGgGGGGGGlG
......kGGGGGgGGlGGGg
.......kkGGGGgGGGGGg
.........kkkGgssSsss
...........kkksssSss
......kkkkkkkcssSsss
....kkcccccccccssSss
...kcccccccccccccccc
.kkkcccccccccccccccc
kGGGkcccccccccccccccc
"""
