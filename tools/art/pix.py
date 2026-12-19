"""Tiny helpers for hand-authored ASCII pixel art."""
from PIL import Image


def rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (255,)


def pad_rows(rows, w, left=True):
    out = []
    for i, r in enumerate(rows):
        assert len(r) <= w, f"row {i} too long ({len(r)}>{w}): {r}"
        out.append(r.rjust(w, ".") if left else r.ljust(w, "."))
    return out


def stamp(rows, x, y, patch):
    g = [list(r) for r in rows]
    for dy, pr in enumerate(patch):
        for dx, ch in enumerate(pr):
            if ch != "." and 0 <= y + dy < len(g) and 0 <= x + dx < len(g[0]):
                g[y + dy][x + dx] = ch
    return ["".join(r) for r in g]


def mirror(rows):
    return [r + r[::-1] for r in rows]


def render(rows, pal):
    h, w = len(rows), len(rows[0])
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch != ".":
                im.putpixel((x, y), rgb(pal[ch]))
    return im
