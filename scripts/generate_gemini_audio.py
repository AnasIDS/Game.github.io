#!/usr/bin/env python3
"""
Generate expressive studio-quality Arabic children's storybook narration MP3s
using Google Gemini TTS (gemini-2.5-flash-preview-tts / Sulafat warm narrator voice).

Reads GEMINI_API_KEY from environment, synthesizes all unique Arabic phrases
from index.html and data/stories/*.json (preserving cached Gemini clips by SHA-1 hash),
converts 24kHz PCM to compact MP3 via ffmpeg (or WAV fallback), and writes audio/manifest.json.
"""

import base64
import hashlib
import json
import os
import pathlib
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request
import wave

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
from generate_edge_audio import AUDIO_DIR, CLIPS_DIR, MANIFEST_PATH, collect_phrases, norm_text

DEFAULT_MODEL = os.environ.get("GEMINI_TTS_MODEL", "gemini-2.5-flash-preview-tts")
DEFAULT_VOICE = os.environ.get("GEMINI_TTS_VOICE", "Sulafat")  # Warm expressive female narrator

VOICE_LABELS = {
    "Sulafat": "جيميني العربي · سُلافات (دافئ للقصص)",
    "Aoede": "جيميني العربي · أويدي (مشوق وودود)",
    "Leda": "جيميني العربي · ليدا (شبابي واضح)",
    "Achernar": "جيميني العربي · أشرنار (ناعم وهادئ)",
    "Zephyr": "جيميني العربي · زفير (مشرق)",
}


def gemini_hash(text: str, model: str, voice: str) -> str:
    return hashlib.sha1(f"gemini|v2_teacher|{model}|{voice}|{norm_text(text)}".encode("utf-8")).hexdigest()[:12]


def estimate_word_timings(text: str, duration_sec: float) -> list[dict]:
    """Build proportional word timings for smooth karaoke highlighting during story reading."""
    tokens = [w for w in norm_text(text).split(" ") if w]
    if not tokens or duration_sec <= 0:
        return []
    # Strip diacritics for weight calculation so vowel marks don't skew timing
    weights = [max(2, len(re.sub(r"[\u064B-\u0652\u0670]", "", tok))) + (2 if tok[-1] in "،.!؟:»" else 0) for tok in tokens]
    total_w = sum(weights)
    pad_start = min(0.08, duration_sec * 0.03)
    usable = max(0.2, duration_sec - pad_start * 1.5)
    t = pad_start
    out = []
    for tok, w in zip(tokens, weights):
        seg = usable * (w / total_w)
        out.append({"text": tok, "start": round(t, 3), "end": round(t + seg, 3)})
        t += seg
    return out


def synthesize_gemini_pcm(api_key: str, text: str, model: str, voice: str) -> tuple[bytes, int]:
    """Call Gemini Developer API :generateContent with responseModalities=['AUDIO']."""
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    # Enthusiastic, warm, age-appropriate adult Arabic teacher direction for Gemini TTS
    is_short = len(norm_text(text)) <= 32
    style_hint = (
        "Read ONLY the exact Arabic word or short phrase below aloud in Modern Standard Arabic with accurate Tashkeel. "
        "Use the warm, clear, age-appropriate voice of an enthusiastic adult female elementary teacher encouraging a young child—lively, articulate, and joyful, never robotic and never baby talk. "
        "Do not add any extra words before or after:\n"
        if is_short
        else "Read ONLY the exact Arabic children's story text below aloud in Modern Standard Arabic with accurate Tashkeel. "
        "Use the expressive, warm, age-appropriate voice of an enthusiastic adult female teacher reading an exciting illustrated storybook to young children—bright, engaging, affectionate, with natural pauses and lively intonation, never monotone and never baby talk. "
        "Do not add any extra words before or after:\n"
    )
    payload = {
        "contents": [{"parts": [{"text": f"{style_hint}{text}"}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {
                        "voiceName": voice
                    }
                }
            },
        },
    }
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")

    for attempt in range(1, 5):
        req = urllib.request.Request(
            url,
            data=body,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=45) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            parts = data.get("candidates", [{}])[0].get("content", {}).get("parts", [])
            for part in parts:
                inline = part.get("inlineData") or part.get("inline_data")
                if inline and inline.get("data"):
                    mime = inline.get("mimeType") or inline.get("mime_type") or "audio/L16;rate=24000"
                    m_rate = re.search(r"rate=(\d+)", mime)
                    sample_rate = int(m_rate.group(1)) if m_rate else 24000
                    pcm_bytes = base64.b64decode(inline["data"])
                    return pcm_bytes, sample_rate
            raise RuntimeError(f"No inline audio data in Gemini response: {str(data)[:220]}")
        except urllib.error.HTTPError as e:
            err_txt = e.read().decode("utf-8", errors="ignore")[:300]
            if e.code in (429, 500, 502, 503, 504) and attempt < 4:
                wait = min(20, 2.5 * (2 ** (attempt - 1)))
                print(f"  Retryable HTTP {e.code} on attempt {attempt}, waiting {wait:.1f}s...")
                time.sleep(wait)
                continue
            raise RuntimeError(f"Gemini TTS HTTP {e.code}: {err_txt}") from e
        except Exception as e:
            if attempt < 4:
                time.sleep(2.0 * attempt)
                continue
            raise


def pcm_to_mp3(pcm_bytes: bytes, sample_rate: int, out_mp3: pathlib.Path) -> float:
    """Convert 16-bit mono PCM bytes to compact 64kbps MP3 using ffmpeg and return duration in seconds."""
    duration = len(pcm_bytes) / (sample_rate * 2.0)
    tmp_wav = out_mp3.with_suffix(".tmp.wav")
    with wave.open(str(tmp_wav), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(pcm_bytes)
    try:
        res = subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-i", str(tmp_wav), "-ac", "1", "-ar", "24000", "-b:a", "64k", str(out_mp3)],
            capture_output=True,
            text=True,
        )
        if res.returncode != 0:
            raise RuntimeError(res.stderr)
    finally:
        tmp_wav.unlink(missing_ok=True)
    return duration


def main():
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print("ERROR: GEMINI_API_KEY environment variable is not set.", file=sys.stderr)
        sys.exit(1)

    model = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1] else DEFAULT_MODEL
    voice = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] else DEFAULT_VOICE
    # Optional filter: 'stories' (only story paragraphs & prompts — fastest!) or 'all' (everything)
    scope = sys.argv[3] if len(sys.argv) > 3 and sys.argv[3] else "all"

    CLIPS_DIR.mkdir(parents=True, exist_ok=True)

    existing_clips = {}
    if MANIFEST_PATH.exists():
        try:
            loaded = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
            if isinstance(loaded.get("clips"), dict):
                existing_clips = loaded["clips"]
        except Exception:
            pass

    all_phrases = collect_phrases()
    if scope == "stories":
        # Prioritize long story narrations & sticker prompts first
        target_phrases = [p for p in all_phrases if len(p) >= 24]
    else:
        target_phrases = all_phrases

    print(f"Gemini TTS ({model} / {voice}) — scope={scope}, {len(target_phrases)} target phrases out of {len(all_phrases)} total.")

    to_gen = []
    for txt in target_phrases:
        h = gemini_hash(txt, model, voice)
        rel_file = f"audio/clips/gem_{h}.mp3"
        abs_file = ROOT / rel_file
        cur = existing_clips.get(txt)
        if cur and cur.get("engine") == "gemini" and cur.get("file") == rel_file and abs_file.exists() and abs_file.stat().st_size > 400:
            continue
        to_gen.append((txt, rel_file, abs_file))

    print(f"Skipping {len(target_phrases) - len(to_gen)} cached Gemini clips; generating {len(to_gen)} new clips...")

    # house rule: nothing is recorded before it passed every grammar check (docs/ARABIC_QA_PROCESS.md)
    import audit_arabic_grammar as audit
    approved = audit.load_approved()
    cleared = [x for x in to_gen if audit.phrase_hash(x[0]) in approved and not audit.audit_phrase(x[0])[0]]
    print(f"{len(to_gen) - len(cleared)} clips held back until the grammar checks pass")
    to_gen = cleared

    done = 0
    for txt, rel_file, abs_file in to_gen:
        pcm, sr = synthesize_gemini_pcm(api_key, txt, model, voice)
        dur = pcm_to_mp3(pcm, sr, abs_file)
        existing_clips[txt] = {
            "file": rel_file,
            "engine": "gemini",
            "words": estimate_word_timings(txt, dur),
        }
        done += 1
        if done % 10 == 0 or done == len(to_gen):
            print(f"  Generated {done}/{len(to_gen)} Gemini clips...")
            # Save incremental checkpoint so progress is never lost
            MANIFEST_PATH.write_text(
                json.dumps(
                    {
                        "engine": "gemini",
                        "model": model,
                        "voice": voice,
                        "voiceLabel": VOICE_LABELS.get(voice, f"Gemini TTS ({voice})"),
                        "count": len(existing_clips),
                        "clips": existing_clips,
                    },
                    ensure_ascii=False,
                    separators=(",", ":"),
                ),
                encoding="utf-8",
            )
        time.sleep(0.35)

    # Final manifest write
    active_set = set(all_phrases)
    pruned = {k: v for k, v in existing_clips.items() if k in active_set}
    active_files = {pathlib.Path(v["file"]).name for v in pruned.values()}
    for mp3 in CLIPS_DIR.glob("*.mp3"):
        if mp3.name not in active_files and not mp3.name.startswith("new_"):
            mp3.unlink(missing_ok=True)

    MANIFEST_PATH.write_text(
        json.dumps(
            {
                "engine": "gemini",
                "model": model,
                "voice": voice,
                "voiceLabel": VOICE_LABELS.get(voice, f"Gemini TTS ({voice})"),
                "count": len(pruned),
                "clips": pruned,
            },
            ensure_ascii=False,
            separators=(",", ":"),
        ),
        encoding="utf-8",
    )
    total_kb = sum(p.stat().st_size for p in CLIPS_DIR.glob("*.mp3")) / 1024
    print(f"Done! {len(pruned)} clips total ({total_kb:.1f} KB) -> {MANIFEST_PATH}")


if __name__ == "__main__":
    main()
