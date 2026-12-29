"""Test pieces for a painted avatar. Usage: python gen.py <repo dir> <out dir>"""
import base64, json, os, sys, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

repo, out = Path(sys.argv[1]), Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
MODEL = os.environ.get("IMAGE_MODEL", "gemini-2.5-flash-image")

def key():
    if os.environ.get("GEMINI_API_KEY"):
        return os.environ["GEMINI_API_KEY"]
    for line in (Path.home() / ".gemini/.env").read_text().splitlines():
        if line.startswith("GEMINI_API_KEY="):
            return line.split("=", 1)[1].strip().strip("\"'")
    sys.exit("No GEMINI_API_KEY line in ~/.gemini/.env")

KEY = key()

def paint(name, prompt, refs):
    parts = [{"text": prompt}] + [{"inlineData": {"mimeType": "image/webp" if p.suffix == ".webp" else "image/png",
             "data": base64.b64encode(p.read_bytes()).decode()}} for p in refs]
    req = urllib.request.Request(
        f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent",
        json.dumps({"contents": [{"parts": parts}]}).encode(),
        {"Content-Type": "application/json", "x-goog-api-key": KEY})
    try:
        res = json.load(urllib.request.urlopen(req, timeout=180))
    except urllib.error.HTTPError as e:
        print(name, "HTTP", e.code, e.read().decode()[:2500]); return None
    for part in res.get("candidates", [{}])[0].get("content", {}).get("parts", []):
        if "inlineData" in part:
            f = out / f"{name}.png"; f.write_bytes(base64.b64decode(part["inlineData"]["data"])); print("made", f); return f
    print(name, "no image returned:", json.dumps(res)[:300])

STYLE = ("Match the art style of the reference characters exactly: soft warm 3D-look children's storybook "
         "illustration, same proportions, eyes, lighting and line softness. Plain flat #00ff00 background, no text.")
chars = repo / "assets/cooking/2d"
refs = [chars / f"char_{n}.webp" for n in ("layla", "sara", "omar")]
base = paint("base", "A new young girl character, full body, standing facing the viewer, arms relaxed, "
             "wearing a plain modest long-sleeved cream top, long cream trousers and socks, hair tucked under a "
             "plain skull cap so hairstyles can be layered on later. " + STYLE, refs)
if base:
    keep = "Keep the exact same character, pose, size and position in the frame. Change only this: "
    edits = {
        "hair_braids": "give her two brown braids.",
        "hair_pony": "give her a brown ponytail with a pink ribbon.",
        "hair_curly": "give her curly shoulder-length brown hair.",
        "outfit_dress": "dress her in a modest long-sleeved ankle-length pink floral dress.",
        "outfit_overalls": "dress her in a yellow striped long-sleeved top and long blue denim overalls.",
    }
    with ThreadPoolExecutor(3) as ex:
        list(ex.map(lambda kv: paint(kv[0], keep + kv[1] + " " + STYLE, [base]), edits.items()))
