"""Draws the Fresh Pair launcher icon into the Android res folders.

The mark is the broken ring from an eye chart around a contact lens.
Run from anywhere:  python scripts/make-icons.py   (needs Pillow)
"""
from math import cos, radians, sin
from pathlib import Path

from PIL import Image, ImageDraw

RES = Path(__file__).resolve().parent.parent / "android/app/src/main/res"

INK, SALINE, AQUA = "#10272f", "#f1f5f6", "#a8dbe9"
DENSITIES = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}
SS = 4  # draw this many times larger, then scale down for smooth edges

# Geometry on the 108-unit adaptive icon canvas. Launchers show the middle 72.
CENTRE = 54
RING = 27  # outer radius; the stroke and the gap are both a fifth of the diameter
STROKE = RING * 2 / 5
LENS = 17
DOT = 9  # centre of the single-colour (themed) icon
GAP_ANGLE = -45  # the gap points up and to the right


def disc(draw, unit, radius, fill):
    lo, hi = (CENTRE - radius) * unit, (CENTRE + radius) * unit
    draw.ellipse([lo, lo, hi, hi], fill=fill)


def ring_mask(px):
    unit = px / 108
    mask = Image.new("L", (px, px), 0)
    draw = ImageDraw.Draw(mask)
    disc(draw, unit, RING, 255)
    disc(draw, unit, RING - STROKE, 0)

    # The gap has parallel sides, like the one on an eye chart.
    a = radians(GAP_ANGLE)
    along, across, half, far = (cos(a), sin(a)), (-sin(a), cos(a)), STROKE / 2, RING + 4
    corners = [(1, 0), (1, far), (-1, far), (-1, 0)]
    draw.polygon(
        [
            ((CENTRE + across[0] * half * side + along[0] * dist) * unit,
             (CENTRE + across[1] * half * side + along[1] * dist) * unit)
            for side, dist in corners
        ],
        fill=0,
    )
    return mask


def mark(px, ring_fill, inner_radius, inner_fill, background=(0, 0, 0, 0)):
    big = px * SS
    image = Image.new("RGBA", (big, big), background)
    disc(ImageDraw.Draw(image), big / 108, inner_radius, inner_fill)
    image.paste(ring_fill, mask=ring_mask(big))
    return image.resize((px, px), Image.LANCZOS)


def legacy(px, shape):
    """Flat icon for Android 7, which has no adaptive icons."""
    canvas = px * 3 // 2  # the visible 72 units become px
    edge = (canvas - px) // 2
    image = mark(canvas, SALINE, LENS, AQUA, INK).crop((edge, edge, edge + px, edge + px))

    big = px * SS
    mask = Image.new("L", (big, big), 0)
    draw = ImageDraw.Draw(mask)
    if shape == "round":
        draw.ellipse([0, 0, big - 1, big - 1], fill=255)
    else:
        draw.rounded_rectangle([0, 0, big - 1, big - 1], radius=big * 0.22, fill=255)
    image.putalpha(mask.resize((px, px), Image.LANCZOS))
    return image


for density, scale in DENSITIES.items():
    folder = RES / f"mipmap-{density}"
    layer = round(108 * scale)
    flat = round(48 * scale)
    mark(layer, SALINE, LENS, AQUA).save(folder / "ic_launcher_foreground.png")
    mark(layer, "white", DOT, "white").save(folder / "ic_launcher_monochrome.png")
    legacy(flat, "square").save(folder / "ic_launcher.png")
    legacy(flat, "round").save(folder / "ic_launcher_round.png")
    print(f"{density}: layers {layer}px, flat {flat}px")
