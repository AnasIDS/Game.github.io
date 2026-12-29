#!/usr/bin/env python3
"""Turn a repaint on a green background into a game picture: cut out the green, then place it exactly
where the original picture sits (same size and footing), keeping the original's soft ground shadow.

Usage: fit_repaint.py REPAINT ORIGINAL OUT   (needs pillow, numpy, scipy)
"""
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import binary_erosion, label


def cut(path):
    rgb = np.asarray(Image.open(path).convert("RGB"), float)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    spill = g - np.maximum(r, b)                     # how much greener than anything painted
    a = np.clip((110 - spill) / 70, 0, 1)
    parts, n = label(a > 0.5)                        # drop stray specks
    if n:
        size = np.bincount(parts.ravel())
        a[(parts > 0) & (size[parts] < size[1:].max() * 0.002)] = 0
    edge = (a > 0) & ~binary_erosion(a > 0.99, iterations=3)
    g = np.where(edge, np.minimum(g, np.maximum(r, b)), g)
    return Image.fromarray(np.dstack([r, g, b, a * 255]).astype(np.uint8), "RGBA")


def solid_box(im):
    return im.getchannel("A").point(lambda v: 255 if v > 200 else 0).getbbox()


def fit(repaint, original, out):
    old = Image.open(original).convert("RGBA")
    new = cut(repaint)
    box, target = solid_box(new), solid_box(old)
    new = new.crop(box)
    k = min((target[2] - target[0]) / new.width, (target[3] - target[1]) / new.height)
    new = new.resize((round(new.width * k), round(new.height * k)), Image.LANCZOS)
    a = np.asarray(old).copy()
    a[a[..., 3] > 140] = 0                           # keep only what was see-through: the shadow
    canvas = Image.fromarray(a, "RGBA")
    canvas.alpha_composite(new, ((target[0] + target[2] - new.width) // 2, target[3] - new.height))
    canvas.save(out, quality=95, method=6)


if __name__ == "__main__":
    fit(*sys.argv[1:4])
