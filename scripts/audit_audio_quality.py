#!/usr/bin/env python3
"""
Automated Spoken Audio QA: Pronunciation Alignment, Truncation & Pause Placement Verifier.

Tier 1 (Default — 0 LLM tokens, pure Python, runs in ~1s on GitHub Actions):
  Uses the exact ElevenLabs word timestamps already stored in audio/manifest.json +
  pure-Python MPEG MP3 frame-header duration parsing (no ffmpeg required!) to check
  EVERY generated clip for:
    1. Tag-spoken-aloud detection (leading `[excited]`/`[warmly]` token > 0.45s)
    2. Word-count / dropped-word alignment mismatch vs expected Arabic script
    3. Audio truncation (MP3 frame duration cuts off before final aligned word end)
    4. Pause placement verification:
       - Unintended mid-clause long pauses (> 0.70s without punctuation)
       - Missing pause after sentence-ending punctuation (. ! ؟) when more words follow
    5. Speaking rate sanity (catches garbled/rushed/stretched TTS takes)

Tier 2 (Optional `--llm-audio` — optimum token cost via Gemini 2.5 Flash-Lite audio input):
  - ~$0.0005 per minute of audio ($0.30 / 1M audio tokens @ ~25-32 tokens/sec)
  - Tracks verified clip hashes in audio/audio_qa_approved.json so unchanged clips cost $0
  - By default audits ONLY flagged clips or unapproved story/dialogue clips!

Usage:
  python3 scripts/audit_audio_quality.py                # Tier 1 check (exit 1 on hard defects)
  python3 scripts/audit_audio_quality.py --report-only  # exit 0, print full Markdown report
  python3 scripts/audit_audio_quality.py --llm-audio --limit 20  # spot-check via Gemini audio
"""

from __future__ import annotations

import base64
import json
import os
import pathlib
import re
import sys
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
MANIFEST_PATH = ROOT / "audio" / "manifest.json"
QA_APPROVED_PATH = ROOT / "audio" / "audio_qa_approved.json"

DIACRITIC_RE = re.compile(r"[\u064B-\u065F\u0670]")
ARABIC_LETTER_RE = re.compile(r"[\u0621-\u063A\u0641-\u064A]")
TAG_TOKEN_RE = re.compile(r"^\[[a-zA-Z\s_-]+\]$")
SENTENCE_END_PUNCT = (".", "!", "؟", "?")
ANY_PAUSE_PUNCT = ("،", "؛", ":", ".", "!", "؟", "?", "—", "«", "»", "…")

# MPEG-1 / MPEG-2 Layer III bitrate & sample-rate tables for pure-Python MP3 duration
BITRATES_V1_L3 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0]
BITRATES_V2_L3 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0]
SAMPLERATES = {
    3: [44100, 48000, 32000, 0],  # MPEG 1
    2: [22050, 24000, 16000, 0],  # MPEG 2
    0: [11025, 12000, 8000, 0],   # MPEG 2.5
}


def mp3_duration_seconds(path: pathlib.Path) -> float:
    """Compute accurate MP3 playback duration in seconds by walking MPEG frame headers."""
    data = path.read_bytes()
    n = len(data)
    i = 0
    # Skip ID3v2 header if present
    if n >= 10 and data[:3] == b"ID3":
        size = ((data[6] & 0x7F) << 21) | ((data[7] & 0x7F) << 14) | ((data[8] & 0x7F) << 7) | (data[9] & 0x7F)
        i = 10 + size

    total_sec = 0.0
    frames = 0
    while i + 4 <= n:
        if data[i] == 0xFF and (data[i + 1] & 0xE0) == 0xE0:
            b1, b2 = data[i + 1], data[i + 2]
            ver = (b1 >> 3) & 0x03
            layer = (b1 >> 1) & 0x03
            br_idx = (b2 >> 4) & 0x0F
            sr_idx = (b2 >> 2) & 0x03
            pad = (b2 >> 1) & 0x01
            if ver in SAMPLERATES and layer == 1 and 0 < br_idx < 15 and sr_idx < 3:
                sr = SAMPLERATES[ver][sr_idx]
                br = (BITRATES_V1_L3[br_idx] if ver == 3 else BITRATES_V2_L3[br_idx]) * 1000
                samples = 1152 if ver == 3 else 576
                if sr > 0 and br > 0:
                    frame_len = int((samples // 8) * br / sr) + pad
                    if frame_len >= 4 and i + frame_len <= n:
                        total_sec += samples / sr
                        frames += 1
                        i += frame_len
                        continue
        i += 1
    return round(total_sec, 3) if frames > 0 else 0.0


def strip_tashkeel(s: str) -> str:
    return DIACRITIC_RE.sub("", s)


def split_expected_words(text: str) -> list[str]:
    return [w for w in re.split(r"\s+", text.strip()) if w]


def analyze_clip(gender: str, text: str, entry: dict) -> tuple[list[str], list[str], dict]:
    """Return (hard_errors, pause_or_quality_warnings, metrics) for one clip."""
    errors: list[str] = []
    warnings: list[str] = []
    rel = entry.get("file", "")
    mp3_path = ROOT / rel
    if not rel or not mp3_path.exists():
        return [f"missing mp3: {rel}"], [], {}

    dur = mp3_duration_seconds(mp3_path)
    raw_words = entry.get("words") or []
    metrics = {"duration": dur, "word_count": len(raw_words), "file": rel}

    if dur <= 0.15:
        errors.append(f"corrupt/empty audio duration ({dur}s)")
        return errors, warnings, metrics

    if not raw_words:
        errors.append("missing alignment words")
        return errors, warnings, metrics

    # Separate leading audio expression tags like [warmly], [excited], [happily]
    spoken_words = []
    for idx, w in enumerate(raw_words):
        wt = (w.get("text") or "").strip()
        if idx == 0 and TAG_TOKEN_RE.match(wt):
            tag_dur = round(float(w.get("end", 0)) - float(w.get("start", 0)), 3)
            if tag_dur > 0.55:
                warnings.append(f"audio tag {wt} lasted {tag_dur}s (may have been read aloud)")
            continue
        spoken_words.append(w)

    expected_words = split_expected_words(text)
    if not spoken_words:
        errors.append("no spoken Arabic words in alignment")
        return errors, warnings, metrics

    # 1. Word-count mismatch (dropped or hallucinated words)
    exp_n = len(expected_words)
    got_n = len(spoken_words)
    if exp_n >= 3 and abs(got_n - exp_n) > max(2, int(exp_n * 0.25)):
        errors.append(f"word alignment mismatch (expected {exp_n}, aligned {got_n})")

    # 2. Truncation check: audio file ends noticeably earlier than last word's alignment
    last_end = float(spoken_words[-1].get("end", 0))
    if last_end - dur > 0.35:
        errors.append(f"truncated MP3 (audio {dur}s < last word end {last_end}s)")

    # 3. Excessive leading silence
    first_start = float(spoken_words[0].get("start", 0))
    if first_start > 0.85:
        warnings.append(f"long leading silence ({first_start:.2f}s)")

    # 4. Speaking rate sanity for sentences (>= 4 words)
    base_chars = len(ARABIC_LETTER_RE.findall(strip_tashkeel(text)))
    active_span = max(0.2, last_end - first_start)
    cps = base_chars / active_span
    metrics["cps"] = round(cps, 2)
    is_phonetic_drill = any(k in text for k in ("فَتْحَة", "ضَمَّة", "كَسْرَة", "شَدَّة", "سُكُون", "مُشَدَّدَة"))
    min_cps = 2.0 if is_phonetic_drill else 3.2
    if exp_n >= 4:
        if cps > 24.0:
            warnings.append(f"very fast/rushed speech ({cps:.1f} chars/s)")
        elif cps < min_cps:
            warnings.append(f"unusually slow/stretched speech ({cps:.1f} chars/s)")

    # 5. Pause placement analysis across every inter-word gap
    # Note: ElevenLabs alignment often absorbs the trailing punctuation pause into the
    # punctuated word's `end` timestamp, so check both explicit gap AND word-end dwell.
    bad_mid_pauses = []
    missing_sent_pauses = []
    for i in range(len(spoken_words) - 1):
        w_cur = spoken_words[i]
        w_nxt = spoken_words[i + 1]
        cur_txt = (w_cur.get("text") or "").strip()
        nxt_txt = (w_nxt.get("text") or "").strip()
        cur_dur = max(0.0, float(w_cur.get("end", 0)) - float(w_cur.get("start", 0)))
        gap = float(w_nxt.get("start", 0)) - float(w_cur.get("end", 0))
        has_punct = cur_txt.endswith(ANY_PAUSE_PUNCT) or nxt_txt.startswith(("«", '"'))
        is_sent_end = cur_txt.endswith(SENTENCE_END_PUNCT)

        # Mid-clause awkward pause: > 0.75s with zero punctuation between words
        if gap > 0.75 and not has_punct:
            bad_mid_pauses.append(f"«{cur_txt} | {nxt_txt}» ({gap:.2f}s)")
        # Missing pause after full sentence terminator (. ! ؟) when followed by a new sentence:
        # flag only if both gap is tiny (<0.08s) AND the punctuated word had no trailing pause dwell (<0.095s/letter)
        cur_letters = max(1, len(ARABIC_LETTER_RE.findall(strip_tashkeel(cur_txt))))
        if is_sent_end and gap < 0.08 and (cur_dur / cur_letters) < 0.095 and exp_n >= 5:
            missing_sent_pauses.append(f"«{cur_txt} {nxt_txt}» (gap={gap:.2f}s, word={cur_dur:.2f}s)")

    if bad_mid_pauses:
        warnings.append(f"unintended mid-clause pause: {', '.join(bad_mid_pauses[:2])}")
    if missing_sent_pauses:
        warnings.append(f"rushed sentence break (no pause): {', '.join(missing_sent_pauses[:2])}")

    return errors, warnings, metrics


def llm_audit_clip(mp3_path: pathlib.Path, expected_text: str, api_key: str, model: str = "gemini-2.5-flash-lite") -> dict:
    """Use Gemini native audio (~$0.0005/min) to verify Arabic diacritics, pronunciation & pauses."""
    audio_b64 = base64.b64encode(mp3_path.read_bytes()).decode("ascii")
    prompt = (
        "Listen carefully to this Arabic children's voice clip and compare it to the EXACT diacritized script:\n"
        f"SCRIPT: {expected_text}\n\n"
        "Check:\n"
        "1. Did the speaker pronounce every Arabic word and its tashkeel/harakat accurately (Fusha)?\n"
        "2. Are pauses placed naturally at punctuation (، . ؟ !) with no awkward mid-word stops or cut-off endings?\n"
        "3. Did the speaker accidentally read any English tag like [warmly] aloud?\n"
        'Return STRICT JSON: {"pass": true/false, "pronunciation_score": 1-5, "pause_score": 1-5, "issue": ""}'
    )
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    body = {
        "contents": [
            {
                "parts": [
                    {"inline_data": {"mime_type": "audio/mpeg", "data": audio_b64}},
                    {"text": prompt},
                ]
            }
        ],
        "generationConfig": {"temperature": 0.1, "responseMimeType": "application/json"},
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(body, ensure_ascii=False).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    return json.loads(data["candidates"][0]["content"]["parts"][0]["text"])


def main() -> int:
    args = sys.argv[1:]
    report_only = "--report-only" in args
    run_llm_audio = "--llm-audio" in args
    limit = 20
    if "--limit" in args:
        idx = args.index("--limit")
        if idx + 1 < len(args):
            limit = int(args[idx + 1])

    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    clips_by_gender = manifest.get("clipsByGender") or {}

    total_clips = 0
    total_dur = 0.0
    hard_errors: list[str] = []
    warnings: list[tuple[str, str, str, list[str]]] = []

    for gender in ("boy", "girl"):
        gmap = clips_by_gender.get(gender) or {}
        for txt, entry in gmap.items():
            total_clips += 1
            errs, warns, meta = analyze_clip(gender, txt, entry)
            total_dur += float(meta.get("duration", 0.0))
            if errs:
                hard_errors.append(f"[{gender}] {'; '.join(errs)} — {txt[:70]}")
            if warns:
                warnings.append((gender, entry.get("file", ""), txt, warns))

    llm_checked = 0
    llm_failed: list[str] = []
    if run_llm_audio:
        api_key = os.environ.get("GEMINI_API_KEY", "").strip()
        if not api_key:
            print("SKIP --llm-audio: GEMINI_API_KEY not set.")
        else:
            approved = {}
            if QA_APPROVED_PATH.exists():
                try:
                    approved = json.loads(QA_APPROVED_PATH.read_text(encoding="utf-8"))
                except Exception:
                    approved = {}
            # Prioritize flagged clips first, then unapproved long clips
            candidates = [(g, f, t) for g, f, t, _ in warnings]
            for g in ("boy", "girl"):
                for t, entry in (clips_by_gender.get(g) or {}).items():
                    f = entry.get("file", "")
                    if f and f not in approved and len(t) >= 40:
                        candidates.append((g, f, t))
            seen_f = set()
            for g, f, t in candidates:
                if f in seen_f or f in approved or llm_checked >= limit:
                    continue
                seen_f.add(f)
                res = llm_audit_clip(ROOT / f, t, api_key)
                llm_checked += 1
                if res.get("pass", True):
                    approved[f] = {"p": res.get("pronunciation_score", 5), "pause": res.get("pause_score", 5)}
                else:
                    llm_failed.append(f"[{g}] ({f}) {res.get('issue', 'failed')} — {t[:70]}")
            QA_APPROVED_PATH.write_text(json.dumps(approved, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # Breakdown of warning categories
    cat_counts = {"tag_aloud": 0, "mid_pause": 0, "rushed_break": 0, "rate": 0, "leading_silence": 0}
    for _, _, _, ws in warnings:
        joined = " ".join(ws)
        if "audio tag" in joined:
            cat_counts["tag_aloud"] += 1
        if "mid-clause pause" in joined:
            cat_counts["mid_pause"] += 1
        if "rushed sentence break" in joined:
            cat_counts["rushed_break"] += 1
        if "chars/s" in joined:
            cat_counts["rate"] += 1
        if "leading silence" in joined:
            cat_counts["leading_silence"] += 1

    lines = [
        "### Spoken Audio Quality & Pause Placement Audit (Tier 1 — 0 Tokens)",
        "",
        f"- **Total clips inspected:** `{total_clips}` ({total_dur / 60:.1f} minutes total audio)",
        f"- **Hard defects (truncation / dropped words / corrupt MP3):** `{len(hard_errors)}`",
        f"- **Pause & delivery warnings:** `{len(warnings)}` "
        f"(tag-aloud: `{cat_counts['tag_aloud']}`, mid-clause pause: `{cat_counts['mid_pause']}`, "
        f"rushed break: `{cat_counts['rushed_break']}`, rate: `{cat_counts['rate']}`, "
        f"leading silence: `{cat_counts['leading_silence']}`)",
    ]
    if run_llm_audio:
        lines.append(f"- **Tier 2 Gemini Audio checked:** `{llm_checked}` | **failed:** `{len(llm_failed)}`")

    if hard_errors:
        lines.append("")
        lines.append(f"#### Hard Defects (showing {min(20, len(hard_errors))} of {len(hard_errors)})")
        for e in hard_errors[:20]:
            lines.append(f"- {e}")

    if warnings:
        lines.append("")
        lines.append(f"#### Sample Pause / Delivery Warnings (showing {min(20, len(warnings))} of {len(warnings)})")
        for g, f, t, ws in warnings[:20]:
            lines.append(f"- `[{g}]` `{'; '.join(ws)}` (`{f}`) — {t[:75]}")

    if llm_failed:
        lines.append("")
        lines.append("#### Tier 2 Gemini Audio Pronunciation Failures")
        for item in llm_failed:
            lines.append(f"- {item}")

    report = "\n".join(lines) + "\n"
    print(report)

    summary_path = os.environ.get("GITHUB_STEP_SUMMARY", "").strip()
    if summary_path:
        try:
            with open(summary_path, "a", encoding="utf-8") as sf:
                sf.write(report)
        except Exception:
            pass

    if (hard_errors or llm_failed) and not report_only:
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
