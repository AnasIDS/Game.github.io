#!/usr/bin/env python3
"""Give the painted child the town's look: a dark-brown outline round the child.
Usage: style_avatar.py PLAIN_ART_JS   (reads the unstyled layers, writes assets/me/art.js)"""
import base64, io, json, sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import binary_erosion, binary_opening, distance_transform_edt, gaussian_filter

sys.path.insert(0, str(Path(__file__).resolve().parent))

INK = np.array([74, 44, 30.])
FACE = ("eyes_", "mouth_", "mark_", "glass_")        # small features: leave as they are
WIDE = 4                                             # outline, in pixels of a stored layer


def body_mask(layer):
    """the child's solid shape on the whole canvas, in stored-layer pixels"""
    x, y, w, h, url = layer
    im = Image.open(io.BytesIO(base64.b64decode(url.split(",")[1]))).convert("RGBA")
    m = np.zeros((1600, 1200), bool)
    a = np.asarray(im)[..., 3] > 120
    m[y // 2:y // 2 + a.shape[0], x // 2:x // 2 + a.shape[1]] = a
    return binary_erosion(m, iterations=3)


def style(layer, name, body=None):
    x, y, w, h, url = layer
    im = Image.open(io.BytesIO(base64.b64decode(url.split(",")[1]))).convert("RGBA")
    pad = WIDE + 2
    big = Image.new("RGBA", (im.width + 2 * pad, im.height + 2 * pad)); big.paste(im, (pad, pad))
    old = np.asarray(big, float)
    a = old.copy()      # no brush paint: on stacked layers it showed their edges across the face
    solid = binary_opening(old[..., 3] > 120, iterations=2)
    ring = np.clip(WIDE + .5 - distance_transform_edt(~solid), 0, 1) * ~solid
    inner = np.clip(1 - (distance_transform_edt(solid) - 1) / 2, 0, 1) * solid    # the line sits on the edge too
    if body is not None:      # no outline where a layer's edge lies on the child: that drew lines across the face
        ox, oy = x // 2 - pad, y // 2 - pad
        m = np.pad(body, 64)[oy + 64:oy + 64 + big.height, ox + 64:ox + 64 + big.width]
        keep = 1 - gaussian_filter(m * 1.0, 1.0)
        ring, inner = ring * keep, inner * keep
    a[..., :3] = a[..., :3] * (1 - inner[..., None]) + INK * inner[..., None]
    al = a[..., 3] / 255
    under = gaussian_filter(ring, .6)
    out_a = al + under * (1 - al)
    a[..., :3] = (a[..., :3] * al[..., None] + INK * (under * (1 - al))[..., None]) / np.maximum(out_a, 1e-6)[..., None]
    a[..., 3] = out_a * 255
    res = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")
    buf = io.BytesIO(); res.save(buf, "WEBP", quality=90, method=5)
    return [x - pad * 2, y - pad * 2, res.width * 2, res.height * 2, "data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode()]


if __name__ == "__main__":
    text = Path(sys.argv[1]).read_text()
    art = json.loads(text[text.index("{"):text.rindex("}") + 1])
    for child in art.values():
        body = body_mask(child["base"])
        for name, layer in child.items():
            if layer and not name.startswith(FACE):
                child[name] = style(layer, name, None if name == "base" else body)
    out = Path(__file__).resolve().parent.parent / "assets/me/art.js"
    out.write_text("window.AVATAR_ART=" + json.dumps(art, separators=(",", ":")) + ";\n")
    print(f"{out.stat().st_size / 1e6:.1f} MB")
