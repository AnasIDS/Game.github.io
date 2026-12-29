"""Cut the painted avatar pictures into stackable layers: build_avatar_art.py <pictures dir>
Each picture is the base child with one thing changed, so a layer is what differs from the base."""
import base64, io, json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import binary_fill_holes

src = Path(sys.argv[1]); out = Path(__file__).resolve().parent.parent / "assets/me/art.js"
SCALE = 0.5

def load(n): return np.array(Image.open(src / f"{n}.jpeg").convert("RGB")).astype(np.int16)
def green(a): return (a[..., 1] > 150) & (a[..., 1] - a[..., 0] > 60) & (a[..., 1] - a[..., 2] > 60)
def filt(m, f): return np.array(Image.fromarray((m * 255).astype(np.uint8)).filter(f)) > 127

# garments are solid: fill what the difference missed where their colour is close to the base
SOLID = set("tee stripe rain blouse cardigan pinny dress abaya tiers shirt hoodie jersey vest overall thobe bisht pants jeans wide skirt pleat shorts apron float lifev helper".split())
def solid(m):
    m = filt(filt(m, ImageFilter.MaxFilter(15)), ImageFilter.MinFilter(15))   # close narrow gaps
    return binary_fill_holes(m)

def rows(name):
    """the band of the picture an item may change; anything outside is painting noise"""
    if name.startswith(("eyes_", "mouth_", "mark_")): return 520, 900
    if name.startswith("glass_"): return 480, 820
    if name.startswith("hair_") or name in ("hijab",): return 0, 1700
    if name in ("sun", "wool", "straw", "captain", "cap", "kufi", "bow", "band", "crown", "ghutra"): return 0, 1500
    if name in ("sneak", "sandal", "formal", "mary"): return 2100, 2496
    if name == "boots": return 1850, 2496
    if name in ("pants", "jeans", "wide", "skirt", "pleat", "shorts"): return 1330, 2300
    return 860, 2350

def cut(pic, keep):
    """pic with green removed, visible where keep is true; returns (x, y, w, h, dataurl) at SCALE"""
    bg = green(pic); alpha = keep & ~bg
    alpha = filt(alpha, ImageFilter.MinFilter(3)) if keep.all() else alpha
    rgb = pic.copy(); edge = filt(bg, ImageFilter.MaxFilter(9))
    rgb[..., 1] = np.where(edge, np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2]) + 8), rgb[..., 1])
    rgba = np.dstack([rgb, alpha * 255]).astype(np.uint8)
    im = Image.fromarray(rgba, "RGBA").resize((pic.shape[1] // 2, pic.shape[0] // 2), Image.LANCZOS)
    box = im.getchannel("A").getbbox()
    if not box: return None
    b = io.BytesIO(); im.crop(box).save(b, "WEBP", quality=82, method=6)
    x0, y0, x1, y1 = box
    return [x0 * 2, y0 * 2, (x1 - x0) * 2, (y1 - y0) * 2, "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()]

art = {}
for g in ("girl", "boy"):
    B = load(f"{g}_base"); art[g] = {"base": cut(B, np.ones(B.shape[:2], bool))}
    for f in sorted(src.glob(f"{g}_*.jpeg")):
        name = f.stem[len(g) + 1:]
        if name == "base" or name.endswith("_alt"): continue
        A = load(f.stem); m = np.abs(A - B).max(2) > 34
        m = filt(filt(m, ImageFilter.MinFilter(5)), ImageFilter.MaxFilter(5))   # drop specks
        m = filt(m, ImageFilter.MaxFilter(7))                                   # keep soft edges and outlines
        if name in SOLID: m = solid(m)
        lo, hi = rows(name); m[:lo] = False; m[hi:] = False
        art[g][name] = cut(A, m)
out.write_text("window.AVATAR_ART=" + json.dumps(art, separators=(",", ":")) + ";\n")
print({g: len(v) - 1 for g, v in art.items()}, f"{out.stat().st_size / 1e6:.1f} MB")
