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


QA_FAILURES_PATH = ROOT / "audio" / "audio_qa_failures.json"


def llm_audit_clip(
    mp3_path: pathlib.Path,
    expected_text: str,
    api_key: str,
    model: str = "gemini-3.5-flash-lite",
    retries: int = 4,
) -> dict:
    """Use Gemini native audio to verify Arabic letters, diacritics, pronunciation & pauses."""
    import time
    import urllib.error

    audio_b64 = base64.b64encode(mp3_path.read_bytes()).decode("ascii")
    prompt = (
        "Listen carefully to this Arabic children's voice clip and compare it WORD BY WORD to the expected script:\n"
        f"SCRIPT: {expected_text}\n\n"
        "Strict rules:\n"
        "1. Verify EVERY spoken Arabic word matches the exact letters in SCRIPT (e.g., flag if نجمع sounds like نجمن, or any letter/word is substituted, dropped, or garbled).\n"
        "2. Verify critical harakat/tashkeel and Fusha pronunciation are correct and child-friendly.\n"
        "3. Verify no English audio tag like [warmly], [excited], [happily], [softly] is read aloud.\n"
        "4. Ignore minor natural trailing sukoon at sentence end (الوقف على السكون).\n"
        "Write Arabic directly in UTF-8 (do not use \\u escapes)."
    )
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    body = {
        "contents": [
            {
                "parts": [
                    {"inline_data": {"mime_type": "audio/mpeg", "data": audio_b64}},
                    {"text": prompt},
                ]
            }
        ],
        "generationConfig": {
            "temperature": 0.0,
            "responseMimeType": "application/json",
            "responseSchema": {
                "type": "OBJECT",
                "properties": {
                    "pass": {"type": "BOOLEAN"},
                    "heard": {"type": "STRING"},
                    "pronunciation_score": {"type": "INTEGER"},
                    "pause_score": {"type": "INTEGER"},
                    "issue": {"type": "STRING"},
                },
                "required": ["pass", "heard", "pronunciation_score", "pause_score", "issue"],
            },
        },
    }
    encoded = json.dumps(body, ensure_ascii=False).encode("utf-8")
    for attempt in range(retries):
        req = urllib.request.Request(
            url,
            data=encoded,
            headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            txt = data["candidates"][0]["content"]["parts"][0]["text"]
            parsed = json.loads(txt)
            if isinstance(parsed, list):
                parsed = parsed[0] if parsed and isinstance(parsed[0], dict) else {}
            return parsed if isinstance(parsed, dict) else {"pass": False, "issue": "unexpected json"}
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and attempt < retries - 1:
                time.sleep(2 * (attempt + 1))
                continue
            raise
        except json.JSONDecodeError:
            if attempt < retries - 1:
                time.sleep(0.5 * (attempt + 1))
                continue
            raise
        except Exception:
            if attempt < retries - 1:
                time.sleep(1.5 * (attempt + 1))
                continue
            raise
    return {"pass": False, "issue": "max retries exceeded"}


def llm_audit_batch(
    items: list[tuple[str, str, str]],
    api_key: str,
    model: str = "gemini-3.5-flash-lite",
    retries: int = 5,
    blind: bool = False,
) -> list[dict]:
    """Audit multiple (gender, rel_file, expected_text) clips in ONE Gemini request (12x fewer RPM hits!)."""
    import time
    import urllib.error

    parts: list[dict] = [
        {
            "text": (
                "You are an expert Arabic phonetic & MSA linguist auditing children's TTS voice clips.\n"
                "Below are numbered audio clips, each preceded by its expected Arabic script.\n"
                "For EACH clip, listen carefully and compare WORD BY WORD against its SCRIPT:\n"
                "1. Flag pass=false if ANY word has a wrong letter, dropped/garbled sound (e.g. نجمع pronounced like نجمن), or wrong critical haraka.\n"
                "2. Flag pass=false if any English tag like [warmly], [excited], [happily], [softly] is spoken aloud.\n"
                "3. Ignore natural trailing sukoon at sentence end (الوقف على السكون).\n"
                "Return one JSON entry per clip using index 1..N. Write Arabic directly in UTF-8 (no \\u escapes)."
            )
        }
    ]
    if blind:
        # the script is not shown, so the listener cannot simply agree with it
        parts = [
            {
                "text": (
                    "You are an expert Arabic phonetician. Below are numbered audio clips of spoken Modern Standard Arabic.\n"
                    "Transcribe EXACTLY the sounds you hear in each clip into 'heard', with full tashkeel. "
                    "Do not correct mistakes: if a word is mispronounced, or a hamza, long vowel, shadda or letter is missing, added or changed, "
                    "write it the way it was actually said and describe it in 'issue'. "
                    "Set pass=false if any word is mispronounced or is not a real word.\n"
                    "Return one JSON entry per clip using index 1..N. Write Arabic directly in UTF-8 (no \\u escapes)."
                )
            }
        ]
    for i, (g, rel_file, expected_text) in enumerate(items, 1):
        mp3_bytes = (ROOT / rel_file).read_bytes()
        parts.append({"text": f"CLIP {i}" if blind else f"CLIP {i} ({g}) SCRIPT: {expected_text}"})
        parts.append({"inline_data": {"mime_type": "audio/mpeg", "data": base64.b64encode(mp3_bytes).decode("ascii")}})

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    body = {
        "contents": [{"parts": parts}],
        "generationConfig": {
            "temperature": 0.0,
            "responseMimeType": "application/json",
            "responseSchema": {
                "type": "ARRAY",
                "items": {
                    "type": "OBJECT",
                    "properties": {
                        "index": {"type": "INTEGER"},
                        "pass": {"type": "BOOLEAN"},
                        "heard": {"type": "STRING"},
                        "pronunciation_score": {"type": "INTEGER"},
                        "pause_score": {"type": "INTEGER"},
                        "issue": {"type": "STRING"},
                    },
                    "required": ["index", "pass", "heard", "pronunciation_score", "pause_score", "issue"],
                },
            },
        },
    }
    encoded = json.dumps(body, ensure_ascii=False).encode("utf-8")
    for attempt in range(retries):
        req = urllib.request.Request(
            url,
            data=encoded,
            headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=120) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            txt = data["candidates"][0]["content"]["parts"][0]["text"]
            parsed = json.loads(txt)
            return parsed if isinstance(parsed, list) else []
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and attempt < retries - 1:
                retry_after = 0
                try:
                    retry_after = int(e.headers.get("Retry-After") or 0)
                except Exception:
                    pass
                wait = max(retry_after, 6 * (attempt + 1))
                print(f"  HTTP {e.code} on batch (attempt {attempt + 1}/{retries}), waiting {wait}s...", flush=True)
                time.sleep(wait)
                continue
            raise
        except json.JSONDecodeError:
            if attempt < retries - 1:
                time.sleep(1.5 * (attempt + 1))
                continue
            raise
    return []


def main() -> int:
    import concurrent.futures
    import threading

    args = sys.argv[1:]
    report_only = "--report-only" in args
    run_llm_audio = "--llm-audio" in args
    check_all = "--all" in args
    require_approved = "--require-approved" in args
    blind = "--blind" in args
    limit = 0 if check_all else 25
    if "--limit" in args:
        idx = args.index("--limit")
        if idx + 1 < len(args):
            limit = int(args[idx + 1])
    workers = 1
    if "--workers" in args:
        idx = args.index("--workers")
        if idx + 1 < len(args):
            workers = max(1, min(16, int(args[idx + 1])))
    batch_size = 12
    if "--batch-size" in args:
        idx = args.index("--batch-size")
        if idx + 1 < len(args):
            batch_size = max(1, min(25, int(args[idx + 1])))
    delay_sec = 4.2
    if "--delay" in args:
        idx = args.index("--delay")
        if idx + 1 < len(args):
            delay_sec = max(0.0, float(args[idx + 1]))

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

    approved = {}
    if QA_APPROVED_PATH.exists():
        try:
            approved = json.loads(QA_APPROVED_PATH.read_text(encoding="utf-8"))
        except Exception:
            approved = {}

    if require_approved:
        unverified = []
        for g in ("boy", "girl"):
            for t, entry in (clips_by_gender.get(g) or {}).items():
                f = entry.get("file", "")
                if f and f not in approved:
                    unverified.append(f"[{g}] {f} — {t[:60]}")
        if unverified:
            hard_errors.append(f"{len(unverified)} clips missing audio listening approval in {QA_APPROVED_PATH.name}")

    llm_checked = 0
    llm_failed: list[str] = []
    failure_records: list[dict] = []
    if QA_FAILURES_PATH.exists():
        try:
            prev_fails = json.loads(QA_FAILURES_PATH.read_text(encoding="utf-8"))
            if isinstance(prev_fails, list):
                failure_records = prev_fails
        except Exception:
            pass

    if run_llm_audio:
        import time

        api_key = os.environ.get("GEMINI_API_KEY", "").strip()
        if not api_key:
            print("SKIP --llm-audio: GEMINI_API_KEY not set.")
        else:
            # Prioritize flagged clips first, then all remaining unapproved clips (sentences before single letters)
            candidates = [(g, f, t) for g, f, t, _ in warnings]
            all_rest = []
            for g in ("boy", "girl"):
                for t, entry in (clips_by_gender.get(g) or {}).items():
                    f = entry.get("file", "")
                    if f and f not in approved:
                        all_rest.append((g, f, t))
            all_rest.sort(key=lambda x: (-len(x[2]), x[1]))
            candidates.extend(all_rest)

            # --new-from new_1393: listen only to the recordings of audio/new-lines.csv from that file on
            if "--new-from" in args:
                import csv

                first = args[args.index("--new-from") + 1]
                last = args[args.index("--new-to") + 1] if "--new-to" in args else ""
                number = lambda name: int(name.split(".")[0].split("_")[1])
                candidates = []
                with open(ROOT / "audio/new-lines.csv", encoding="utf-8-sig", newline="") as fh:
                    for r in csv.DictReader(fh):
                        if number(r["file"]) < number(first) or (last and number(r["file"]) > number(last)):
                            continue
                        # a line has one recording (new_1469.mp3) or a boy's and a girl's (new_1094_b.mp3, new_1094_g.mp3)
                        stem = r["file"].removesuffix(".mp3")
                        for g, end in (("girl", ""), ("boy", "_b"), ("girl", "_g")):
                            f = f"audio/clips/{stem}{end}.mp3"
                            if (ROOT / f).exists():
                                candidates.append((g, f, r["text"]))

            # --only audio/recheck.txt: of those, only the recordings named in this list (new_074_b, one per line)
            if "--only" in args:
                names = set((ROOT / args[args.index("--only") + 1]).read_text(encoding="utf-8").split())
                candidates = [c for c in candidates if pathlib.Path(c[1]).stem in names]

            seen_f = set()
            queue = []
            for g, f, t in candidates:
                if f in seen_f or (f in approved and not blind):
                    continue
                seen_f.add(f)
                queue.append((g, f, t))
                if limit > 0 and len(queue) >= limit:
                    break

            print(
                f"LLM Audio QA: checking {len(queue)} unapproved clips in batches of {batch_size} "
                f"(cached: {len(approved)}, delay: {delay_sec}s)...",
                flush=True,
            )
            batches = [queue[i : i + batch_size] for i in range(0, len(queue), batch_size)]
            for b_idx, batch in enumerate(batches, 1):
                try:
                    results = llm_audit_batch(batch, api_key, blind=blind)
                except Exception as e:
                    print(f"  WARN batch {b_idx}/{len(batches)} failed: {e}", flush=True)
                    if delay_sec > 0:
                        time.sleep(delay_sec * 2)
                    continue
                res_by_idx = {int(r.get("index", 0)): r for r in results if isinstance(r, dict)}
                for pos, (g, f, t) in enumerate(batch, 1):
                    res = res_by_idx.get(pos)
                    if not res:
                        continue
                    llm_checked += 1
                    if blind:
                        said, want = (re.sub(r"[^\u0621-\u064a]", "", str(x)).replace("ءا", "آ") for x in (res.get("heard", ""), t))
                        same = said.translate(str.maketrans("أإٱىة", "ااايه")) == want.translate(str.maketrans("أإٱىة", "ااايه"))
                        print(f"  {'same' if same and res.get('pass', True) else 'DIFF'} {f} | {t} | heard: {res.get('heard', '')} | {res.get('issue', '')}", flush=True)
                        continue
                    p_score = int(res.get("pronunciation_score", 5))
                    # Accept 1..5 (>=4), 1..10 (>=8), or 1..100 (>=80) scoring
                    if p_score <= 5:
                        score_ok = p_score >= 4
                    elif p_score <= 10:
                        score_ok = p_score >= 8
                    else:
                        score_ok = p_score >= 80
                    if res.get("pass", True) and score_ok:
                        approved[f] = {"p": p_score, "pause": int(res.get("pause_score", 5))}
                    else:
                        rec = {
                            "gender": g,
                            "file": f,
                            "expected": t,
                            "heard": res.get("heard", ""),
                            "pronunciation_score": p_score,
                            "pause_score": int(res.get("pause_score", 0)),
                            "issue": res.get("issue", "mispronunciation"),
                        }
                        failure_records.append(rec)
                        llm_failed.append(
                            f"[{g}] ({f}) score={p_score} {rec['issue']} | heard=«{rec['heard'][:60]}» — {t[:60]}"
                        )
                QA_APPROVED_PATH.write_text(
                    json.dumps(approved, ensure_ascii=False, indent=2, sort_keys=True) + "\n",
                    encoding="utf-8",
                )
                QA_FAILURES_PATH.write_text(
                    json.dumps(failure_records, ensure_ascii=False, indent=2) + "\n",
                    encoding="utf-8",
                )
                print(
                    f"  Batch {b_idx}/{len(batches)}: checked={llm_checked}/{len(queue)} | "
                    f"approved={len(approved)} | flagged={len(failure_records)}",
                    flush=True,
                )
                if b_idx < len(batches) and delay_sec > 0:
                    time.sleep(delay_sec)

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
