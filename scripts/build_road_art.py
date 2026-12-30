#!/usr/bin/env python3
"""Paint the traffic light and school sign in the game's style: Pixar-meets-gouache storybook 3D.

Rounded matte solids, visible dry-brush gouache strokes on paper grain, gentle ambient occlusion,
a soft warm rim light and a delicate dark-brown hand-drawn line. No glossy highlights, no neon.
Needs pillow, numpy and scipy.
"""
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter, zoom

OUT = Path(__file__).resolve().parent.parent / "assets/town/2d"
SS, KEEP = 6, 3                       # painted at 6 px per map unit, saved at 3
INK = np.array([84, 52, 36.0])        # warm dark brown, never black
CREAM = np.array([255, 250, 232.0])
SAGE, HONEY, TERRACOTTA = (96, 128, 112), (206, 150, 86), (203, 98, 72)
LIGHT = np.array([-0.55, -0.62, 0.56]) / np.linalg.norm([-0.55, -0.62, 0.56])
rng = np.random.default_rng(7)


def noise(h, w, cell_y, cell_x):
    small = rng.standard_normal((h // cell_y + 4, w // cell_x + 4))
    big = zoom(small, (cell_y, cell_x), order=1)[:h, :w]
    return big / (np.abs(big).max() or 1)


class Picture:
    wobble = 0.5
    texture = 0.3                           # brush and paper grain; kept low so pictures stay sharp

    def __init__(self, w, h):
        self.w, self.h = w * SS, h * SS
        self.rgb = np.zeros((self.h, self.w, 3))
        self.a = np.zeros((self.h, self.w))

    def mask(self, kind, box, r=0):
        m = Image.new("L", (self.w, self.h), 0)
        d = ImageDraw.Draw(m)
        if kind == "poly":
            d.polygon([(x * SS, y * SS) for x, y in box], fill=255)
        else:
            xy = [v * SS for v in box]
            d.ellipse(xy, fill=255) if kind == "oval" else d.rounded_rectangle(xy, r * SS, fill=255)
        return np.asarray(m) > 127

    def lay(self, box, rgb, alpha):
        """Paint rgb over one rectangle of the picture."""
        alpha = np.clip(alpha, 0, 1)
        below = self.a[box]
        out = alpha + below * (1 - alpha)
        mix = (np.clip(rgb, 0, 255) * alpha[..., None] + self.rgb[box] * (below * (1 - alpha))[..., None])
        self.rgb[box] = mix / np.maximum(out, 1e-6)[..., None]
        self.a[box] = out

    @staticmethod
    def around(m, pad):
        ys, xs = np.nonzero(m)
        return (slice(max(ys.min() - pad, 0), ys.max() + pad), slice(max(xs.min() - pad, 0), xs.max() + pad))

    def strokes(self, m, angle):
        """Short dry-brush strokes, each a little lighter or darker than the paint under it."""
        h, w = m.shape
        layer = Image.new("L", (w, h), 128)
        d = ImageDraw.Draw(layer)
        for _ in range(int(m.sum() / (SS * SS * 7)) + 6):
            x, y = rng.uniform(0, w), rng.uniform(0, h)
            a = angle + rng.normal(0, 0.22)
            long, wide = rng.uniform(5, 13) * SS, rng.uniform(1.2, 3.0) * SS
            tone = int(128 + rng.normal(0, 46))
            for k in range(-2, 3):                # bristles leave gaps inside a stroke
                ox, oy = -math.sin(a) * k * wide / 5, math.cos(a) * k * wide / 5
                t0, t1 = rng.uniform(-0.5, -0.25), rng.uniform(0.25, 0.5)
                d.line([(x + ox + math.cos(a) * long * t0, y + oy + math.sin(a) * long * t0),
                        (x + ox + math.cos(a) * long * t1, y + oy + math.sin(a) * long * t1)],
                       fill=max(0, min(255, tone + int(rng.normal(0, 16)))), width=max(1, int(wide / 6)))
        return gaussian_filter(np.asarray(layer, float) - 128, 1.1) / 128

    def solid(self, full, colour, bevel=6, line=1.5, angle=1.3, shade=1.0):
        box = self.around(full, 8 * SS)
        m = full[box]
        h, w = m.shape
        # the part casts a soft shade on whatever it sits on
        cast = np.roll(gaussian_filter(m * 1.0, 2.4 * SS), (int(2 * SS), int(1.2 * SS)), (0, 1))
        self.lay(box, np.ones((h, w, 3)) * INK * 0.8, cast * 0.45 * self.a[box])
        if line:
            width = line * SS * (1 + self.wobble * noise(h, w, 30, 30))       # the line swells and thins like a hand's
            self.lay(box, np.ones((h, w, 3)) * INK, gaussian_filter((distance_transform_edt(~m) <= width) * 1.0, 1.2))
        r = bevel * SS
        inside = distance_transform_edt(m)
        d = np.minimum(inside, r)
        z = gaussian_filter(np.sqrt(np.clip(r * r - (r - d) ** 2, 0, None)), SS * 1.0) * 0.85
        dy, dx = np.gradient(z)
        n = np.dstack([-dx, -dy, np.ones_like(z)])
        n /= np.linalg.norm(n, axis=2, keepdims=True)
        t = np.clip((n @ LIGHT - LIGHT[2]) / (1 - LIGHT[2]), -1, 1) * shade
        t = (t + 0.18 * noise(h, w, 22, 22))[..., None]               # washes that are never quite even
        base = np.array(colour, float)
        lit = base + (CREAM - base) * 0.42
        deep = base * [0.66, 0.50, 0.46] + [16, 2, 0]                 # warm shadow, a little inner glow
        rgb = np.where(t > 0, base + (lit - base) * np.clip(t, 0, 1), base + (deep - base) * np.clip(-t, 0, 1))
        rim = np.clip(1 - inside / (2.4 * SS), 0, 1) * np.clip(n[..., 0] * 0.7 + n[..., 1] * 0.7, 0, 1) * m
        rgb += (CREAM - rgb) * (rim * 0.85)[..., None]
        paint = self.strokes(m, angle)
        tooth = 0.05 * noise(h, w, 4, 4) + 0.03 * noise(h, w, 2, 2)
        rgb *= (1 + self.texture * (0.10 * paint + 0.4 * tooth))[..., None]
        rgb[..., 0] += paint * 5 * self.texture                                      # strokes shift warm and cool
        rgb[..., 2] -= paint * 5 * self.texture
        self.lay(box, rgb, gaussian_filter(m * 1.0, 0.8))

    def glow(self, cx, cy, radius, colour, strength):
        y, x = np.mgrid[0:self.h, 0:self.w] / SS
        a = np.clip(1 - np.hypot(x - cx, y - cy) / radius, 0, 1) ** 1.5 * strength
        box = self.around(a > 0, 2)
        self.lay(box, np.ones(a[box].shape + (3,)) * colour, a[box])

    def lens(self, cx, cy, r, colour, on):
        self.solid(self.mask("oval", (cx - r - 2, cy - r - 2, cx + r + 2, cy + r + 2)), (70, 66, 58), 2, 1.0, 0.2)
        face = colour if on else tuple(int(c * 0.34 + k * 0.66) for c, k in zip(colour, (112, 100, 88)))
        self.solid(self.mask("oval", (cx - r, cy - r, cx + r, cy + r)), face, r, 0.8, 0.8, 0.8 if on else 1.0)
        if on:
            self.glow(cx, cy + 1, r, (255, 232, 170), 0.85)
        self.glow(cx - r * 0.34, cy - r * 0.4, r * 0.55, CREAM, 0.6 if on else 0.3)

    def save(self, name, keep=KEEP):
        rgba = np.dstack([np.clip(self.rgb, 0, 255), self.a * 255]).astype(np.uint8)
        size = (int(self.w // SS * keep), int(self.h // SS * keep))
        Image.fromarray(rgba, "RGBA").resize(size, Image.LANCZOS).save(OUT / f"{name}.webp", quality=97, method=6)


def pole(p, cx, top, ground):
    p.solid(p.mask("box", (cx - 4.5, top, cx + 4.5, ground - 6), 4), SAGE, 4.5, angle=1.57)
    p.solid(p.mask("poly", [(cx - 8, ground - 14), (cx + 8, ground - 14), (cx + 13, ground - 1), (cx - 13, ground - 1)]), SAGE, 6, angle=0.1)
    p.solid(p.mask("box", (cx - 7, ground - 19, cx + 7, ground - 12), 3), HONEY, 3.5, 1.2, 0.05)


def traffic_light(name, red):
    p = Picture(80, 216)
    pole(p, 40, 106, 210)
    p.solid(p.mask("box", (16, 12, 64, 121), 19), SAGE, 13, 1.7)
    p.solid(p.mask("oval", (33.5, 3, 46.5, 16)), HONEY, 6.5, 1.3)
    for i, (colour, on) in enumerate([((236, 76, 50), red), ((232, 175, 72), False), ((100, 196, 78), not red)]):
        cy = 32 + i * 32
        p.lens(40, cy, 11, colour, on)
        hood = p.mask("oval", (25, cy - 16.5, 55, cy + 12)) & ~p.mask("oval", (24, cy - 11, 56, cy + 22))
        p.solid(hood, (80, 108, 96), 3, 1.0, 0.0)
        if on:
            p.glow(40, cy, 30, colour, 0.6)
    p.save(name)


def child(p, x, y, s):
    dark = (92, 62, 48)

    def limb(a, b, wide):
        m = Image.new("L", (p.w, p.h), 0)
        d = ImageDraw.Draw(m)
        pts = [((x + u * s) * SS, (y + v * s) * SS) for u, v in (a, b)]
        d.line(pts, fill=255, width=int(wide * s * SS))
        for px, py in pts:
            d.ellipse((px - wide * s * SS / 2, py - wide * s * SS / 2, px + wide * s * SS / 2, py + wide * s * SS / 2), fill=255)
        p.solid(np.asarray(m) > 127, dark, wide * s / 2, 0)

    limb((0, 4), (0, 12), 10.5)                     # body
    limb((-2, 13), (-6, 22), 5.6)                # back leg
    limb((2, 13), (6, 22), 5.6)                  # front leg
    limb((3, 4), (9, 10), 4.6)                   # arms
    limb((-3, 4), (-8, 10), 4.6)
    p.solid(p.mask("oval", (x - 6.5 * s, y - 12 * s, x + 6.5 * s, y + 1 * s)), dark, 6.5 * s, 0)


def school_sign(name):
    p = Picture(96, 150)
    pole(p, 48, 70, 144)
    p.solid(p.mask("poly", [(44, 7), (48, 3), (52, 7), (87, 39), (91, 43), (87, 47), (52, 79), (48, 83), (44, 79), (9, 47), (5, 43), (9, 39)]), TERRACOTTA, 8, 1.7, 0.8)
    p.solid(p.mask("poly", [(48, 13), (80, 43), (48, 73), (16, 43)]), (244, 200, 104), 12, 1.1, 0.8, 0.8)
    child(p, 39, 33, 1.1)
    child(p, 59, 40, 0.86)
    p.save(name)


if __name__ == "__main__":
    traffic_light("road_red", True)
    traffic_light("road_green", False)
    school_sign("road_school")
