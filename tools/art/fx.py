"""Small shared sprite effects."""


def zs(s, x, y, n):
    """n little 'z's climbing up and to the right from (x, y)."""
    for i in range(n):
        zx, zy = x + i * 3, y - i * 4
        s.dots([(zx, zy), (zx + 1, zy), (zx + 2, zy), (zx + 1, zy + 1), (zx, zy + 2), (zx + 1, zy + 2),
                (zx + 2, zy + 2)], "#eaf2ff")


def eyes_closed(s, x, y, kind="sleep", w=3, ink="#2a1d2e"):
    """Closed/happy eye marks for an eye whose left edge is x and top row is y."""
    if kind == "happy":      # ^ ^
        s.dots([(x, y + 1), (x + 1, y), (x + 2, y + 1)] if w == 3 else [(x, y + 1), (x + 1, y)], ink)
    elif kind == "sleep":    # u
        s.dots([(x, y), (x + 1, y + 1), (x + 2, y)] if w == 3 else [(x, y), (x + 1, y + 1)], ink)
    else:                    # blink: flat line
        s.dots([(x + i, y + 1) for i in range(w)], ink)
