"""Draws the ornaments of the Celestial Sanctum as SVG, in world units: the board seen from above, the petals around it
and the ring that orbits it.

sanctum_board.py renders them into the pictures of the Godot app. Every shape has a class that says what it is made of,
so that the same drawing gives its colours (COLORS) and its parts (PARTS): gold, light and sunken floors. The places of
the zones are those of android/godot/scripts/places.gd, the petal's outline is that of sanctum_shapes.gd.
"""

import math

# --- the field, as in places.gd ---
HALF = (6.45, 4.72)
CUT = 0.75  # of the field's corners
COLUMN, MONSTER_ROW, SPELL_ROW, EXTRA_COLUMN = 1.72, 2.0, 3.67, 1.0
PILE_COLUMN, BANISHED_ROW = 3.05, 0.36
ZONE = (0.76, 0.78)
ZONE_CUT = 0.2

COLLAR = 0.62  # the floor around the field
BOARD = (7.2, 5.5)  # half of what the board's picture shows

# --- around it ---
PETAL = (0.72, 3.0)  # half its width, and its length
PETAL_KINDS = ("star", "moon")
ORBIT = (11.0, 13.2)  # the ring's inner and outer radius
ORBIT_MARKS = 48
MEDALLION = 0.72
RAYS = 8
STARS = 60  # strewn over the open floor

COLORS = """
.night { fill: url(#night) } .deep { fill: #0b0b2c } .band { fill: #17103f } .floor { fill: url(#floor) }
.violet { fill: url(#violet) } .indigo { fill: url(#indigo) } .gem { fill: url(#gem) } .gold { fill: url(#gold) }
.wire { fill: none; stroke: url(#gold) } .etch { fill: none; stroke: #6f6ad8; opacity: .35 }
.star { fill: #cfd2ff; opacity: .5 } .faint { fill: #6f6ad8; opacity: .18 } .light { fill: none; stroke: #9fb4ff }
"""
# Red: gold; green: what gives light; blue: a sunken floor.
PARTS = """
.night, .deep, .band, .violet, .indigo { fill: #000 } .floor { fill: #00f } .gem { fill: #0b0 } .gold { fill: #f00 }
.wire { fill: none; stroke: #f00 } .etch { fill: none; stroke: #0f0; opacity: .3 } .star { fill: #0f0; opacity: .5 }
.faint { fill: #0f0; opacity: .1 } .light { fill: none; stroke: #0f0; opacity: .8 }
"""
GRADIENTS = """
<radialGradient id="night" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="8">
 <stop offset="0" stop-color="#2b2475"/><stop offset=".45" stop-color="#1a1754"/><stop offset="1" stop-color="#0e0c30"/>
</radialGradient>
<radialGradient id="indigo" gradientUnits="userSpaceOnUse" cx="0" cy="1.9" r="2.2">
 <stop offset="0" stop-color="#3340b4"/><stop offset=".5" stop-color="#1e2174"/><stop offset="1" stop-color="#0a0a2c"/>
</radialGradient>
<radialGradient id="violet" gradientUnits="userSpaceOnUse" cx="0" cy="1.9" r="2.2">
 <stop offset="0" stop-color="#8444d2"/><stop offset=".5" stop-color="#4d2596"/><stop offset="1" stop-color="#160a3c"/>
</radialGradient>
<radialGradient id="floor"><stop offset="0" stop-color="#10123c"/><stop offset=".7" stop-color="#191b56"/>
 <stop offset="1" stop-color="#252c78"/></radialGradient>
<radialGradient id="gem" cx=".38" cy=".32"><stop offset="0" stop-color="#f4f6ff"/><stop offset=".3" stop-color="#9ab6ff"/>
 <stop offset="1" stop-color="#4a3fd0"/></radialGradient>
<linearGradient id="gold" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1.1" y2="1.5" spreadMethod="reflect">
 <stop offset="0" stop-color="#f3d28c"/><stop offset=".35" stop-color="#c98f3c"/><stop offset=".7" stop-color="#8a5420"/>
 <stop offset="1" stop-color="#c08636"/></linearGradient>
"""


# ---- shapes ------------------------------------------------------------------------------------------------------------
def points(corners):
    return " ".join(f"{x:.3f},{y:.3f}" for x, y in corners)


def polygon(corners, kind, extra=""):
    return f'<polygon class="{kind}" points="{points(corners)}" {extra}/>'


def path(corners, width, kind="wire", closed=False):
    return (
        f'<path class="{kind}" stroke-width="{width}" '
        f'd="M{" L".join(f"{x:.3f} {y:.3f}" for x, y in corners)}{"Z" if closed else ""}"/>'
    )


def disc(x, y, radius, kind):
    return f'<circle class="{kind}" cx="{x:.3f}" cy="{y:.3f}" r="{radius}"/>'


def ring(x, y, radius, width, kind="wire"):
    return f'<circle class="{kind}" fill="none" stroke-width="{width}" cx="{x:.3f}" cy="{y:.3f}" r="{radius}"/>'


def placed(shapes, x=0.0, y=0.0, turn=0.0, scale=(1, 1)):
    """Shapes drawn around the origin, moved to a place."""
    return (
        f'<g transform="translate({x:.3f} {y:.3f}) rotate({turn:.2f}) scale({scale[0]:.3f} {scale[1]:.3f})">'
        f"{shapes}</g>"
    )


def everywhere(shapes):
    """Shapes of one quarter, mirrored into all four."""
    return "".join(placed(shapes, scale=(x, y)) for x in (1, -1) for y in (1, -1))


def cut_box(half_x, half_y, cut):
    """A rectangle around the origin without its corners."""
    x, y = half_x, half_y
    return [
        (x - cut, -y),
        (x, cut - y),
        (x, y - cut),
        (x - cut, y),
        (cut - x, y),
        (-x, y - cut),
        (-x, cut - y),
        (cut - x, -y),
    ]


def sparkle(size, waist=0.16, kind="gold", tips=4):
    """A star of slender rays."""
    corners = []
    for i in range(tips * 2):
        turn = math.pi * i / tips
        radius = size if i % 2 == 0 else size * waist
        corners.append((radius * math.sin(turn), -radius * math.cos(turn)))
    return polygon(corners, kind)


def crescent(radius, kind="gold"):
    """A moon that opens to the right."""
    return (
        f'<path class="{kind}" d="M0 {-radius} A{radius} {radius} 0 1 0 0 {radius} '
        f'A{radius * 1.18:.3f} {radius * 1.18:.3f} 0 0 1 0 {-radius}Z"/>'
    )


def scroll(size, turns=1.35, width=0.03):
    """A tendril: from the origin along +x, rolling up into a spiral with a bud at its end."""
    steps = 44
    corners = []
    x = y = heading = 0.0
    for i in range(steps):
        share = i / steps
        corners.append((x, y))
        stride = size * 0.09 * (1 - share) ** 0.8 + size * 0.008
        heading += math.tau * turns / steps * (0.25 + 1.5 * share)
        x += math.cos(heading) * stride
        y += math.sin(heading) * stride
    return path(corners, width) + disc(*corners[-1], width * 1.7, "gold")


def leaf(length, wide, kind="gold"):
    return (
        f'<path class="{kind}" d="M0 0 C{length * 0.3:.3f} {-wide} {length * 0.75:.3f} {-wide * 0.7:.3f} {length} 0 '
        f'C{length * 0.7:.3f} {wide * 0.25:.3f} {length * 0.3:.3f} {wide * 0.4:.3f} 0 0Z"/>'
    )


def flourish(size):
    """Two mirrored bunches of tendrils and leaves that grow along +x."""
    half = (
        scroll(size, 1.4, 0.034)
        + placed(scroll(size * 0.62, 1.3, 0.027), size * 0.2, 0.03, 48)
        + placed(leaf(size * 0.42, size * 0.13), size * 0.12, 0.0, -14)
        + placed(leaf(size * 0.3, size * 0.1), size * 0.36, size * 0.03, -38)
    )
    return half + placed(half, scale=(1, -1))


# ---- the field ---------------------------------------------------------------------------------------------------------
def zones():
    """The middle of every zone, and whether cards lie there one by one."""
    places = []
    for column in range(-2, 3):
        places += [
            (column * COLUMN, MONSTER_ROW, True),
            (column * COLUMN, SPELL_ROW, True),
        ]
    for side in (-1, 1):
        places += [
            (side * PILE_COLUMN * COLUMN, row, False)
            for row in (MONSTER_ROW, SPELL_ROW)
        ]
    places.append((PILE_COLUMN * COLUMN, BANISHED_ROW, False))
    both = [(x * side, y * side, single) for x, y, single in places for side in (1, -1)]
    return [
        *both,
        (-EXTRA_COLUMN * COLUMN, 0, True),
        (EXTRA_COLUMN * COLUMN, 0, True),
    ]


def zone(single):
    """An inlaid pane in a slender frame with a clasp on every corner."""
    x, y = ZONE
    parts = polygon(cut_box(x, y, ZONE_CUT), "floor")
    if single:
        parts += ring(0, 0, 0.5, 0.008, "etch") + placed(sparkle(0.5, 0.1, "faint", 8))
    else:
        square = [(0.44, 0), (0, 0.44), (-0.44, 0), (0, -0.44)]
        parts += path(square, 0.014, "etch", True)
        parts += placed(path(square, 0.014, "etch", True), turn=45)
        parts += ring(0, 0, 0.5, 0.01, "etch")
    parts += path(cut_box(x - 0.09, y - 0.09, ZONE_CUT - 0.03), 0.01, "light", True)
    parts += path(cut_box(x, y, ZONE_CUT), 0.036, "wire", True)
    clasp = placed(sparkle(0.13, 0.34), x - 0.1, y - 0.1, 45) + disc(
        x - 0.1, y - 0.1, 0.026, "gem"
    )
    return parts + everywhere(clasp)


def star_chart():
    """What is engraved in the open floor: circles, a star of twelve points and small stars, barely lighter than it."""
    parts = "".join(
        ring(0, 0, radius, width, "etch")
        for radius, width in (
            (1.35, 0.02),
            (1.5, 0.01),
            (3.1, 0.012),
            (4.3, 0.02),
            (4.45, 0.01),
        )
    )
    tips = [
        (4.3 * math.sin(math.tau * i * 5 / 12), 4.3 * math.cos(math.tau * i * 5 / 12))
        for i in range(12)
    ]
    parts += path(tips, 0.012, "etch", True)
    for i in range(72):
        turn = math.tau * i / 72
        near, far = 4.45, 4.62 if i % 6 else 4.8
        parts += path(
            [
                (near * math.sin(turn), near * math.cos(turn)),
                (far * math.sin(turn), far * math.cos(turn)),
            ],
            0.012,
            "etch",
        )
    for i in range(STARS):
        # The golden angle strews them evenly.
        turn, far = i * 2.39996, 0.72 * math.sqrt(i + 3)
        parts += placed(
            sparkle(0.05 + 0.05 * (i % 4 == 0), 0.2, "star"),
            far * math.sin(turn),
            far * math.cos(turn) * 0.72,
        )
    return parts


def medallion():
    """The sun and the moon in the middle of the field."""
    parts = disc(0, 0, MEDALLION, "deep") + ring(0, 0, MEDALLION, 0.05)
    parts += ring(0, 0, MEDALLION - 0.09, 0.014)
    for i in range(RAYS * 2):
        length = 0.56 if i % 2 == 0 else 0.4
        ray = polygon([(0, -length), (0.055, -0.2), (0, -0.16), (-0.055, -0.2)], "gold")
        parts += placed(ray, turn=i * 180 / RAYS)
    parts += disc(0, 0, 0.17, "gem") + ring(0, 0, 0.19, 0.03)
    return parts


def braid(length, height, period, width):
    """Two bands that cross each other again and again, from the origin along +x, with a gem in every eye."""
    count = max(2, round(length / period))
    period = length / count
    steps = count * 14
    parts = ""
    for side in (1, -1):
        wave = [
            (
                length * i / steps,
                side * height * math.sin(math.pi * count * i / steps),
            )
            for i in range(steps + 1)
        ]
        parts += path(wave, width)
    for i in range(count):
        parts += disc((i + 0.5) * period, 0, height * 0.42, "gem")
    return parts


def border():
    """The field's rich frame: a violet band between golden bars, with a braid that runs all around."""
    x, y = HALF
    outer, inner = cut_box(x, y, CUT), cut_box(x - 0.34, y - 0.34, CUT - 0.14)
    parts = f'<path class="band" fill-rule="evenodd" d="M{points(outer)}Z M{points(inner)}Z"/>'
    middle = cut_box(x - 0.17, y - 0.17, CUT - 0.07)
    for i, start in enumerate(middle):
        end = middle[(i + 1) % len(middle)]
        length = math.dist(start, end)
        turn = math.degrees(math.atan2(end[1] - start[1], end[0] - start[0]))
        parts += placed(braid(length, 0.075, 0.36, 0.02), *start, turn)
    parts += path(outer, 0.075, closed=True) + path(inner, 0.045, closed=True)
    parts += path(cut_box(x - 0.4, y - 0.4, CUT - 0.16), 0.012, closed=True)
    for corner in outer:
        parts += disc(*corner, 0.1, "gold") + disc(*corner, 0.06, "gem")
    return parts


def field():
    """Everything within the frame."""
    parts = polygon(cut_box(*HALF, CUT), "night") + star_chart()
    # The line between the halves, with a flourish at each end of the medallion's axis.
    for side in (1, -1):
        parts += placed(
            path([(2.6, 0), (4.35, 0)], 0.026)
            + placed(flourish(0.62), 2.72, 0)
            + placed(sparkle(0.2), 4.45, 0),
            scale=(side, 1),
        )
    parts += medallion()
    for x, y, single in zones():
        parts += placed(zone(single), x, y)
    return parts + border()


def collar():
    """The floor around the field, with a tendril from each of the field's corners."""
    x, y = HALF
    outline = cut_box(x + COLLAR, y + COLLAR, CUT + 0.3)
    parts = polygon(outline, "deep") + path(outline, 0.06, closed=True)
    parts += path(
        cut_box(x + COLLAR - 0.12, y + COLLAR - 0.12, CUT + 0.26), 0.014, "light", True
    )
    for side in (1, -1):
        for row in range(-4, 5):
            parts += placed(sparkle(0.13, 0.26), side * (x + 0.29), row * 0.94)
        for column in range(-6, 7):
            parts += placed(sparkle(0.13, 0.26), column * 0.94, side * (y + 0.29))
    return parts


def board():
    return collar() + field()


# ---- around the board --------------------------------------------------------------------------------------------------
def petal_width(share):
    """Half a petal's width at a share of its length; sanctum_shapes.gd builds the same outline."""
    return (
        PETAL[0]
        * (0.66 + 0.34 * math.sin(math.pi * 0.8 * share))
        * (1 - share**4) ** 0.9
    )


def petal_outline(inset=0.0):
    """A petal from its foot at the origin along +y, drawn in from its edge."""
    length = PETAL[1]
    shares = [i / 60 for i in range(61)]
    side = [
        (max(petal_width(share) - inset, 0), share * (length - 2.4 * inset))
        for share in shares
    ]
    return side + [(-x, y) for x, y in reversed(side)]


def petal(kind):
    """An enamel petal: a star or a moon near its tip, over the tendrils at its foot. Its spine and its rim are solid."""
    parts = polygon(petal_outline(), "violet" if kind == "star" else "indigo")
    parts += path(petal_outline(0.12), 0.02)
    parts += placed(flourish(0.56), 0, 0.72, 90)
    if kind == "star":
        sign = placed(sparkle(0.22, 0.24), turn=45) + sparkle(0.4, 0.18)
        return parts + placed(sign + disc(0, 0, 0.075, "gem"), 0, 2.0)
    return (
        parts
        + placed(crescent(0.23), 0.0, 2.0, 90)
        + placed(sparkle(0.12, 0.22), 0, 1.92)
    )


def orbit():
    """A flat ring that carries the moon's phases and a scale of stars."""
    near, far = ORBIT
    middle = (near + far) / 2
    band = f'<circle class="deep" r="{middle}" style="fill:none;stroke-width:{far - near};stroke:#0f0d38"/>'
    parts = "".join(
        ring(0, 0, radius, width)
        for radius, width in (
            (near + 0.06, 0.1),
            (near + 0.3, 0.03),
            (far - 0.3, 0.03),
            (far - 0.06, 0.1),
        )
    )
    for i in range(ORBIT_MARKS * 6):
        length = 0.24 if i % 6 == 0 else 0.12
        turn = 360 * i / (ORBIT_MARKS * 6)
        parts += placed(
            path([(0, far - 0.34), (0, far - 0.34 - length)], 0.018), turn=turn
        )
    for i in range(ORBIT_MARKS):
        phase = i % 8
        sign = disc(0, 0, 0.36, "gold") + disc(0, 0, 0.31, "deep")
        if i % 2:
            sign = sparkle(0.4, 0.2) + disc(0, 0, 0.07, "gem")
        elif phase == 4:
            sign += disc(0, 0, 0.24, "gem")
        else:
            sign += placed(crescent(0.24), turn=0 if phase < 4 else 180)
        parts += placed(placed(sign, 0, middle - 0.08), turn=360 * i / ORBIT_MARKS)
    return band + parts


def drawing(shapes, corner, size, pixels, style):
    """An SVG document: `corner` and `size` say which part of the shapes it shows, `style` whether colours or parts."""
    width, height = (round(side * pixels / 4) * 4 for side in size)
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" preserveAspectRatio="none" '
        f'viewBox="{corner[0]} {corner[1]} {size[0]} {size[1]}"><defs>{GRADIENTS}</defs>'
        f"<style>.wire, .etch, .light {{ stroke-linecap: round; stroke-linejoin: round }} {style}</style>{shapes}</svg>"
    )
