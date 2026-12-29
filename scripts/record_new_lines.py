#!/usr/bin/env python3
"""Record every line of audio/new-lines.csv that has no recording yet, in a boy and a girl voice.
Files are <name>_b.mp3 and <name>_g.mp3; existing files are kept, so it can be run again after a stop."""
import concurrent.futures, csv, json, os, sys, threading
import audit_arabic_grammar as audit
import generate_elevenlabs_audio as el

ROOT = el.ROOT

def table(path):
    s = (ROOT / path).read_text(encoding="utf-8")
    return json.JSONDecoder().raw_decode(s[s.index("{", s.index("window.")):])[0]

manifest = json.loads((ROOT / "audio/manifest.json").read_text(encoding="utf-8"))
base = json.loads((ROOT / "data/voice-extra-base.json").read_text(encoding="utf-8"))
known = [base, table("assets/town/2d/voice.js"), table("assets/cooking/2d/voice.js"), manifest.get("clipsByGender", {})]

def recorded(text, g):
    return text in manifest.get("clips", {}) or any(text in m.get(g, {}) for m in known)

approved = audit.load_approved()
todo, held = [], []
with open(ROOT / "audio/new-lines.csv", encoding="utf-8-sig", newline="") as f:
    for row in csv.DictReader(f):
        # only text that was proofread (grammar_approved.json) and passes the rules gets recorded
        if audit.phrase_hash(row["text"]) not in approved or audit.audit_phrase(row["text"])[0]:
            held.append(row["file"])
            continue
        for g in ("boy", "girl") if row["child"] == "both" else (row["child"],):
            out = ROOT / "audio/clips" / f"{row['file'][:-4]}_{g[0]}.mp3"
            if not recorded(row["text"], g) and not out.exists():
                _, voice, _, tagged, settings, _ = el.classify_voice_and_expression(row["text"], g)
                todo.append((voice, tagged, settings, out, g))

print(f"{len(todo)} recordings to make, {sum(len(t[1]) for t in todo)} characters")
print(f"{len(held)} lines held back until proofread: {', '.join(held[:20])}")
if "--dry-run" in sys.argv:
    sys.exit()

key = os.environ["ELEVENLABS_API_KEY"]
stop, lock, done, failed = threading.Event(), threading.Lock(), [0], []

def one(item):
    voice, tagged, settings, out, g = item
    if stop.is_set():
        return
    try:
        el.synthesize_one(key, tagged, voice, el.DEFAULT_MODEL, out, voice_settings=settings)
    except Exception as e:
        out.unlink(missing_ok=True)
        if any(w in str(e).lower() for w in ("quota", "credit", "402", "401")):
            stop.set()
            print("Stopping: ElevenLabs refused:", e)
        else:
            failed.append(out.name)
            print("FAILED", out.name, e)
        return
    with lock:
        done[0] += 1
        if done[0] % 50 == 0:
            print(f"  {done[0]}/{len(todo)}", flush=True)

with concurrent.futures.ThreadPoolExecutor(3) as pool:
    list(pool.map(one, todo))
print(f"Recorded {done[0]} of {len(todo)}; failed {len(failed)}")
