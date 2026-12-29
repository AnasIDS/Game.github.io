#!/usr/bin/env python3
"""Ask Gemini to repaint the pictures named in repaint/batch.txt, then fit each into its game size.
Writes repaint-out/raw and repaint-out/fitted. Nothing in the game is changed."""
import base64, io, json, os, sys, time, urllib.error, urllib.request
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from fit_repaint import fit  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
MODEL = os.environ.get("IMAGE_MODEL", "gemini-2.5-flash-image")
KEY = os.environ["GEMINI_API_KEY"]
PROMPT = (
    "The first picture is a style example. Repaint the SECOND picture in that style: children's storybook "
    "3D-painterly illustration, soft rounded volume with hand-painted gouache brushwork, warm dark-brown outlines, "
    "warm palette. Keep it crisp. Keep exactly the same object, shape, proportions, viewpoint, position and size in "
    "the frame, with every window, door and detail where it is. Keep any writing exactly as it is; add no text. "
    "Plain flat #00ff00 background, no ground, no shadow.")


def png(path, green=False):
    im = Image.open(path).convert("RGBA")
    if green:                                   # the model sees the object without its soft shadow
        im.putalpha(im.getchannel("A").point(lambda v: v if v > 140 else 0))
    back = Image.new("RGBA", im.size, (0, 255, 0, 255))
    back.alpha_composite(im)
    k = 1024 / max(back.size)
    back = back.resize((round(back.width * k), round(back.height * k)), Image.LANCZOS)
    buf = io.BytesIO(); back.convert("RGB").save(buf, "PNG")
    return {"inlineData": {"mimeType": "image/png", "data": base64.b64encode(buf.getvalue()).decode()}}


def paint(source):
    body = {"contents": [{"parts": [{"text": PROMPT}, png(ROOT / "repaint/style_example.webp", True), png(source, True)]}]}
    req = urllib.request.Request(
        f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent",
        json.dumps(body).encode(), {"Content-Type": "application/json", "x-goog-api-key": KEY})
    for attempt in range(4):
        try:
            res = json.load(urllib.request.urlopen(req, timeout=180))
        except urllib.error.HTTPError as e:
            text = e.read().decode()
            if e.code == 429 and "limit: 0" in text:
                sys.exit("Gemini refused: image quota is zero. Turn on billing for this key.\n" + text[:600])
            if e.code in (429, 500, 503) and attempt < 3:
                time.sleep(30); continue
            raise
        for part in res.get("candidates", [{}])[0].get("content", {}).get("parts", []):
            if "inlineData" in part:
                return base64.b64decode(part["inlineData"]["data"])
        return None


raw, done = ROOT / "repaint-out/raw", ROOT / "repaint-out/fitted"
raw.mkdir(parents=True, exist_ok=True); done.mkdir(parents=True, exist_ok=True)
failed = []
names = (ROOT / "repaint/batch.txt").read_text().split()
for name in names:
    source = ROOT / f"assets/town/2d/{name}.webp"
    try:
        data = paint(source)
        if not data:
            raise RuntimeError("no picture returned")
        (raw / f"{name}.png").write_bytes(data)
        fit(raw / f"{name}.png", source, done / f"{name}.webp")
        print("made", name, flush=True)
    except Exception as e:
        failed.append(name); print("FAILED", name, e, flush=True)
print(f"{len(names) - len(failed)} of {len(names)} made; failed: {failed}")
