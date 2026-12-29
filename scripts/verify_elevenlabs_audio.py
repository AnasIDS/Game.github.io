#!/usr/bin/env python3
"""
Verify that every single spoken Arabic phrase in the game is covered by
verified multi-voice ElevenLabs MP3 clips in audio/manifest.json and on disk.

Usage:
  python3 scripts/verify_elevenlabs_audio.py                # strict mode (exit 1 on any gap)
  python3 scripts/verify_elevenlabs_audio.py --report-only  # always exit 0, print Markdown report
"""

from __future__ import annotations

import json
import os
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
MANIFEST_PATH = ROOT / "audio" / "manifest.json"

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import generate_edge_audio as edge_gen  # noqa: E402
import generate_elevenlabs_audio as el_gen  # noqa: E402

ARABIC_RE = re.compile(r"[\u0600-\u06FF]")
SPEAK_CALL_RE = re.compile(r"\bspeakArabic\s*\(")
QUOTED_RE = re.compile(r"""(['"])((?:\\.|(?!\1).)*?)\1""")

TIER_LABELS = {
    0: "Tier 0: Gender-Switch & UI",
    1: "Tier 1: Cooking",
    2: "Tier 2: Story Narrations",
    3: "Tier 3: Long Prompts (>=24)",
    4: "Tier 4: Keywords & Phonetics (<24)",
}


def extract_speak_call_arg(text: str, open_paren_idx: int) -> str:
    """Return balanced argument text inside speakArabic(...)."""
    depth = 0
    in_quote: str | None = None
    i = open_paren_idx
    end = min(len(text), open_paren_idx + 1200)
    while i < end:
        ch = text[i]
        if in_quote:
            if ch == "\\":
                i += 2
                continue
            if ch == in_quote:
                in_quote = None
        else:
            if ch in ("'", '"', "`"):
                in_quote = ch
            elif ch == "(":
                depth += 1
            elif ch == ")":
                depth -= 1
                if depth == 0:
                    return text[open_paren_idx + 1 : i]
        i += 1
    return ""


def find_direct_speak_literals(html_path: pathlib.Path) -> list[tuple[int, str]]:
    """
    Find direct Arabic string literals passed as the first argument to speakArabic(...)
    (including both branches of a simple ternary like `cond ? '...' : '...'`).
    Skips dynamic concatenations and template strings containing `${...}`.
    """
    src = html_path.read_text(encoding="utf-8")
    hits: list[tuple[int, str]] = []
    seen: set[str] = set()
    for m in SPEAK_CALL_RE.finditer(src):
        open_idx = m.end() - 1
        arg_str = extract_speak_call_arg(src, open_idx)
        if not arg_str:
            continue
        # Extract only first top-level argument before any comma outside quotes/parens
        first_arg_chars = []
        depth = 0
        in_q: str | None = None
        j = 0
        while j < len(arg_str):
            c = arg_str[j]
            if in_q:
                first_arg_chars.append(c)
                if c == "\\" and j + 1 < len(arg_str):
                    first_arg_chars.append(arg_str[j + 1])
                    j += 2
                    continue
                if c == in_q:
                    in_q = None
            else:
                if c in ("'", '"', "`"):
                    in_q = c
                    first_arg_chars.append(c)
                elif c == "(":
                    depth += 1
                    first_arg_chars.append(c)
                elif c == ")":
                    depth -= 1
                    first_arg_chars.append(c)
                elif c == "," and depth == 0:
                    break
                else:
                    first_arg_chars.append(c)
            j += 1
        first_arg = "".join(first_arg_chars).strip()
        if not first_arg:
            continue
        # Skip string concatenation or template literals
        if "`" in first_arg or "+" in first_arg:
            continue
        # Accept pure literal or simple ternary of literals
        stripped_expr = QUOTED_RE.sub("__STR__", first_arg)
        is_direct = stripped_expr == "__STR__" or (
            "?" in stripped_expr
            and ":" in stripped_expr
            and stripped_expr.count("__STR__") >= 2
        )
        if not is_direct:
            continue
        line_no = src.count("\n", 0, m.start()) + 1
        for qm in QUOTED_RE.finditer(first_arg):
            val = qm.group(2).replace("\\'", "'").replace('\\"', '"')
            val = edge_gen.norm_text(val)
            if val and ARABIC_RE.search(val) and val not in seen:
                seen.add(val)
                hits.append((line_no, val))
    return hits


def main() -> int:
    report_only = "--report-only" in sys.argv[1:]

    all_phrases = edge_gen.collect_phrases()
    all_phrases_set = set(all_phrases)
    ui_priority_set = set(edge_gen.collect_ui_priority_phrases())
    cooking_set = set(edge_gen.collect_cooking_phrases())
    story_set = set(el_gen.collect_story_texts_only())

    def tier_of(txt: str) -> int:
        if txt in ui_priority_set:
            return 0
        if txt in cooking_set:
            return 1
        if txt in story_set:
            return 2
        if len(txt) >= 24:
            return 3
        return 4

    # 1. Audit direct Arabic speakArabic(...) literals in index.html, cooking.html, and town.html
    uncollected_literals: list[tuple[str, int, str]] = []
    for fname in ("index.html", "cooking.html", "town.html"):
        fpath = ROOT / fname
        if not fpath.exists():
            continue
        for line_no, lit in find_direct_speak_literals(fpath):
            if lit not in all_phrases_set:
                uncollected_literals.append((fname, line_no, lit))

    # 2. Load manifest
    manifest = {}
    if MANIFEST_PATH.exists():
        manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    clips_by_gender = manifest.get("clipsByGender") or {}
    base_clips = manifest.get("clips") or {}

    allowed_voices = {
        g: {meta["id"] for meta in el_gen.VOICE_CAST[g].values()}
        for g in ("boy", "girl")
    }

    # 3. Verify every phrase x applicable gender
    stats = {
        t: {
            "boy_ok": 0,
            "boy_total": 0,
            "girl_ok": 0,
            "girl_total": 0,
            "missing_chars": 0,
        }
        for t in sorted(TIER_LABELS)
    }
    issues: list[str] = []
    total_ok = 0
    total_expected = 0
    total_missing_chars = 0

    for txt in sorted(all_phrases, key=lambda s: (tier_of(s), -len(s), s)):
        t_idx = tier_of(txt)
        for gender in ("girl", "boy"):
            if not el_gen.phrase_matches_gender(txt, gender, story_set):
                continue
            total_expected += 1
            stats[t_idx][f"{gender}_total"] += 1
            entry = (clips_by_gender.get(gender) or {}).get(txt)
            reason = ""
            if not entry:
                reason = "missing in clipsByGender"
            elif entry.get("engine") != "elevenlabs":
                reason = f"engine={entry.get('engine')!r}"
            elif entry.get("voice") not in allowed_voices[gender]:
                reason = f"voice={entry.get('voice')!r} not in {gender} cast"
            else:
                rel = entry.get("file") or ""
                mp3 = ROOT / rel
                if not rel or not mp3.exists():
                    reason = f"file missing: {rel}"
                elif mp3.stat().st_size <= 200:
                    reason = f"file too small ({mp3.stat().st_size}B): {rel}"

            if not reason:
                total_ok += 1
                stats[t_idx][f"{gender}_ok"] += 1
            else:
                _, _, _, tagged_txt, _, _ = el_gen.classify_voice_and_expression(txt, gender)
                chars = len(tagged_txt)
                stats[t_idx]["missing_chars"] += chars
                total_missing_chars += chars
                issues.append(f"[{gender} | T{t_idx}] {reason} — {txt[:80]}")

    all_allowed_voices = allowed_voices["boy"] | allowed_voices["girl"]
    base_issues: list[str] = []
    for txt, entry in base_clips.items():
        if not isinstance(entry, dict) or entry.get("engine") != "elevenlabs":
            base_issues.append(f"[base] engine={entry.get('engine') if isinstance(entry, dict) else None!r} — {txt[:80]}")
        elif entry.get("voice") not in all_allowed_voices:
            base_issues.append(f"[base] legacy/unknown voice={entry.get('voice')!r} — {txt[:80]}")

    base_el = len(base_clips) - len(base_issues)
    base_other = len(base_issues)

    pct = (100.0 * total_ok / total_expected) if total_expected else 0.0
    lines = [
        "### ElevenLabs Audio Coverage Report",
        "",
        f"- **Overall coverage:** `{total_ok}/{total_expected}` ({pct:.1f}%)",
        f"- **Missing/invalid entries:** `{len(issues)}` (`{total_missing_chars}` chars incl. audio tags)",
        f"- **Uncollected direct `speakArabic(...)` literals:** `{len(uncollected_literals)}`",
        f"- **Base `clips` map:** `{base_el}` verified multi-voice ElevenLabs / `{base_other}` legacy/non-ElevenLabs (total `{len(base_clips)}`)",
        "",
        "| Tier | Boy Covered | Girl Covered | Remaining Chars |",
        "| --- | ---: | ---: | ---: |",
    ]
    for t_idx in sorted(TIER_LABELS):
        s = stats[t_idx]
        lines.append(
            f"| {TIER_LABELS[t_idx]} | {s['boy_ok']}/{s['boy_total']} | "
            f"{s['girl_ok']}/{s['girl_total']} | {s['missing_chars']} |"
        )

    if uncollected_literals:
        lines.append("")
        lines.append("#### Uncollected Direct `speakArabic(...)` Literals")
        for fname, line_no, lit in uncollected_literals[:20]:
            lines.append(f"- `{fname}:{line_no}` — {lit}")

    if base_issues:
        lines.append("")
        lines.append(f"#### Legacy / Non-ElevenLabs Base Clips (showing {min(20, len(base_issues))} of {len(base_issues)})")
        for item in base_issues[:20]:
            lines.append(f"- {item}")

    if issues:
        lines.append("")
        lines.append(f"#### Sample Missing / Invalid Entries (showing {min(20, len(issues))} of {len(issues)})")
        for item in issues[:20]:
            lines.append(f"- {item}")

    report = "\n".join(lines) + "\n"
    print(report)

    summary_path = os.environ.get("GITHUB_STEP_SUMMARY", "").strip()
    if summary_path:
        try:
            with open(summary_path, "a", encoding="utf-8") as sf:
                sf.write(report)
        except Exception as e:
            print(f"WARNING: could not append to GITHUB_STEP_SUMMARY: {e}")

    has_gap = bool(uncollected_literals or issues or base_issues)
    if has_gap and not report_only:
        print(
            f"FAILED: {len(issues)} missing/invalid clip entries ({total_missing_chars} chars), "
            f"{len(base_issues)} legacy base clips, "
            f"and {len(uncollected_literals)} uncollected speakArabic literals."
        )
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
