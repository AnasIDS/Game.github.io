#!/usr/bin/env python3
"""Paint the fairground: the place itself, its night lights, the turning wheel and the wheel's cabins.

Uses the painter in build_road_art.py. Needs pillow, numpy and scipy.
"""
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_road_art import OUT, SS, Picture  # noqa: E402

Picture.texture, Picture.wobble = 0.1, 0.12
CREAM, RED, TEAL = (250, 236, 206), (211, 85, 60), (58, 128, 122)
GOLD, BLUE, ROSE, WOOD = (242, 176, 56), (91, 150, 200), (226, 122, 146), (176, 118, 70)
HUB, R = (392, 168), 128            # the wheel on the fairground picture, in map units


def box(p, x0, y0, x1, y1, colour, r=4, bevel=5, line=2.0):
    p.solid(p.mask("box", (x0, y0, x1, y1), r), colour, bevel, line)


def shape(p, kind, pts, colour, bevel=6, line=2.0, r=0):
    p.solid(p.mask(kind, pts, r), colour, bevel, line)


def beam(p, a, b, wide, colour, line=1.8):
    dx, dy = b[0] - a[0], b[1] - a[1]
    n = math.hypot(dx, dy)
    ox, oy = -dy / n * wide / 2, dx / n * wide / 2
    shape(p, "poly", [(a[0] + ox, a[1] + oy), (b[0] + ox, b[1] + oy), (b[0] - ox, b[1] - oy), (a[0] - ox, a[1] - oy)], colour, wide / 2, line)


def paste(p, name, cx, foot, height, tint=None):
    """One of the town's own pictures, set on this one."""
    im = Image.open(OUT / f"{name}.webp").convert("RGBA")
    if tint:
        rgb = np.asarray(im, float)
        rgb[..., :3] *= np.array(tint, float) / 255
        im = Image.fromarray(rgb.astype(np.uint8), "RGBA")
    h = int(height * SS)
    w = round(im.width * h / im.height)
    im = np.asarray(im.resize((w, h), Image.LANCZOS), float)
    x, y = int(cx * SS - w / 2), int(foot * SS - h)
    p.lay((slice(y, y + h), slice(x, x + w)), im[..., :3], im[..., 3] / 255)


def flags(p, a, b, n, sag):
    pts = [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n + math.sin(math.pi * i / n) * sag) for i in range(n + 1)]
    for i in range(n):
        beam(p, pts[i], pts[i + 1], 1.6, WOOD, 0)
    for i in range(n):
        (x0, y0), (x1, y1) = pts[i], pts[i + 1]
        shape(p, "poly", [(x0 + 2, y0), (x1 - 2, y1), ((x0 + x1) / 2, (y0 + y1) / 2 + 17)], (RED, GOLD, TEAL, ROSE)[i % 4], 3, 1.4)


def fairground():
    p = Picture(560, 440)
    hx, hy = HUB
    for dx in (-84, 84):                                   # the wheel's stand, behind everything
        beam(p, (hx, hy), (hx + dx, 372), 17, TEAL)
    beam(p, (hx - 56, 298), (hx + 56, 298), 11, TEAL)
    # carousel: floor, poles, horses, striped roof
    cx = 138
    box(p, 24, 356, 252, 388, WOOD, 12, 9)
    box(p, 30, 348, 246, 366, GOLD, 9, 7)
    for x in (46, 108, 168, 230):
        box(p, x - 4, 220, x + 4, 354, CREAM, 4, 4, 1.6)
    box(p, cx - 26, 222, cx + 26, 352, TEAL, 6, 12)
    for x, tint in ((76, (255, 214, 120)), (138, (245, 160, 170)), (200, (150, 200, 235))):
        box(p, x - 2.5, 236, x + 2.5, 320, GOLD, 2, 2, 1.2)
        paste(p, "f_horse", x, 340, 66, tint)
    apex = (cx, 116)
    edge = [cx - 130 + 260 * i / 8 for i in range(9)]
    for i in range(8):
        shape(p, "poly", [apex, (edge[i + 1], 224), (edge[i], 224)], RED if i % 2 == 0 else CREAM, 14, 1.8)
    for i in range(8):
        shape(p, "oval", (edge[i] + 1, 210, edge[i + 1] - 1, 240), CREAM if i % 2 == 0 else RED, 11, 1.8)
    box(p, cx - 2.5, 78, cx + 2.5, 120, WOOD, 2, 2, 1.4)
    shape(p, "poly", [(cx + 2, 80), (cx + 40, 90), (cx + 2, 101)], TEAL, 6)
    shape(p, "oval", (cx - 8, 108, cx + 8, 124), GOLD, 8)
    flags(p, (cx + 112, 196), (hx - 8, hy + 6), 7, 34)
    # duck pond
    shape(p, "oval", (384, 344, 548, 418), WOOD, 12)
    shape(p, "oval", (394, 350, 538, 406), BLUE, 10, 1.6)
    paste(p, "p_ducky", 432, 398, 44)
    paste(p, "p_ducky", 494, 386, 38)
    # the sign on two posts; the game writes the name on it
    for x in (222, 362):
        box(p, x - 6, 372, x + 6, 432, WOOD, 4, 5)
    box(p, 168, 366, 416, 420, WOOD, 16, 8)
    box(p, 178, 374, 406, 412, CREAM, 10, 5, 1.6)
    for x in (178, 406):
        shape(p, "oval", (x - 11, 358, x + 11, 380), GOLD, 11)
    for x, y, col in ((36, 130, RED), (58, 108, GOLD), (522, 108, BLUE), (540, 138, ROSE)):
        beam(p, (x, y + 16), (x + (6 if x < 280 else -6), 214), 1.4, WOOD, 0)
        shape(p, "oval", (x - 14, y - 18, x + 14, y + 18), col, 14)
    p.save("b_fair", 1.5)


def night_lights():
    p = Picture(560, 440)
    spots = [(8 + 260 * i / 16, 222) for i in range(17)] + [(178 + 228 * i / 9, 368) for i in range(10)] + [(HUB[0], HUB[1])]
    for x, y in spots:
        p.glow(x, y, 11, (255, 214, 120), 0.75)
        p.glow(x, y, 4, (255, 250, 222), 1.0)
    p.save("b_fair_l", 1.5)


def wheel():
    p = Picture(288, 288)
    c = 144
    for i in range(8):
        a = math.tau * i / 8
        beam(p, (c, c), (c + math.cos(a) * R, c + math.sin(a) * R), 7, CREAM)
    for radius, wide, colour in ((R, 11, RED), (R * 0.62, 6, GOLD)):
        ring = p.mask("oval", (c - radius - wide / 2, c - radius - wide / 2, c + radius + wide / 2, c + radius + wide / 2))
        ring &= ~p.mask("oval", (c - radius + wide / 2, c - radius + wide / 2, c + radius - wide / 2, c + radius - wide / 2))
        p.solid(ring, colour, wide / 2, 1.8)
    for i in range(8):
        a = math.tau * i / 8
        x, y = c + math.cos(a) * R, c + math.sin(a) * R
        shape(p, "oval", (x - 7, y - 7, x + 7, y + 7), GOLD, 7, 1.6)
    shape(p, "oval", (c - 22, c - 22, c + 22, c + 22), TEAL, 20)
    shape(p, "oval", (c - 9, c - 9, c + 9, c + 9), GOLD, 9)
    p.save("fair_wheel", 1.5)


def cabins():
    for k, colour in enumerate((RED, GOLD, TEAL, ROSE)):
        p = Picture(44, 48)
        box(p, 20, 1, 24, 14, WOOD, 2, 2, 1.4)
        shape(p, "poly", [(4, 18), (22, 6), (40, 18)], colour, 7)
        box(p, 7, 17, 37, 44, colour, 9, 9)
        box(p, 12, 22, 32, 32, CREAM, 4, 3, 1.4)
        p.save(f"fair_cab{k}", 2)


if __name__ == "__main__":
    fairground()
    night_lights()
    wheel()
    cabins()
