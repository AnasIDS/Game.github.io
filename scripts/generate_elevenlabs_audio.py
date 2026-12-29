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
DEFAULT_VOICE_ID = "rPNcQ53R703tTmtue1AT"  # Mazen Lawand (#2 Arabic overall)
DEFAULT_OUTPUT_FORMAT = "mp3_44100_64"
API_BASE = "https://api.elevenlabs.io/v1"

# Top-trending Arabic ElevenLabs voices (December 2026 ranking — verified IDs)
VOICE_CAST = {
    "boy": {
        "narrator": {
            "id": "rPNcQ53R703tTmtue1AT",
            "name": "Mazen Lawand - Deep & Professional",
            "traits": "MSA, #2 Arabic, warm confident guide",
        },
        "cheerful": {
            "id": "IES4nrmZdUBHByLBde0P",
            "name": "Haytham - Energetic, Warm and Cheerful",
            "traits": "#7 Arabic, energetic cheerful friend (Omar/Yusuf & praise)",
        },
        "friendly": {
            "id": "A9ATTqUUQ6GHu0coCz8t",
            "name": "Hamid - Friendly, Natural and Positive",
            "traits": "#3 Arabic, friendly positive helper (Zayd & polite dialogue)",
        },
        "storyteller": {
            "id": "UR972wNGq3zluze0LoIp",
            "name": "Haytham - Dramatic, Warm and Friendly",
            "traits": "#21 Arabic, warm dramatic storytelling",
        },
    },
    "girl": {
        "narrator": {
            "id": "u0TsaWvt0v8migutHM3M",
            "name": "Ghizlane - Smooth, Distinctive and Calm",
            "traits": "MSA, #13 Arabic, smooth warm calm guide",
        },
        "cheerful": {
            "id": "a1KZUXKFVFDOb33I1uqr",
            "name": "Salma - Positive, Professional and Warm",
            "traits": "#17 Arabic, positive upbeat friend (Sara & praise)",
        },
        "friendly": {
            "id": "4wf10lgibMnboGJGCLrP",
            "name": "Farah - Smooth, Calm and Warm",
            "traits": "#16 Arabic, gentle warm helper (Layla & hints)",
        },
        "teacher": {
            "id": "brtiSvnurnJNVsq4iW0N",
            "name": "Farah - Premium Female Arabic",
            "traits": "MSA, clear articulate educational voice (steps & letters)",
        },
    },
}

EXPRESSION_SETTINGS = {
    "excited": {"stability": 0.34, "similarity_boost": 0.80, "style": 0.55, "use_speaker_boost": True},
    "cheerful": {"stability": 0.40, "similarity_boost": 0.80, "style": 0.46, "use_speaker_boost": True},
    "warm": {"stability": 0.48, "similarity_boost": 0.82, "style": 0.35, "use_speaker_boost": True},
    "gentle": {"stability": 0.56, "similarity_boost": 0.82, "style": 0.25, "use_speaker_boost": True},
    "curious": {"stability": 0.42, "similarity_boost": 0.80, "style": 0.42, "use_speaker_boost": True},
    "clear": {"stability": 0.54, "similarity_boost": 0.84, "style": 0.22, "use_speaker_boost": True},
}


def strip_tashkeel(s: str) -> str:
    return "".join(ch for ch in s if not (0x064B <= ord(ch) <= 0x065F or ord(ch) == 0x0670))


def classify_voice_and_expression(text: str, gender: str) -> tuple[str, str, str, str, dict, str]:
    """
    Pick a gender-matched voice role and ElevenLabs v3/v4 audio tag based on
    speaker character and dialogue mood.
    Returns (role, voice_id, voice_name, tagged_text, voice_settings, tag).
    """
    cast = VOICE_CAST[gender]
    plain = strip_tashkeel(text)

    # Default narrator role
    role = "narrator"
    expr = "warm"
    tag = "[warmly]"

    # Polite customer orders / greetings
    if any(k in plain for k in ("السلام عليكم", "أريد ", "من فضلك", "مرحبا", "أهلا")):
        if any(n in plain for n in ("زيد", "ليلى")):
            role = "friendly"
            expr = "warm"
            tag = "[warmly]"
        elif any(n in plain for n in ("عمر", "يوسف", "سارة")):
            role = "cheerful"
            expr = "cheerful"
            tag = "[happily]"
        else:
            role = "cheerful"
            expr = "cheerful"
            tag = "[happily]"
    # Praise / completion / celebration
    elif any(k in plain for k in ("أحسنت", "ممتاز", "رائع", "هنيئا", "مبارك", "شهي", "لذيذ", "جاهز", "أتممت", "مدهش", "بارك الله", "شكرا")):
        role = "cheerful"
        expr = "excited"
        tag = "[excited]"
    # Gentle retry / hint
    elif any(k in plain for k in ("حاول", "لا بأس", "ليس بعد", "قريب", "انتبه")):
        role = "friendly"
        expr = "gentle"
        tag = "[softly]"
    # Questions
    elif "؟" in text or "?" in text:
        role = "friendly" if gender == "boy" else "teacher" if "teacher" in cast else "friendly"
        expr = "curious"
        tag = "[curious]"
    # Very short letter / ingredient words — crisp clear educational delivery, no heavy tag
    elif len(plain.strip()) <= 16:
        role = "narrator" if gender == "boy" else "teacher"
        expr = "clear"
        tag = ""
    # Longer story / instructions
    else:
        role = "storyteller" if (gender == "boy" and len(plain) > 65) else ("teacher" if gender == "girl" else "narrator")
        expr = "warm"
        tag = "[warmly]"

    chosen = cast.get(role) or cast["narrator"]
    tagged_text = f"{tag} {text}" if tag else text
    settings = dict(EXPRESSION_SETTINGS[expr])
    return role, chosen["id"], chosen["name"], tagged_text, settings, tag


def clip_hash(text: str, voice_id: str, model_id: str, tag: str = "") -> str:
    payload = f"elevenlabs|v2|{model_id}|{voice_id}|{tag}|{text}".encode("utf-8")
    return "el_" + hashlib.sha1(payload).hexdigest()[:14]


def phrase_matches_gender(text: str, gender: str, story_set: set[str] | None = None) -> bool:
    """Avoid wasting credits generating feminine-only lines with male voices or vice versa."""
    if story_set and text in story_set:
        return True
    boy_only = (
        "طَاهِيَنَا", "يَا طَاهِي!", "يَا بَطَلُ", "يَا بَطَلَ ", "يَا بَطَلِي", "يَا ذَكِيُّ",
        "مِنْ فَضْلِكَ", "لَوْ سَمَحْتَ", "صَدِيقِي", "أَحْسَنْتَ", "أَكْمَلْتَ",
        "كَتَبْتَ", "وَضَعْتَ", "رَائِعٌ", "مُمْتَازٌ", "حَاوِلْ", "مَرِّرْ",
        "اِضْغَطْ", "اضْغَطْ", "رَكِّبِ ", "ضَعْ ", "اسْحَبْ ", "اُكْتُبْ ",
        "أَكْمِلْ ", "تَتَبَّعْ ", "انْظُرْ ", "قَلَمِكَ", "أَنْتَ ", "عَلَيْكَ يَا",
        "بَارَكَ اللَّهُ فِيكَ", "جَزَاكَ اللَّهُ", "وَضْعِ الْبَطَلِ",
        "حَرِّكْ ", "قَلِّبْ ", "اِغْسِلْ ", "اِفْرِدْ ", "اِسْكُبْ ",
        "اِخْفِقْ ", "رُشَّ ", "اِخْبِزْ ",
        "بِكَ فِي سَاحَتِكَ", "سَاحَتِكَ", "شُكْرًا لَكَ", "هَدِيَّتُكَ", "اِخْتَرْ ", "رَتِّبْ أَصْدِقَاءَكَ",
    )
    girl_only = (
        "طَاهِيَتَنَا", "يَا طَاهِيَةُ", "يَا أَمِيرَةُ", "يَا بَطَلَةُ", "يَا بَطَلَةَ ", "يَا ذَكِيَّةُ",
        "يَا نَجْمَةُ", "مِنْ فَضْلِكِ", "لَوْ سَمَحْتِ", "صَدِيقَتِي", "أَحْسَنْتِ",
        "أَكْمَلْتِ", "كَتَبْتِ", "وَضَعْتِ", "رَائِعَةٌ", "مُمْتَازَةٌ", "حَاوِلِي",
        "مَرِّرِي", "اِضْغَطِي", "اضْغَطِي", "رَكِّبِي", "ضَعِي ", "ضَعِيهَا",
        "ضَعِيهِ", "اسْحَبِي", "اسْحَبِيهَا", "اسْحَبِيهِ", "اُكْتُبِي", "أَكْمِلِي",
        "تَتَبَّعِي", "انْظُرِي", "قَلَمِكِ", "أَنْتِ ", "عَلَيْكِ يَا",
        "بَارَكَ اللَّهُ فِيكِ", "جَزَاكِ اللَّهُ", "وَضْعِ الْبَطَلَةِ",
        "حَرِّكِي", "قَلِّبِي", "اِغْسِلِي", "اِفْرِدِي", "اِسْكُبِي",
        "اِخْفِقِي", "رُشِّي", "اِخْبِزِي",
        "بِكِ فِي سَاحَتِكِ", "سَاحَتِكِ", "شُكْرًا لَكِ", "هَدِيَّتُكِ", "اِخْتَارِي ", "رَتِّبِي أَصْدِقَاءَكِ",
    )
    if gender == "boy" and any(m in text for m in girl_only) and not any(m in text for m in boy_only):
        return False
    if gender == "girl" and any(m in text for m in boy_only) and not any(m in text for m in girl_only):
        return False
    return True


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


def synthesize_one(
    api_key: str,
    text: str,
    voice_id: str,
    model_id: str,
    out_mp3: pathlib.Path,
    voice_settings: dict | None = None,
    retries: int = 4,
) -> list[dict]:
    ts_url = f"{API_BASE}/text-to-speech/{voice_id}/with-timestamps?output_format={DEFAULT_OUTPUT_FORMAT}"
    plain_url = f"{API_BASE}/text-to-speech/{voice_id}?output_format={DEFAULT_OUTPUT_FORMAT}"
    payload = {
        "text": text,
        "model_id": model_id,
        "language_code": "ar",
        "voice_settings": voice_settings or {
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


def save_manifest(
    clips_map: dict,
    voice_id: str,
    voice_name: str,
    model_id: str,
    clips_by_gender: dict | None = None,
    cast_mode: str = "multi",
):
    manifest_out = {
        "engine": "elevenlabs",
        "model": model_id,
        "castMode": cast_mode,
        "voice": voice_id,
        "voiceLabel": (
            "Multi-Voice Arabic Cast (ElevenLabs ✨)"
            if cast_mode == "multi"
            else f"{voice_name} (ElevenLabs ✨)"
        ),
        "voiceCast": VOICE_CAST,
        "rate": "+0%",
        "count": len(clips_map),
        "clips": clips_map,
        "clipsByGender": clips_by_gender or {"boy": {}, "girl": {}},
    }
    MANIFEST_PATH.write_text(
        json.dumps(manifest_out, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )


def main():
    raw_args = sys.argv[1:]
    dry_run = "--dry-run" in raw_args
    only_cooking = "--only-cooking" in raw_args

    cast_mode = "multi"
    genders = ["boy", "girl"]
    positional = []
    i = 0
    while i < len(raw_args):
        a = raw_args[i]
        if a in ("--dry-run", "--only-cooking"):
            i += 1
        elif a == "--cast-mode" and i + 1 < len(raw_args):
            cast_mode = raw_args[i + 1].strip().lower()
            i += 2
        elif a == "--gender" and i + 1 < len(raw_args):
            g_arg = raw_args[i + 1].strip().lower()
            genders = ["boy", "girl"] if g_arg == "both" else [g_arg]
            i += 2
        else:
            positional.append(a)
            i += 1

    api_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if not dry_run and not api_key:
        print("ERROR: ELEVENLABS_API_KEY is not set.")
        sys.exit(1)

    req_voice = positional[0] if len(positional) > 0 else DEFAULT_VOICE_ID
    model_id = positional[1] if len(positional) > 1 else DEFAULT_MODEL
    scope = positional[2] if len(positional) > 2 else "all"
    max_chars = int(positional[3]) if len(positional) > 3 else 29500

    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    CLIPS_DIR.mkdir(parents=True, exist_ok=True)

    if cast_mode == "multi":
        voice_id = VOICE_CAST["boy"]["narrator"]["id"]
        voice_name = "Multi-Voice Arabic Cast (Boy=Men / Girl=Women)"
    elif dry_run:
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
            effective_max_chars = safe_cap if max_chars <= 0 else min(max_chars, safe_cap)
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
        f"Mode: {cast_mode} | genders: {genders} | model: {model_id} | "
        f"scope: {'cooking' if only_cooking else scope} | max_chars: {effective_max_chars} | dry_run: {dry_run}"
    )

    all_phrases = edge_gen.collect_phrases()
    ui_priority_set = set(edge_gen.collect_ui_priority_phrases())
    story_set = set(collect_story_texts_only())
    cooking_set = set(edge_gen.collect_cooking_phrases())

    def tier_of(t: str) -> int:
        if t in ui_priority_set:
            return 0
        if t in cooking_set:
            return 0 if only_cooking else 1
        if t in story_set:
            return 2
        if len(t) >= 24:
            return 3
        return 4

    if only_cooking:
        target_phrases = sorted(cooking_set, key=lambda t: (-len(t), t))
    elif scope == "stories":
        target_phrases = sorted(story_set)
    else:
        target_phrases = sorted(all_phrases, key=lambda t: (tier_of(t), -len(t), t))

    print(f"Targeting {len(target_phrases)} phrases (out of {len(all_phrases)} total game phrases)")

    existing_manifest = {}
    if MANIFEST_PATH.exists():
        try:
            existing_manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
        except Exception:
            pass
    clips_map = dict(existing_manifest.get("clips", {}))
    clips_by_gender = existing_manifest.get("clipsByGender") or {"boy": {}, "girl": {}}
    clips_by_gender.setdefault("boy", {})
    clips_by_gender.setdefault("girl", {})

    # Build (gender, txt, role, v_id, v_name, tagged_txt, settings, tag, rel_file, abs_file) queue
    # Group by tier and interleave girl first then boy so both genders progress together.
    tier_buckets: dict[int, dict[str, list]] = {}
    role_counts = {}
    tag_counts = {}
    interleave_order = [g for g in ("girl", "boy") if g in genders]
    for g in genders:
        if g not in interleave_order:
            interleave_order.append(g)

    for txt in target_phrases:
        t_idx = tier_of(txt)
        bucket = tier_buckets.setdefault(t_idx, {g: [] for g in interleave_order})
        for gender in interleave_order:
            if cast_mode == "multi":
                if not phrase_matches_gender(txt, gender, story_set):
                    continue
                role, v_id, v_name, tagged_txt, settings, tag = classify_voice_and_expression(txt, gender)
            else:
                role, v_id, v_name, tagged_txt, settings, tag = (
                    "narrator",
                    voice_id,
                    voice_name,
                    txt,
                    EXPRESSION_SETTINGS["warm"],
                    "",
                )
            h = clip_hash(txt, v_id, model_id, tag)
            rel_file = f"audio/clips/{h}.mp3"
            abs_file = ROOT / rel_file
            cur = clips_by_gender[gender].get(txt) if cast_mode == "multi" else clips_map.get(txt)
            if cur and cur.get("file") == rel_file and abs_file.exists() and abs_file.stat().st_size > 200:
                continue
            rk = f"{gender}:{role}"
            role_counts[rk] = role_counts.get(rk, 0) + 1
            tk = tag or "(plain)"
            tag_counts[tk] = tag_counts.get(tk, 0) + 1
            bucket[gender].append((gender, txt, role, v_id, v_name, tagged_txt, settings, tag, rel_file, abs_file))

    to_generate = []
    for t_idx in sorted(tier_buckets.keys()):
        bucket = tier_buckets[t_idx]
        max_len = max((len(bucket[g]) for g in interleave_order), default=0)
        for idx in range(max_len):
            for gender in interleave_order:
                if idx < len(bucket[gender]):
                    to_generate.append(bucket[gender][idx])

    # house rule: nothing is recorded before it passed every grammar check (docs/ARABIC_QA_PROCESS.md)
    import audit_arabic_grammar as audit
    approved = audit.load_approved()
    cleared = [x for x in to_generate if audit.phrase_hash(x[1]) in approved and not audit.audit_phrase(x[1])[0]]
    print(f"{len(to_generate) - len(cleared)} clips held back until the grammar checks pass")
    to_generate = cleared

    total_pending_chars = sum(len(x[5]) for x in to_generate)
    print(f"Pending multi-voice clips: {len(to_generate)} ({total_pending_chars} chars incl. audio tags)")
    print("Role distribution:", dict(sorted(role_counts.items())))
    print("Expression tag distribution:", dict(sorted(tag_counts.items())))

    if dry_run:
        sim_chars = 0
        sim_count = 0
        for item in to_generate:
            if effective_max_chars > 0 and sim_chars + len(item[5]) > effective_max_chars:
                break
            sim_chars += len(item[5])
            sim_count += 1
        print(f"DRY RUN: Would record {sim_count}/{len(to_generate)} clips ({sim_chars} chars) within cap {effective_max_chars}.")
        for sample in to_generate[:6]:
            g, txt, role, v_id, v_name, tagged, _, tag, _, _ = sample
            print(f"  Sample [{g}/{role} {tag or 'plain'}] {v_name}: {tagged[:70]}")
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
        tlen = len(item[5])
        if effective_max_chars > 0 and planned_chars + tlen > effective_max_chars:
            continue
        planned.append(item)
        planned_chars += tlen

    if len(planned) < len(to_generate):
        print(f"  Budget cap selected {len(planned)}/{len(to_generate)} pending clips ({planned_chars}/{effective_max_chars} chars).")

    def worker(item):
        nonlocal used_chars, done_now
        gender, txt, role, v_id, v_name, tagged_txt, settings, tag, rel_file, abs_file = item
        if stop_event.is_set():
            return
        active_vid = v_id
        try:
            words = synthesize_one(api_key, tagged_txt, active_vid, model_id, abs_file, voice_settings=settings)
        except Exception as e:
            err_msg = str(e).lower()
            if "voice_not_found" in err_msg or "not found" in err_msg:
                fallback_vid = VOICE_CAST[gender]["narrator"]["id"]
                if active_vid != fallback_vid:
                    print(f"  WARN: voice {v_id} unavailable; falling back to {gender} narrator ({fallback_vid})")
                    active_vid = fallback_vid
                    words = synthesize_one(api_key, tagged_txt, active_vid, model_id, abs_file, voice_settings=settings)
                else:
                    raise
            elif "quota" in err_msg or "credit" in err_msg or "402" in err_msg or "exceed" in err_msg:
                stop_event.set()
                with lock:
                    print(f"  Stopping gracefully on ElevenLabs quota limit after {done_now} clips ({used_chars} chars): {e}")
                return
            else:
                stop_event.set()
                raise
        entry = {
            "file": rel_file,
            "engine": "elevenlabs",
            "voice": active_vid,
            "role": role,
            "tag": tag,
            "words": words,
        }
        with lock:
            if cast_mode == "multi":
                clips_by_gender[gender][txt] = entry
                if gender == "girl" or not (clips_map.get(txt) or {}).get("voice"):
                    clips_map[txt] = entry
            else:
                clips_map[txt] = entry
            used_chars += len(tagged_txt)
            done_now += 1
            if done_now % 15 == 0 or done_now == len(planned):
                save_manifest(clips_map, voice_id, voice_name, model_id, clips_by_gender, cast_mode)
                print(f"  Recorded {done_now}/{len(planned)} ({used_chars} chars used, last={abs_file.stat().st_size // 1024}KB)")

    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        futs = [pool.submit(worker, it) for it in planned]
        for fut in concurrent.futures.as_completed(futs):
            fut.result()

    # Keep active phrases and all clips referenced by either clips_map or clips_by_gender
    active_set = set(all_phrases)
    pruned_clips = {k: v for k, v in clips_map.items() if k in active_set}
    pruned_by_gender = {
        g: {k: v for k, v in clips_by_gender.get(g, {}).items() if k in active_set}
        for g in ("boy", "girl")
    }
    active_files = {pathlib.Path(v["file"]).name for v in pruned_clips.values()}
    for g in ("boy", "girl"):
        active_files.update(pathlib.Path(v["file"]).name for v in pruned_by_gender[g].values())
    for mp3 in CLIPS_DIR.glob("*.mp3"):
        if mp3.name not in active_files and not mp3.name.startswith("new_"):
            mp3.unlink(missing_ok=True)

    save_manifest(pruned_clips, voice_id, voice_name, model_id, pruned_by_gender, cast_mode)
    total_kb = sum(p.stat().st_size for p in CLIPS_DIR.glob("*.mp3")) / 1024
    print(
        f"Done! {len(pruned_clips)} base clips | "
        f"boy={len(pruned_by_gender['boy'])} girl={len(pruned_by_gender['girl'])} | {total_kb:.1f} KB"
    )


if __name__ == "__main__":
    main()
