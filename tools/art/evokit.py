"""Helpers shared by the evolution sprites: an offset 'pen' plus shared walk/idle pose sets."""
import math

from engine import ell, leaf, inside


class Pen:
    """Draw in design coordinates; (ox, oy) shifts everything onto the canvas."""

    def __init__(self, s, ox=0, oy=0):
        self.s, self.ox, self.oy = s, ox, oy

    def e(self, cx, cy, rx, ry, col, ang=0, rz=None, clip=None, flat=False):
        self.s.add(ell(cx + self.ox, cy + self.oy, rx, ry, ang, rz), col, clip=clip, flat=flat)

    def l(self, cx, cy, ra, rb, ang, col, skew=0.0):
        self.s.add(leaf(cx + self.ox, cy + self.oy, ra, rb, ang, skew), col)

    def ie(self, cx, cy, rx, ry, ang=0):
        return inside(ell(cx + self.ox, cy + self.oy, rx, ry, ang))

    def d(self, pts, col):
        self.s.dots([(round(x + self.ox), round(y + self.oy)) for x, y in pts], col)

    def r(self, x0, y0, x1, y1, col):
        self.s.rect(round(x0 + self.ox), round(y0 + self.oy), round(x1 + self.ox), round(y1 + self.oy), col)

    def fan(self, px, py, R, ra, rb, angs, cols, skew=0.0):
        """Leaves radiating from a pivot: each leaf centred R away from (px, py) along its angle."""
        for i, a in enumerate(angs):
            rad = math.radians(a)
            self.l(px + math.cos(rad) * R, py + math.sin(rad) * R, ra, rb, a, cols[i % len(cols)], skew)


# ---- shared pose sets for side-view quadrupeds (a = near-front + far-hind legs, b = near-hind + far-front)
QUAD_ANIMS = {
    "idle": dict(fps=6, frames=[
        dict(tail=0, sway=0, flame=0), dict(tail=-1, sway=1, flame=1, spark=1), dict(tail=-2, sway=0, flame=0, spark=2),
        dict(tail=-1, sway=-1, flame=1, hy=1), dict(tail=0, sway=0, flame=0, hy=1, eyes="blink"), dict(tail=1, sway=1, flame=1)]),
    "walk": dict(fps=8, frames=[
        dict(dy=0, a=(-3, 0), b=(3, 0), tail=-1, sway=1, flame=0), dict(dy=-1, a=(0, 0), b=(0, 3), tail=0, sway=0, flame=1),
        dict(dy=0, a=(3, 0), b=(-3, 0), tail=1, sway=-1, flame=0), dict(dy=-1, a=(0, 3), b=(0, 0), tail=0, sway=0, flame=1)]),
    "sleep": dict(fps=2, frames=[
        dict(dy=4, hy=2, eyes="sleep", flame=-1, z=1), dict(dy=4, hy=3, eyes="sleep", flame=-1, z=2),
        dict(dy=4, hy=3, eyes="sleep", flame=-1, z=3), dict(dy=4, hy=2, eyes="sleep", flame=-1, z=2)]),
    "happy": dict(fps=10, frames=[
        dict(eyes="happy", tail=-2, sway=1, flame=1), dict(dy=-4, eyes="happy", tail=2, sway=-1, flame=0, a=(0, 1.5), b=(0, 1.5), spark=3),
        dict(dy=-7, eyes="happy", tail=-2, sway=1, flame=1, a=(0, 3), b=(0, 3), spark=4), dict(dy=-4, eyes="happy", tail=2, sway=-1, flame=0, a=(0, 1.5), b=(0, 1.5), spark=3),
        dict(eyes="happy", tail=-2, sway=1, flame=1), dict(dy=1, eyes="happy", tail=0, flame=0)]),
}
