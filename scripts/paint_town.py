#!/usr/bin/env python3
"""Paint the town's buildings, trees, furniture and objects in a gouache manner, keeping their lines.

Always starts from the pictures committed in git, so running it again never paints twice.
Cars, ground tiles, night lights and colour masks are left alone. Needs pillow, numpy, scipy.
"""
import io, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, binary_erosion, distance_transform_edt, median_filter
def paint(im, u=None):
    a = np.asarray(im.convert('RGBA'), float).copy(); rgb, al = a[..., :3].copy(), a[..., 3]
    h, w = al.shape; rng = np.random.default_rng(7); u = u or max(w, h) / 320
    lum = rgb @ [0.3, 0.59, 0.11]
    fill = binary_erosion((al > 200) & (lum > 85), iterations=2)          # colour areas only; lines stay as they are
    def dabs(count, lw, wd, seed_angle):
        layer = Image.new('L', (w, h), 128); d = ImageDraw.Draw(layer)
        for _ in range(count):
            x, y = rng.uniform(0, w), rng.uniform(0, h); t = seed_angle + rng.normal(0, .35)
            l = rng.uniform(.6, 1.4) * lw * u
            d.line([(x, y), (x + np.cos(t) * l, y + np.sin(t) * l)], fill=int(np.clip(128 + rng.normal(0, 55), 0, 255)), width=max(2, int(rng.uniform(.6, 1.4) * wd * u)))
        return gaussian_filter(np.asarray(layer, float) - 128, .8 * u) / 128
    k = int(w * h / (u * u) / 90)
    big, small = dabs(k // 3, 26, 11, -.6), dabs(k, 11, 3.5, -.9)
    wash = gaussian_filter(rng.normal(0, 1, (h, w)), 14 * u); wash /= np.abs(wash).max()
    tone = .17 * big + .11 * small + .08 * wash
    yy, xx = np.mgrid[0:h, 0:w]
    sun = np.clip(1 - (xx / w * .7 + yy / h * .9), -.6, .7)                 # light from the upper left
    t = (tone + .16 * sun)[..., None]
    warm, cool = np.array([255, 236, 190.]), np.array([96, 62, 70.])
    # matte: pull the glassy highlights back to the colour around them
    base = np.dstack([median_filter(rgb[..., i], size=int(13 * u) | 1) for i in range(3)])
    sat = rgb.max(2) - rgb.min(2)
    gloss = gaussian_filter(((rgb @ [0.3, .59, .11] - base @ [0.3, .59, .11] > 16) & (sat < 150) & (sat > 25) & fill) * 1.0, 1.0 * u)[..., None]
    rgb0, rgb = rgb, rgb * (1 - .75 * gloss) + base * .75 * gloss
    # shade gathers where parts meet, mostly along their lower and right edges
    near = np.clip(1 - distance_transform_edt(fill) / (9 * u), 0, 1)
    gy, gx = np.gradient(gaussian_filter(fill * 1.0, 4 * u))
    side = np.clip(-(gx + gy) * 9 * u, 0, 1)
    t = t - (gaussian_filter(near * side, 1.5 * u) * .55 + near * .10)[..., None]
    # leaves: clumps of light and dark dabs on greens
    r0, g0, b0 = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    green = gaussian_filter(((g0 > r0 * 1.12) & (g0 > b0 * 1.2) & fill) * 1.0, .8)[..., None]
    def leaves(count, size):
        layer = Image.new('L', (w, h), 0); d = ImageDraw.Draw(layer)
        ys, xs = np.nonzero(green[..., 0] > .5)
        for i in (rng.integers(0, len(xs), count) if len(xs) else []):
            x, y, l = xs[i], ys[i], rng.uniform(.6, 1.3) * size * u; q = rng.normal(-.6, .5)
            c, s_ = np.cos(q) * l, np.sin(q) * l
            d.polygon([(x - c, y - s_), (x - s_ * .45, y + c * .45), (x + c, y + s_), (x + s_ * .45, y - c * .45)], fill=int(rng.uniform(90, 230)))
        return gaussian_filter(np.asarray(layer, float), .5 * u)[..., None] / 255
    n_ = int((green > .5).sum() / (u * u) / 190)
    soft = gaussian_filter(rgb0 @ [.3, .59, .11], 6 * u)
    relief = np.clip((rgb0 @ [.3, .59, .11] - soft) / 30, -1, 1)[..., None] + (sun[..., None] - .1)
    olive = np.where(relief > 0, np.array([112, 148, 46.]) + np.clip(relief, 0, 1) * [70, 66, 16], np.array([112, 148, 46.]) + np.clip(-relief, 0, 1) * [-70, -78, -16])
    rgb = rgb * (1 - .7 * green) + olive * .7 * green
    lit, dark = leaves(n_ // 2, 9) * np.clip(sun + .55, 0, 1)[..., None], leaves(n_ // 2, 10) * np.clip(.65 - sun, 0, 1)[..., None]
    rgb = rgb + (np.array([196, 214, 86.]) - rgb) * np.clip(lit * green * .55, 0, 1)
    rgb = rgb + (np.array([44, 78, 36.]) - rgb) * np.clip(dark * green * .55, 0, 1)
    L0 = gaussian_filter(median_filter(rgb0 @ [.3, .59, .11], size=int(15 * u) | 1), 2 * u); ey, ex = np.gradient(L0)
    under = np.clip(gaussian_filter(np.maximum(ey + .5 * ex, 0) * 1.0, 3.5 * u) * u / 1.3, 0, 1)[..., None]
    rgb = rgb + (np.array([30, 56, 30.]) - rgb) * np.clip(under * green * .9, 0, .8)
    # mottled paint on everything else
    blot = gaussian_filter(rng.normal(0, 1, (h, w)), 4 * u); blot /= blot.std() * 3
    strength = np.clip((sat / np.maximum(rgb0.max(2), 1) - .10) / .35, .15, 1)[..., None]
    t = t * (.35 + .65 * strength) + (blot * .045)[..., None] * (1 - green) * strength
    out = np.where(t > 0, rgb + (warm - rgb) * t, rgb + (cool - rgb) * -t)
    pale = gaussian_filter((((rgb0 @ [.3, .59, .11]) > 175) & (sat < 60) & fill) * 1.0, 1.0)[..., None]
    out = out * (1 - .65 * pale) + (rgb0 * [1.0, .975, .91] + (t > 0) * 6) * .65 * pale
    g = (out @ [0.3, 0.59, 0.11])[..., None]; out = g + (out - g) * 1.18     # richer colour
    m = gaussian_filter(fill * 1.0, .6)[..., None]
    a[..., :3] = np.clip(rgb * (1 - m) + out * m, 0, 255)
    return Image.fromarray(a.astype(np.uint8), 'RGBA')

ROOT = Path(__file__).resolve().parent.parent

if __name__ == "__main__":
    tracked = subprocess.check_output(["git", "-C", str(ROOT), "ls-files", "assets/town/2d"], text=True).split()
    todo = [p for p in tracked if Path(p).name[:2] in ("b_", "n_", "p_", "f_") and p.endswith(".webp")
            and not Path(p).stem.endswith(("_l", "_t"))]
    for i, p in enumerate(todo, 1):
        old = subprocess.check_output(["git", "-C", str(ROOT), "show", f"HEAD:{p}"])
        paint(Image.open(io.BytesIO(old))).save(ROOT / p, quality=95, method=5)
        if i % 50 == 0 or i == len(todo):
            print(f"{i}/{len(todo)}", flush=True)
