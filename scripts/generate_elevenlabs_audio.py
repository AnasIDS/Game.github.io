#!/usr/bin/env python3
"""
Generate high-expressiveness studio Arabic narration MP3s with EXACT word-level
timestamps using ElevenLabs Text-to-Speech API (`with-timestamps` endpoint).

Uses the exact same phrase collector as generate_edge_audio.py so every story,
sticker prompt, praise line, and feedback phrase seamlessly plays in index.html
via audio/manifest.json.

Environment variable:
  ELEVENLABS_API_KEY   (required)

Usage:
  python3 scripts/generate_elevenlabs_audio.py [voice_id] [model_id] [scope: all|stories]

Notes:
  - Pass `auto` (default) as voice_id to automatically pick the best warm female
    multilingual/Arabic voice available in your ElevenLabs account.
  - Default model: `eleven_multilingual_v2` (natural Arabic with full Tashkeel).
  - No ffmpeg needed: ElevenLabs returns MP3 bytes directly.
  - Word timings are derived accurately from ElevenLabs character alignment!
"""

import base64
import hashlib
import json
import os
import pathlib
import sys
import time
import urllib.error
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
AUDIO_DIR = ROOT / "audio"
CLIPS_DIR = AUDIO_DIR / "clips"
MANIFEST_PATH = AUDIO_DIR / "manifest.json"

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import generate_edge_audio as edge_gen  # noqa: E402

DEFAULT_MODEL = "eleven_v3"
DEFAULT_VOICE_ID = "JBFqnCBsd6RMkjVDRZzb"
DEFAULT_OUTPUT_FORMAT = "mp3_44100_64"
API_BASE = "https://api.elevenlabs.io/v1"


def clip_hash(text: str, voice_id: str, model_id: str) -> str:
    payload = f"elevenlabs|v1|{model_id}|{voice_id}|{text}".encode("utf-8")
    return "el_" + hashlib.sha1(payload).hexdigest()[:14]


def api_json(url: str, api_key: str, method: str = "GET", body: dict | None = None, timeout: int = 90) -> dict:
    data = json.dumps(body, ensure_ascii=False).encode("utf-8") if body is not None else None
    headers = {
        "xi-api-key": api_key,
        "Accept": "application/json",
    }
    if data is not None:
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def api_bytes(url: str, api_key: str, body: dict, timeout: int = 90) -> bytes:
    data = json.dumps(body, ensure_ascii=False).encode("utf-8")
    headers = {
        "xi-api-key": api_key,
        "Accept": "audio/mpeg",
        "Content-Type": "application/json",
    }
    req = urllib.request.Request(url, data=data, headers=headers, method="POST")
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def pick_best_voice(api_key: str, requested: str) -> tuple[str, str]:
    """Return (voice_id, voice_name). Picks a warm expressive female Arabic/multilingual voice if 'auto'."""
    if requested and requested.lower() != "auto":
        try:
            info = api_json(f"{API_BASE}/voices/{requested}", api_key)
            return requested, info.get("name", requested)
        except Exception:
            return requested, requested

    voices_resp = api_json(f"{API_BASE}/voices", api_key)
    voices = voices_resp.get("voices", [])
    if not voices:
        raise RuntimeError("No voices found in ElevenLabs account.")

    def score(v: dict) -> tuple[int, str]:
        labels = v.get("labels") or {}
        name = (v.get("name") or "").lower()
        desc = (labels.get("description") or "").lower() + " " + (v.get("description") or "").lower()
        lang = (labels.get("language") or "").lower()
        accent = (labels.get("accent") or "").lower()
        gender = (labels.get("gender") or "").lower()
        use_case = (labels.get("use_case") or "").lower()
        s = 0
        if "ar" in lang or "arabic" in accent or "arabic" in desc or "arabic" in name:
            s += 50
        if gender == "female":
            s += 20
        if any(k in (desc + " " + use_case) for k in ("narration", "story", "warm", "friendly", "educational", "teacher", "children", "animated")):
            s += 15
        if v.get("category") in ("cloned", "professional"):
            s += 10
        # Prefer well-known warm multilingual premade voices
        if name.startswith(("sarah", "matilda", "jessica", "alice", "lily", "laura", "rachel", "aria")):
            s += 8
        return (s, v.get("name") or "")

    ranked = sorted(voices, key=score, reverse=True)
    best = ranked[0]
    return best["voice_id"], best.get("name", best["voice_id"])


def alignment_to_words(alignment: dict | None, text: str) -> list[dict]:
    """Convert ElevenLabs character-level alignment into word-level [{text, start, end}] (seconds)."""
    if not alignment:
        return []
    chars = alignment.get("characters") or []
    starts = alignment.get("character_start_times_seconds") or []
    ends = alignment.get("character_end_times_seconds") or []
    if not (chars and len(chars) == len(starts) == len(ends)):
        return []

    words = []
    cur_chars: list[str] = []
    cur_start: float | None = None
    cur_end: float = 0.0

    for ch, st, en in zip(chars, starts, ends):
        if ch.isspace():
            if cur_chars and cur_start is not None:
                words.append({
                    "text": "".join(cur_chars),
                    "start": round(float(cur_start), 3),
                    "end": round(max(float(cur_start) + 0.05, float(cur_end)), 3),
                })
                cur_chars = []
                cur_start = None
        else:
            if cur_start is None:
                cur_start = float(st)
            cur_end = float(en)
            cur_chars.append(ch)

    if cur_chars and cur_start is not None:
        words.append({
            "text": "".join(cur_chars),
            "start": round(float(cur_start), 3),
            "end": round(max(float(cur_start) + 0.05, float(cur_end)), 3),
        })
    return words


def synthesize_one(api_key: str, text: str, voice_id: str, model_id: str, out_mp3: pathlib.Path, retries: int = 4) -> list[dict]:
    ts_url = f"{API_BASE}/text-to-speech/{voice_id}/with-timestamps?output_format={DEFAULT_OUTPUT_FORMAT}"
    plain_url = f"{API_BASE}/text-to-speech/{voice_id}?output_format={DEFAULT_OUTPUT_FORMAT}"
    payload = {
        "text": text,
        "model_id": model_id,
        "language_code": "ar",
        "voice_settings": {
            "stability": 0.45,
            "similarity_boost": 0.80,
            "style": 0.35,
            "use_speaker_boost": True,
        },
    }
    for attempt in range(retries):
        try:
            resp = api_json(ts_url, api_key, method="POST", body=payload, timeout=90)
            audio_b64 = resp.get("audio_base64")
            if not audio_b64:
                raise RuntimeError("Missing audio_base64 in ElevenLabs response")
            out_mp3.write_bytes(base64.b64decode(audio_b64))
            alignment = resp.get("normalized_alignment") or resp.get("alignment")
            return alignment_to_words(alignment, text)
        except urllib.error.HTTPError as e:
            err_body = ""
            try:
                err_body = e.read().decode("utf-8", errors="ignore")[:300]
            except Exception:
                pass
            # Fallback to plain MP3 endpoint if with-timestamps isn't available for this model
            if e.code in (400, 404, 422):
                try:
                    simple_payload = {"text": text, "model_id": model_id}
                    mp3_bytes = api_bytes(plain_url, api_key, simple_payload, timeout=90)
                    out_mp3.write_bytes(mp3_bytes)
                    return []
                except Exception as e2:
                    raise RuntimeError(f"ElevenLabs HTTP {e.code} ({err_body}); fallback failed: {e2}") from e2
            if e.code in (429, 500, 502, 503, 504) and attempt < retries - 1:
                wait = 3 * (attempt + 1)
                print(f"    Retry {attempt + 1} after HTTP {e.code} ({wait}s)...")
                time.sleep(wait)
                continue
            raise RuntimeError(f"ElevenLabs HTTP {e.code}: {err_body}") from e
        except Exception as e:
            if attempt < retries - 1:
                wait = 2 * (attempt + 1)
                print(f"    Retry {attempt + 1} after {e} ({wait}s)...")
                time.sleep(wait)
                continue
            raise


def collect_story_texts_only() -> list[str]:
    """Return just the main story paragraphs across all data/stories/*.json (saves ElevenLabs quota!)."""
    out = []
    seen = set()
    for jf in sorted((ROOT / "data" / "stories").glob("*.json")):
        if jf.name == "index.json":
            continue
        data = json.loads(jf.read_text(encoding="utf-8"))
        for pg in data.get("pages", []):
            txt = (pg.get("storyText") or "").strip()
            if txt and txt not in seen:
                seen.add(txt)
                out.append(txt)
    return out


def save_manifest(clips_map: dict, voice_id: str, voice_name: str, model_id: str):
    manifest_out = {
        "engine": "elevenlabs",
        "model": model_id,
        "voice": voice_id,
        "voiceLabel": f"{voice_name} (ElevenLabs ✨)",
        "rate": "+0%",
        "count": len(clips_map),
        "clips": clips_map,
    }
    MANIFEST_PATH.write_text(
        json.dumps(manifest_out, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )


def main():
    args = [a for a in sys.argv[1:] if a != "--dry-run"]
    dry_run = "--dry-run" in sys.argv[1:]

    api_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if not dry_run and not api_key:
        print("ERROR: ELEVENLABS_API_KEY is not set.")
        sys.exit(1)

    req_voice = args[0] if len(args) > 0 else DEFAULT_VOICE_ID
    model_id = args[1] if len(args) > 1 else DEFAULT_MODEL
    scope = args[2] if len(args) > 2 else "all"
    max_chars = int(args[3]) if len(args) > 3 else 29500

    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    CLIPS_DIR.mkdir(parents=True, exist_ok=True)

    if dry_run:
        voice_id = DEFAULT_VOICE_ID if req_voice.lower() == "auto" else req_voice
        voice_name = f"dry-run ({voice_id})"
    else:
        voice_id, voice_name = pick_best_voice(api_key, req_voice)

    effective_max_chars = max_chars
    if not dry_run:
        try:
            sub = api_json(f"{API_BASE}/user/subscription", api_key)
            used = int(sub.get("character_count") or 0)
            limit = int(sub.get("character_limit") or 0)
            remaining = max(0, limit - used)
            tier = sub.get("tier") or "unknown"
            print(f"ElevenLabs subscription ({tier}): {used}/{limit} chars used, {remaining} remaining.")
            safe_cap = max(0, remaining - 200)
            if max_chars <= 0:
                effective_max_chars = safe_cap
            else:
                effective_max_chars = min(max_chars, safe_cap)
        except urllib.error.HTTPError as e:
            err_body = ""
            try:
                err_body = e.read().decode("utf-8", errors="ignore")
            except Exception:
                pass
            if e.code in (401, 403) and ("missing_permissions" in err_body or "user_read" in err_body):
                print(f"WARNING: API key lacks user_read permission for quota check; using max_chars={max_chars}")
            else:
                print(f"ERROR checking ElevenLabs subscription: HTTP {e.code}")
                sys.exit(1)
        except Exception as e:
            print(f"WARNING: Could not read subscription quota ({e}); using max_chars={max_chars}")

    print(
        f"Using ElevenLabs voice: {voice_name} ({voice_id}) | model: {model_id} | "
        f"scope: {scope} | max_chars: {effective_max_chars} | dry_run: {dry_run}"
    )

    all_phrases = edge_gen.collect_phrases()
    story_set = set(collect_story_texts_only())
    cooking_set = set(edge_gen.collect_cooking_phrases())

    def tier_of(t: str) -> int:
        if t in story_set:
            return 0
        if t in cooking_set:
            return 1
        if len(t) >= 24:
            return 2
        return 3

    if scope == "stories":
        target_phrases = sorted(story_set)
    else:
        # Priority order: 0) main story texts, 1) cooking.html phrases,
        # 2) story prompts/dialogues (>=24 chars), 3) short keywords/phonetics
        target_phrases = sorted(
            all_phrases,
            key=lambda t: (tier_of(t), -len(t), t),
        )
    print(f"Targeting {len(target_phrases)} phrases (out of {len(all_phrases)} total game phrases)")

    existing_manifest = {}
    if MANIFEST_PATH.exists():
        try:
            existing_manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
        except Exception:
            pass
    clips_map = dict(existing_manifest.get("clips", {}))

    to_generate = []
    tier_stats = {i: {"total": 0, "total_chars": 0, "cached": 0, "pending": 0, "pending_chars": 0} for i in range(4)}
    for txt in target_phrases:
        ti = tier_of(txt)
        tier_stats[ti]["total"] += 1
        tier_stats[ti]["total_chars"] += len(txt)
        h = clip_hash(txt, voice_id, model_id)
        rel_file = f"audio/clips/{h}.mp3"
        abs_file = ROOT / rel_file
        cur = clips_map.get(txt)
        if cur and cur.get("file") == rel_file and abs_file.exists() and abs_file.stat().st_size > 200:
            tier_stats[ti]["cached"] += 1
            continue
        tier_stats[ti]["pending"] += 1
        tier_stats[ti]["pending_chars"] += len(txt)
        to_generate.append((txt, rel_file, abs_file))

    tier_names = {
        0: "Tier 0 (story paragraphs)",
        1: "Tier 1 (cooking.html phrases)",
        2: "Tier 2 (story prompts/dialogues >=24 chars)",
        3: "Tier 3 (short keywords/phonetics <24 chars)",
    }
    print("Tier breakdown:")
    for ti in range(4):
        st = tier_stats[ti]
        print(
            f"  {tier_names[ti]}: {st['total']} total ({st['total_chars']} chars) | "
            f"{st['cached']} cached | {st['pending']} pending ({st['pending_chars']} chars)"
        )
    print(f"Skipping {len(target_phrases) - len(to_generate)} cached clips; {len(to_generate)} pending ({sum(len(x[0]) for x in to_generate)} chars total)...")

    if dry_run:
        sim_chars = 0
        sim_count = 0
        for txt, _, _ in to_generate:
            if effective_max_chars > 0 and sim_chars + len(txt) > effective_max_chars:
                break
            sim_chars += len(txt)
            sim_count += 1
        print(f"DRY RUN: Would record {sim_count}/{len(to_generate)} clips ({sim_chars} chars) within cap {effective_max_chars}.")
        return

    import concurrent.futures
    import threading

    lock = threading.Lock()
    stop_event = threading.Event()
    used_chars = 0
    done_now = 0
    planned = []
    planned_chars = 0
    for item in to_generate:
        tlen = len(item[0])
        if effective_max_chars > 0 and planned_chars + tlen > effective_max_chars:
            continue
        planned.append(item)
        planned_chars += tlen

    if len(planned) < len(to_generate):
        print(f"  Budget cap selected {len(planned)}/{len(to_generate)} pending clips ({planned_chars}/{effective_max_chars} chars).")

    def worker(item):
        nonlocal used_chars, done_now
        txt, rel_file, abs_file = item
        if stop_event.is_set():
            return
        try:
            words = synthesize_one(api_key, txt, voice_id, model_id, abs_file)
        except Exception as e:
            err_msg = str(e).lower()
            if "quota" in err_msg or "credit" in err_msg or "402" in err_msg or "exceed" in err_msg:
                stop_event.set()
                with lock:
                    print(f"  Stopping gracefully on ElevenLabs quota limit after {done_now} clips ({used_chars} chars): {e}")
                return
            stop_event.set()
            raise
        with lock:
            clips_map[txt] = {"file": rel_file, "engine": "elevenlabs", "words": words}
            used_chars += len(txt)
            done_now += 1
            if done_now % 15 == 0 or done_now == len(planned):
                save_manifest(clips_map, voice_id, voice_name, model_id)
                print(f"  Recorded {done_now}/{len(planned)} ({used_chars} chars used, last={abs_file.stat().st_size // 1024}KB)")

    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        futs = [pool.submit(worker, it) for it in planned]
        for fut in concurrent.futures.as_completed(futs):
            fut.result()

    # Keep all active phrases (preserving Edge clips for phrases not yet recorded by ElevenLabs)
    active_set = set(all_phrases)
    pruned_clips = {k: v for k, v in clips_map.items() if k in active_set}
    active_files = {pathlib.Path(v["file"]).name for v in pruned_clips.values()}
    for mp3 in CLIPS_DIR.glob("*.mp3"):
        if mp3.name not in active_files:
            mp3.unlink(missing_ok=True)

    save_manifest(pruned_clips, voice_id, voice_name, model_id)
    total_kb = sum(p.stat().st_size for p in CLIPS_DIR.glob("*.mp3")) / 1024
    el_count = sum(1 for v in pruned_clips.values() if v.get("engine") == "elevenlabs")
    print(f"Done! {len(pruned_clips)} total clips in manifest ({el_count} ElevenLabs, {len(pruned_clips) - el_count} other, {total_kb:.1f} KB)")


if __name__ == "__main__":
    main()
