#!/usr/bin/env python3
"""
Automated Sticker Cutout Quality Checker for data/stories/*.json and assets/stickers/*.webp.

Validates that every story sticker cutout is:
  - Present on disk and referenced by a valid cutoutBox [x1, y1, x2, y2] in 0..100
  - Properly contour-cut (not a solid rectangle or rounded-box crop)
  - Sharply edged (low semi-transparent halo ratio along the border)
  - Tightly bounded (minimal wasted transparent margin)
  - Non-empty

Uses only Python stdlib + Pillow so it runs quickly in GitHub Actions without ML models.

Usage:
  python3 scripts/audit_sticker_cutouts.py            # report + exit 1 on errors
  python3 scripts/audit_sticker_cutouts.py --warn-only # exit 0 with full report
  python3 scripts/audit_sticker_cutouts.py --ids lp_1_1 ms_1_1
"""

from __future__ import annotations

import argparse
import json
import pathlib
import sys
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
STORIES_DIR = ROOT / "data" / "stories"

# Thresholds tuned against verified clean contour cutouts vs rounded-rect box crops.
MAX_BOX_FILL = 0.85          # Box/rounded-rect crops sit around 0.95-0.99
MAX_BORDER_AVG = 0.65        # All 4 edges heavily opaque => rectangular crop
MAX_BORDER_SIDE = 0.95       # One completely solid full-length edge (often un-cut crop edge)
MAX_OPAQUE_CORNERS = 2       # >=3 opaque 5x5 corners => un-cut box
MAX_SEMI_RATIO = 0.25        # Excessive blurry halo around border
MAX_LOOSE_PAD = 12           # Excess transparent pixels around tight bbox
MIN_FILL = 0.08              # Empty or broken mask


def check_cutout(path: pathlib.Path) -> tuple[list[str], list[str], dict]:
    """Inspect a sticker cutout WebP and return (errors, warnings, metrics)."""
    errors: list[str] = []
    warnings: list[str] = []

    im = Image.open(path).convert("RGBA")
    w, h = im.size
    alpha = im.split()[3]
    adata = alpha.tobytes()
    n = w * h

    fg = sum(1 for a in adata if a >= 128)
    semi = sum(1 for a in adata if 20 <= a <= 200)
    fill = fg / max(1, n)
    semi_ratio = semi / max(1, fg + semi)

    # Outer border opacity ratios
    top = sum(1 for x in range(w) if alpha.getpixel((x, 0)) >= 128) / max(1, w)
    bot = sum(1 for x in range(w) if alpha.getpixel((x, h - 1)) >= 128) / max(1, w)
    lft = sum(1 for y in range(h) if alpha.getpixel((0, y)) >= 128) / max(1, h)
    rgt = sum(1 for y in range(h) if alpha.getpixel((w - 1, y)) >= 128) / max(1, h)
    border_avg = (top + bot + lft + rgt) / 4.0
    border_max = max(top, bot, lft, rgt)

    # Inner 2px border check (catches rounded-rect crops with a tiny 2px transparent rim)
    if w > 6 and h > 6:
        t2 = sum(1 for x in range(w) if alpha.getpixel((x, 2)) >= 128) / w
        b2 = sum(1 for x in range(w) if alpha.getpixel((x, h - 3)) >= 128) / w
        l2 = sum(1 for y in range(h) if alpha.getpixel((2, y)) >= 128) / h
        r2 = sum(1 for y in range(h) if alpha.getpixel((w - 3, y)) >= 128) / h
        border2_avg = (t2 + b2 + l2 + r2) / 4.0
    else:
        border2_avg = border_avg

    # Corner opacity check (5x5 patches)
    cs = min(5, w // 4, h // 4)
    opaque_corners = 0
    if cs > 0:
        for cx0, cy0 in [(0, 0), (w - cs, 0), (0, h - cs), (w - cs, h - cs)]:
            c_fg = sum(
                1
                for yy in range(cy0, cy0 + cs)
                for xx in range(cx0, cx0 + cs)
                if alpha.getpixel((xx, yy)) >= 128
            )
            if c_fg / (cs * cs) > 0.5:
                opaque_corners += 1

    bbox = alpha.point(lambda a: 255 if a >= 128 else 0).getbbox()
    if bbox:
        bx1, by1, bx2, by2 = bbox
        pad_max = max(bx1, by1, w - bx2, h - by2)
    else:
        pad_max = max(w, h)

    if fill < MIN_FILL:
        errors.append(f"empty_mask(fill={fill:.2f})")
    if fill > MAX_BOX_FILL:
        errors.append(f"box_crop(fill={fill:.2f}>{MAX_BOX_FILL})")
    if border_avg > MAX_BORDER_AVG or border2_avg > MAX_BORDER_AVG:
        errors.append(f"edge_hugging(out={border_avg:.2f},in={border2_avg:.2f})")
    if opaque_corners > MAX_OPAQUE_CORNERS:
        errors.append(f"opaque_corners({opaque_corners}/4)")

    if border_max > MAX_BORDER_SIDE:
        warnings.append(f"solid_side({border_max:.2f})")
    if semi_ratio > MAX_SEMI_RATIO:
        warnings.append(f"soft_border(semi={semi_ratio:.2f})")
    if pad_max > MAX_LOOSE_PAD:
        warnings.append(f"loose_pad({pad_max}px)")

    metrics = {
        "w": w,
        "h": h,
        "fill": round(fill, 3),
        "border_avg": round(border_avg, 3),
        "border2_avg": round(border2_avg, 3),
        "border_max": round(border_max, 3),
        "semi_ratio": round(semi_ratio, 3),
        "opaque_corners": opaque_corners,
        "pad_max": pad_max,
    }
    return errors, warnings, metrics


def main() -> int:
    parser = argparse.ArgumentParser(description="Audit story sticker cutouts for sharp contour quality.")
    parser.add_argument("--ids", nargs="+", help="Check only specific sticker IDs")
    parser.add_argument("--warn-only", action="store_true", help="Exit 0 even if errors are found")
    args = parser.parse_args()

    id_filter = set(args.ids) if args.ids else None

    total = 0
    error_items: list[tuple[str, str, list[str]]] = []
    warn_items: list[tuple[str, str, list[str]]] = []

    for jf in sorted(STORIES_DIR.glob("*.json")):
        if jf.name == "index.json":
            continue
        data = json.loads(jf.read_text(encoding="utf-8"))
        for pg in data.get("pages", []):
            for st in pg.get("stickers", []):
                sid = st["id"]
                if id_filter and sid not in id_filter:
                    continue
                total += 1

                rel = st.get("cutoutImage", f"assets/stickers/{sid}.webp")
                cpath = ROOT / rel
                if not cpath.exists():
                    error_items.append((jf.stem, sid, [f"missing_file({rel})"]))
                    continue

                cbox = st.get("cutoutBox")
                if not (isinstance(cbox, list) and len(cbox) == 4 and all(0 <= v <= 100 for v in cbox) and cbox[0] < cbox[2] and cbox[1] < cbox[3]):
                    error_items.append((jf.stem, sid, [f"invalid_cutoutBox({cbox})"]))
                    continue

                errs, warns, _ = check_cutout(cpath)
                if errs:
                    error_items.append((jf.stem, sid, errs))
                if warns:
                    warn_items.append((jf.stem, sid, warns))

    print(f"Checked {total} story stickers.")
    if error_items:
        print(f"\nERRORS ({len(error_items)}):")
        for story, sid, errs in error_items:
            print(f"  [FAIL] {story:20s} {sid:10s} {', '.join(errs)}")
    if warn_items:
        print(f"\nWARNINGS ({len(warn_items)}):")
        for story, sid, warns in warn_items:
            print(f"  [WARN] {story:20s} {sid:10s} {', '.join(warns)}")

    if not error_items and not warn_items:
        print("All sticker cutouts passed sharp contour checks!")
    elif not error_items:
        print(f"\nPassed with 0 errors and {len(warn_items)} warning(s).")

    if error_items and not args.warn_only:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
