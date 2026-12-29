#!/usr/bin/env python3
"""
Extract pixel-accurate contour die-cut sticker cutouts (transparent WebP)
for every sticker in data/stories/*.json using AI segmentation (rembg IS-Net)
with automatic OpenCV GrabCut fallback & tight-bounds alignment.

Outputs:
  - assets/stickers/<sticker_id>.webp  (exact RGBA contour cutout)
  - Updates each sticker in data/stories/*.json with:
      "cutoutImage": "assets/stickers/<id>.webp"
      "cutoutBox": [tx1, ty1, tx2, ty2]   (% of full 16:9 image, pixel-aligned!)
"""

import argparse
import json
import pathlib
import sys
import tempfile
import cv2
import numpy as np
from PIL import Image
from rembg import new_session, remove

ROOT = pathlib.Path(__file__).resolve().parent.parent
STORIES_DIR = ROOT / "data" / "stories"
OUT_DIR = ROOT / "assets" / "stickers"
SCRATCH_DIR = pathlib.Path(tempfile.gettempdir()) / "sticker_cutouts_preview"


def refine_mask_components(alpha: np.ndarray, ix1: int, iy1: int, ix2: int, iy2: int) -> np.ndarray:
    """Keep foreground components intersecting the sticker's inner box and remove stray neighbors."""
    h, w = alpha.shape
    bw = max(1, ix2 - ix1)
    bh = max(1, iy2 - iy1)

    # Zero out anything way outside the inner box (allow small 5% margin for hair/hands/edges)
    pad_x = max(6, int(bw * 0.08))
    pad_y = max(6, int(bh * 0.08))
    allow = np.zeros((h, w), dtype=np.uint8)
    allow[max(0, iy1 - pad_y):min(h, iy2 + pad_y), max(0, ix1 - pad_x):min(w, ix2 + pad_x)] = 255
    alpha = np.where(allow > 0, alpha, 0).astype(np.uint8)

    binary = (alpha >= 95).astype(np.uint8)
    # Close tiny gaps inside objects
    k_close = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    binary = cv2.morphologyEx(binary, cv2.MORPH_CLOSE, k_close)

    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(binary, connectivity=8)
    if num_labels <= 1:
        return alpha

    # Core zone inside the inner box (central 65%)
    cx1 = ix1 + int(bw * 0.16)
    cx2 = ix2 - int(bw * 0.16)
    cy1 = iy1 + int(bh * 0.16)
    cy2 = iy2 - int(bh * 0.16)
    core_mask = np.zeros((h, w), dtype=np.uint8)
    core_mask[max(0, cy1):min(h, cy2), max(0, cx1):min(w, cx2)] = 1

    inner_mask = np.zeros((h, w), dtype=np.uint8)
    inner_mask[iy1:iy2, ix1:ix2] = 1

    # Score each component by overlap with core
    candidates = []
    for lbl in range(1, num_labels):
        area = int(stats[lbl, cv2.CC_STAT_AREA])
        if area < 35:
            continue
        comp = (labels == lbl)
        core_hits = int(np.sum(comp & (core_mask > 0)))
        inner_hits = int(np.sum(comp & (inner_mask > 0)))
        inner_ratio = inner_hits / max(1, area)
        candidates.append((lbl, area, core_hits, inner_ratio))

    if not candidates:
        return alpha

    # Pick main component with highest core_hits (tie-break by area)
    candidates.sort(key=lambda c: (c[2], c[1]), reverse=True)
    main_lbl, main_area, main_core, _ = candidates[0]

    keep = np.zeros((h, w), dtype=np.uint8)
    keep[labels == main_lbl] = 255

    # Keep secondary components only if they are largely inside the inner box and meaningful
    for lbl, area, core_hits, inner_ratio in candidates[1:]:
        if inner_ratio >= 0.72 and (core_hits > 0 or area >= main_area * 0.12):
            keep[labels == lbl] = 255

    # Fill internal holes inside kept silhouette
    contours, _ = cv2.findContours(keep, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    filled = np.zeros((h, w), dtype=np.uint8)
    cv2.drawContours(filled, contours, -1, 255, thickness=cv2.FILLED)

    # Combine soft edges from original alpha with filled interior
    soft = np.minimum(alpha, cv2.dilate(filled, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))))
    # Keep solid interior
    eroded = cv2.erode(filled, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))
    final = np.maximum(soft, eroded)
    return final


def grabcut_segment(crop_rgb: np.ndarray, ix1: int, iy1: int, ix2: int, iy2: int) -> np.ndarray:
    """OpenCV GrabCut segmentation initialized cleanly on the inner sticker rectangle."""
    h, w = crop_rgb.shape[:2]
    bgr = cv2.cvtColor(crop_rgb, cv2.COLOR_RGB2BGR)
    mask = np.zeros((h, w), dtype=np.uint8)
    bgd = np.zeros((1, 65), np.float64)
    fgd = np.zeros((1, 65), np.float64)

    rx1 = max(1, ix1)
    ry1 = max(1, iy1)
    rw = max(4, min(w - 2 - rx1, ix2 - rx1))
    rh = max(4, min(h - 2 - ry1, iy2 - ry1))
    rect = (rx1, ry1, rw, rh)

    try:
        cv2.grabCut(bgr, mask, rect, bgd, fgd, 6, cv2.GC_INIT_WITH_RECT)
        fg = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
        fg = cv2.GaussianBlur(fg, (3, 3), 0)
        return refine_mask_components(fg, ix1, iy1, ix2, iy2)
    except Exception:
        return np.zeros((h, w), dtype=np.uint8)


def mask_quality(alpha: np.ndarray, ix1: int, iy1: int, ix2: int, iy2: int) -> float:
    """Estimate quality of a foreground mask inside the inner box."""
    inner = alpha[iy1:iy2, ix1:ix2]
    if inner.size == 0:
        return 0.0
    fill = float(np.mean(inner >= 120))
    # Ideal contour fills 18%..84% of its bounding box (not empty, not solid rectangle)
    if fill < 0.14 or fill > 0.90:
        return 0.1
    # Check border openness: a true contour shouldn't hug 95% of all 4 box edges
    top = np.mean(inner[0, :] >= 120)
    bot = np.mean(inner[-1, :] >= 120)
    lft = np.mean(inner[:, 0] >= 120)
    rgt = np.mean(inner[:, -1] >= 120)
    border_touch = (top + bot + lft + rgt) / 4.0
    score = 1.0 - abs(fill - 0.52) * 0.6 - max(0.0, border_touch - 0.55) * 1.4
    return max(0.0, score)


def extract_one(img_rgb: np.ndarray, box: list[float], session_isnet, session_u2net) -> tuple[Image.Image, list[float], str]:
    H, W = img_rgb.shape[:2]
    x1, y1, x2, y2 = box
    px1 = max(0, int(round(x1 / 100.0 * W)))
    py1 = max(0, int(round(y1 / 100.0 * H)))
    px2 = min(W, int(round(x2 / 100.0 * W)))
    py2 = min(H, int(round(y2 / 100.0 * H)))

    bw = max(8, px2 - px1)
    bh = max(8, py2 - py1)

    # Context padding so AI segmenter sees full edges & background cleanly
    pad_x = max(24, int(bw * 0.25))
    pad_y = max(24, int(bh * 0.25))
    cx1 = max(0, px1 - pad_x)
    cy1 = max(0, py1 - pad_y)
    cx2 = min(W, px2 + pad_x)
    cy2 = min(H, py2 + pad_y)

    crop_rgb = img_rgb[cy1:cy2, cx1:cx2]
    crop_pil = Image.fromarray(crop_rgb)
    ix1, iy1 = px1 - cx1, py1 - cy1
    ix2, iy2 = px2 - cx1, py2 - cy1

    # 1. Primary: IS-Net General Use (great for illustrated characters & objects)
    m_isnet = np.array(remove(crop_pil, session=session_isnet, only_mask=True))
    m_isnet = refine_mask_components(m_isnet, ix1, iy1, ix2, iy2)
    q_isnet = mask_quality(m_isnet, ix1, iy1, ix2, iy2)

    best_mask = m_isnet
    best_q = q_isnet
    method = "isnet"

    # 2. If IS-Net looks weak (too empty or too boxy), compare with GrabCut & U2Net
    if best_q < 0.62:
        m_gc = grabcut_segment(crop_rgb, ix1, iy1, ix2, iy2)
        q_gc = mask_quality(m_gc, ix1, iy1, ix2, iy2)
        if q_gc > best_q + 0.05:
            best_mask = m_gc
            best_q = q_gc
            method = "grabcut"

    if best_q < 0.55 and session_u2net is not None:
        m_u2 = np.array(remove(crop_pil, session=session_u2net, only_mask=True))
        m_u2 = refine_mask_components(m_u2, ix1, iy1, ix2, iy2)
        q_u2 = mask_quality(m_u2, ix1, iy1, ix2, iy2)
        if q_u2 > best_q + 0.05:
            best_mask = m_u2
            best_q = q_u2
            method = "u2net"

    # Fallback safety: if mask is somehow empty, use GrabCut or soft ellipse inside box
    ys, xs = np.where(best_mask >= 90)
    if len(xs) < 40:
        best_mask = grabcut_segment(crop_rgb, ix1, iy1, ix2, iy2)
        ys, xs = np.where(best_mask >= 90)
        method = "grabcut_fb"
    if len(xs) < 40:
        best_mask = np.zeros(crop_rgb.shape[:2], dtype=np.uint8)
        cv2.ellipse(
            best_mask,
            ((ix1 + ix2) // 2, (iy1 + iy2) // 2),
            (max(4, (ix2 - ix1) // 2), max(4, (iy2 - iy1) // 2)),
            0, 0, 360, 255, -1,
        )
        ys, xs = np.where(best_mask >= 90)
        method = "ellipse_fb"

    # Tight bounds around the extracted contour (+2px anti-alias margin)
    tx1_c = max(0, int(xs.min()) - 2)
    ty1_c = max(0, int(ys.min()) - 2)
    tx2_c = min(crop_rgb.shape[1], int(xs.max()) + 3)
    ty2_c = min(crop_rgb.shape[0], int(ys.max()) + 3)

    # Tighten alpha edges sharply to the subject border (crisp anti-aliased edge, no soft halo)
    alpha_tight = best_mask[ty1_c:ty2_c, tx1_c:tx2_c].astype(np.float32)
    alpha_tight = np.clip((alpha_tight - 110.0) * (255.0 / 55.0), 0.0, 255.0).astype(np.uint8)
    rgb_tight = crop_rgb[ty1_c:ty2_c, tx1_c:tx2_c]

    rgba = np.dstack([rgb_tight, alpha_tight])
    cutout_pil = Image.fromarray(rgba, mode="RGBA")

    # Convert tight bounds back to full-image % coordinates (exact pixel-to-pixel alignment!)
    abs_x1 = cx1 + tx1_c
    abs_y1 = cy1 + ty1_c
    abs_x2 = cx1 + tx2_c
    abs_y2 = cy1 + ty2_c
    cutout_box = [
        round(abs_x1 / W * 100.0, 2),
        round(abs_y1 / H * 100.0, 2),
        round(abs_x2 / W * 100.0, 2),
        round(abs_y2 / H * 100.0, 2),
    ]
    return cutout_pil, cutout_box, f"{method}(q={best_q:.2f})"


def make_contact_sheet(items: list[tuple[str, Image.Image]], out_path: pathlib.Path, cols: int = 6):
    """Build a visual review grid on a soft checkerboard background so contour transparency is obvious."""
    cell = 180
    rows = (len(items) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * cell, rows * cell), (245, 240, 232))

    # Draw subtle checkerboard per cell
    for r in range(rows):
        for c in range(cols):
            idx = r * cols + c
            if idx >= len(items):
                continue
            sid, im = items[idx]
            x0, y0 = c * cell, r * cell
            # Checkerboard patch
            patch = Image.new("RGB", (cell, cell), (235, 230, 245))
            px = patch.load()
            for yy in range(cell):
                for xx in range(cell):
                    if ((xx // 12) + (yy // 12)) % 2 == 0:
                        px[xx, yy] = (250, 248, 255)
            # Fit sticker inside cell with padding
            im_copy = im.copy()
            im_copy.thumbnail((cell - 20, cell - 26), Image.Resampling.LANCZOS)
            ox = (cell - im_copy.width) // 2
            oy = (cell - 18 - im_copy.height) // 2 + 16
            patch.paste(im_copy, (ox, oy), im_copy)
            sheet.paste(patch, (x0, y0))

    # Draw labels via OpenCV for crispness
    arr = cv2.cvtColor(np.array(sheet), cv2.COLOR_RGB2BGR)
    for idx, (sid, _) in enumerate(items):
        r, c = divmod(idx, cols)
        x0, y0 = c * cell, r * cell
        cv2.rectangle(arr, (x0, y0), (x0 + cell - 1, y0 + cell - 1), (180, 160, 210), 1)
        cv2.putText(arr, sid, (x0 + 6, y0 + 14), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (60, 20, 100), 1, cv2.LINE_AA)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(out_path), arr, [cv2.IMWRITE_JPEG_QUALITY, 90])


def main():
    parser = argparse.ArgumentParser(description="Extract sharp contour die-cut sticker cutouts.")
    parser.add_argument("--stories", nargs="+", help="Story JSON stems to process (e.g. layla_patience maryam_sharing)")
    parser.add_argument("--ids", nargs="+", help="Specific sticker IDs to re-extract (e.g. lp_1_1 sz_5_4)")
    parser.add_argument("--preview-dir", type=pathlib.Path, default=SCRATCH_DIR, help="Directory for contact sheet previews")
    args = parser.parse_args()

    story_filter = set(args.stories) if args.stories else None
    id_filter = set(args.ids) if args.ids else None

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    print("Loading rembg sessions (isnet-general-use + u2net)...")
    session_isnet = new_session("isnet-general-use")
    session_u2net = new_session("u2net")

    all_previews = []
    total = 0

    for jf in sorted(STORIES_DIR.glob("*.json")):
        if jf.name == "index.json":
            continue
        if story_filter and jf.stem not in story_filter:
            continue
        data = json.loads(jf.read_text(encoding="utf-8"))
        changed = False
        for pg in data.get("pages", []):
            stickers = pg.get("stickers", [])
            if id_filter and not any(st["id"] in id_filter for st in stickers):
                continue
            img_path = ROOT / pg["image"]
            img_rgb = np.array(Image.open(img_path).convert("RGB"))
            for st in stickers:
                sid = st["id"]
                if id_filter and sid not in id_filter:
                    continue
                box = st["box"]
                cutout_pil, cutout_box, info = extract_one(img_rgb, box, session_isnet, session_u2net)
                out_file = OUT_DIR / f"{sid}.webp"
                cutout_pil.save(out_file, format="WEBP", quality=90, method=6)
                st["cutoutImage"] = f"assets/stickers/{sid}.webp"
                st["cutoutBox"] = cutout_box
                st["x"] = round((cutout_box[0] + cutout_box[2]) / 2, 1)
                st["y"] = round((cutout_box[1] + cutout_box[3]) / 2, 1)
                changed = True
                total += 1
                all_previews.append((sid, cutout_pil))
                print(f"  {sid}: {info} -> {cutout_pil.size} box={cutout_box} ({out_file.stat().st_size // 1024}KB)")
        if changed:
            jf.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    if all_previews:
        args.preview_dir.mkdir(parents=True, exist_ok=True)
        chunk = 25
        for i in range(0, len(all_previews), chunk):
            idx = i // chunk + 1
            make_contact_sheet(all_previews[i:i + chunk], args.preview_dir / f"cutouts_sheet_{idx}.png", cols=5)
    print(f"Extracted {total} contour die-cut stickers! Contact sheets saved to {args.preview_dir}")


if __name__ == "__main__":
    main()
