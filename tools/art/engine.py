"""Small pixel-art engine: parts are height fields, shaded into a 4-tone ramp.

Parts are drawn in order. After all parts: contact lines (a part's pixel next to a
later-drawn part gets its darkest tone), hand-placed pixels, then a coloured outline.
"""
import math
from PIL import Image

S = 48


def rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def mix(a, b, t):
    a, b = (rgb(a) if isinstance(a, str) else a), (rgb(b) if isinstance(b, str) else b)
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def ramp(base):
    """dark, shade, base, light  (hue-shifted: shadows cool, lights warm)."""
    return [mix(base, "#3a1f4d", 0.52), mix(base, "#6a3f7a", 0.24), rgb(base), mix(base, "#fff2b8", 0.40)]


def ramp_w(base):
    """Warm ramp for oranges/reds: shadows go crimson instead of muddy brown."""
    return [mix(base, "#5a1a3a", 0.55), mix(base, "#b03a4a", 0.32), rgb(base), mix(base, "#fff2b8", 0.42)]


# ---- height-field shapes -------------------------------------------------
def _rot(x, y, cx, cy, ang):
    a = math.radians(ang)
    dx, dy = x - cx, y - cy
    return dx * math.cos(a) + dy * math.sin(a), -dx * math.sin(a) + dy * math.cos(a)


def ell(cx, cy, rx, ry, ang=0, rz=None):
    rz = rz or 0.85 * min(rx, ry)

    def z(x, y):
        u, v = _rot(x, y, cx, cy, ang)
        r2 = (u / rx) ** 2 + (v / ry) ** 2
        return rz * math.sqrt(1 - r2) if r2 < 1 else 0.0
    return z


def leaf(cx, cy, ra, rb, ang=0, skew=0.0):
    """Pointed leaf/flame. Local +u is the tip direction when skew>0 (fat base at -u)."""
    def z(x, y):
        u, v = _rot(x, y, cx, cy, ang)
        u /= ra
        if abs(u) >= 1:
            return 0.0
        f = (1 - u * u) * (1 - skew * u) / (1 + abs(skew))
        if f <= 0 or abs(v) >= rb * f:
            return 0.0
        t = v / (rb * f)
        return rb * 0.9 * math.sqrt(1 - t * t) * math.sqrt(max(f, 0.05))
    return z


def box(x0, y0, x1, y1, bev=2.0):
    """Bevelled slab: flat top, edges slope down over `bev` px."""
    def z(x, y):
        if not (x0 <= x < x1 and y0 <= y < y1):
            return 0.0
        return min(x - x0, x1 - x, y - y0, y1 - y, bev) + 0.01
    return z


def roof(x0, y0, x1, y1, h=8.0):
    """Gable roof seen from above, horizontal ridge."""
    def z(x, y):
        if not (x0 <= x < x1 and y0 <= y < y1):
            return 0.0
        half = (y1 - y0) / 2
        return h * (1 - abs(y - (y0 + y1) / 2) / half) + 0.5
    return z


def tri(cx, ytop, ybase, hw, k=0.9):
    """Cone/mountain silhouette (apex up): left slope lit, right slope shaded."""
    def z(x, y):
        if y < ytop or y >= ybase:
            return 0.0
        d = hw * (y - ytop) / (ybase - ytop) - abs(x - cx)
        return k * d + 0.5 if d > 0 else 0.0
    return z


def minus(zf, *cuts):
    def z(x, y):
        for c in cuts:
            if c(x, y) > 0:
                return 0.0
        return zf(x, y)
    return z


def inside(zf):
    return lambda x, y: zf(x, y) > 0


DEFAULT_MARGIN = 0   # creature tools set this so limbs/leaves/tails that overhang the design box are not clipped


class Scene:
    """Design coordinates are (0..w, 0..h). `margin` adds transparent room left/right/top (not bottom: feet sit on the
    canvas floor), so parts that overhang the design box survive. Output is (w+2m, h+m)."""
    L = (-0.55, -0.65, 0.52)

    def __init__(self, w=S, h=S, margin=None):
        m = DEFAULT_MARGIN if margin is None else margin
        self.m = m
        self.dw, self.dh = w, h
        w, h = w + 2 * m, h + m
        self.W, self.H = w, h
        self.col = [[None] * w for _ in range(h)]
        self.order = [[-1] * w for _ in range(h)]
        self.rmp = [[None] * w for _ in range(h)]
        self.n = 0
        self.manual = []

    def add(self, zf, base, clip=None, flat=False):
        if isinstance(base, tuple) and len(base) == 3 and isinstance(base[0], int):
            base = "#%02x%02x%02x" % base
        r = ramp(base) if isinstance(base, str) else base
        ln = math.sqrt(sum(c * c for c in self.L))
        L = tuple(c / ln for c in self.L)
        mg = self.m
        for y in range(self.H):
            for x in range(self.W):
                cx, cy = x + 0.5 - mg, y + 0.5 - mg
                z = zf(cx, cy)
                if z <= 0:
                    continue
                if clip and not clip(cx, cy):
                    continue
                if flat:
                    i = 2
                else:
                    dzdx = (zf(cx + 1, cy) - zf(cx - 1, cy)) / 2
                    dzdy = (zf(cx, cy + 1) - zf(cx, cy - 1)) / 2
                    nx, ny, nz = -dzdx, -dzdy, 1.0
                    m = math.sqrt(nx * nx + ny * ny + nz * nz)
                    d = (nx * L[0] + ny * L[1] + nz * L[2]) / m
                    i = 0 if d < 0.02 else 1 if d < 0.26 else 2 if d < 0.74 else 3
                self.col[y][x] = r[i]
                self.rmp[y][x] = r
                self.order[y][x] = self.n
        self.n += 1

    def dot(self, x, y, color):
        self.manual.append((int(round(x)) + self.m, int(round(y)) + self.m, rgb(color) if isinstance(color, str) else color))

    def dots(self, pts, color):
        for p in pts:
            self.dot(p[0], p[1], color)

    def rect(self, x0, y0, x1, y1, color):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                self.dot(x, y, color)

    def finish(self, outline="#1e1128", contact=True, do_outline=True):
        W, H = self.W, self.H
        # contact lines
        if contact:
            dark = {}
            for y in range(H):
                for x in range(W):
                    if self.col[y][x] is None:
                        continue
                    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        nx, ny = x + dx, y + dy
                        if 0 <= nx < W and 0 <= ny < H and self.order[ny][nx] > self.order[y][x] >= 0:
                            dark[(x, y)] = self.rmp[y][x][0]
                            break
            for (x, y), c in dark.items():
                self.col[y][x] = c
        for x, y, c in self.manual:
            if 0 <= x < W and 0 <= y < H:
                self.col[y][x] = c
        im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        for y in range(H):
            for x in range(W):
                if self.col[y][x] is not None:
                    im.putpixel((x, y), self.col[y][x] + (255,))
        if not do_outline:
            return im
        out = im.copy()
        for y in range(H):
            for x in range(W):
                if self.col[y][x] is None:
                    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        nx, ny = x + dx, y + dy
                        if 0 <= nx < W and 0 <= ny < H and self.col[ny][nx] is not None:
                            out.putpixel((x, y), mix(self.col[ny][nx], outline, 0.78) + (255,))
                            break
        return out
