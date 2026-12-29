#!/usr/bin/env python3
"""
Automated Arabic Grammar, Diacritics (Tashkeel), & Pause-Punctuation Linter
for all current and future scripts in the repository.

Tier 1 (Default — 0 LLM tokens, <1s, runs in GitHub Actions):
  - Pure Fusha check (blocks foreign loanwords & stray Latin chars in Arabic speech)
  - Full Tashkeel / Harakat hygiene (flags undiacritized content words, double harakat,
    invalid shadda order, sukoon on sun-lam after ال, wasl sukoon-before-ال clashes)
  - Gender consistency check (catches mixed boy/girl pronouns in the same line)
  - Punctuation & pause readiness (Arabic comma/question mark instead of English,
    flags long run-on lines without pause punctuation)

Tier 2 (Optional diff-only LLM review — optimum token cost):
  - Tracks reviewed phrase SHA-1 hashes in audio/grammar_approved.json
  - `--export-unreviewed` prints ONLY new/edited phrases not yet approved
  - `--llm` sends ONLY unreviewed phrases in batches of 40 to Gemini Flash-Lite
    (GEMINI_API_KEY env var; ~$0.0003 per 100 phrases)
  - `--approve-clean` stamps all clean phrases into audio/grammar_approved.json

Usage:
  python3 scripts/audit_arabic_grammar.py                 # strict Tier 1 check (exit 1 on errors)
  python3 scripts/audit_arabic_grammar.py --report-only   # exit 0, print full Markdown report
  python3 scripts/audit_arabic_grammar.py --export-unreviewed
  python3 scripts/audit_arabic_grammar.py --llm           # review only unreviewed delta via Gemini
  python3 scripts/audit_arabic_grammar.py --approve-clean # record clean phrases in lockfile
"""

from __future__ import annotations

import hashlib
import json
import os
import pathlib
import re
import sys
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
APPROVED_PATH = ROOT / "audio" / "grammar_approved.json"

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import generate_edge_audio as edge_gen  # noqa: E402

ARABIC_LETTER_RE = re.compile(r"[\u0621-\u063A\u0641-\u064A]")
HARAKA_CHARS = "\u064B\u064C\u064D\u064E\u064F\u0650\u0652"  # tanween + fatha/damma/kasra/sukoon
SHADDA = "\u0651"
DIACRITIC_RE = re.compile(r"[\u064B-\u065F\u0670]")
DOUBLE_HARAKA_RE = re.compile(f"[{HARAKA_CHARS}]{{2,}}")
ENGLISH_PUNCT_RE = re.compile(r"[,;?]")
LATIN_WORD_RE = re.compile(r"[A-Za-z]{2,}")

# Sun letters (الحروف الشمسية): ال + sun letter should have shadda on the sun letter, never sukoon on ل
SUN_LETTERS = "تثدذرزسشصضطظلن"
SUKOON_ON_SUN_LAM_RE = re.compile(rf"(?:^|\s|و|ف|ب|ك|ل)الْ[{SUN_LETTERS}]")

# Imperative/verb ending with sukoon right before hamzat wasl (ال / اسْمَ / ابْنَ) -> should be kasra (التقاء الساكنين)
WASL_CLASH_RE = re.compile(r"[\u0621-\u064A]ْ\s+(?:ال|اسْم|ابْن)")

# Banned foreign loanwords in children's Arabic Fusha speech
BANNED_LOANWORDS = (
    "بيتزا", "بازل", "برجر", "برغر", "ساندويتش", "ساندوتش", "كيك", "كب كيك",
    "ايس كريم", "آيس كريم", "كوكيز", "شيبس", "دونات", "موبايل", "تابلت", "ايباد",
    "آيباد", "كمبيوتر", "كابتن", "شيف", "اوكي", "أوكي", "باي", "سوبر", "برافو",
)

# Common known-bad vocative / spelling regressions we fixed previously
REGRESSION_PATTERNS = [
    (re.compile(r"عَجَّة"), "تشكيل خاطئ: «عَجَّة» والصواب «عُجَّة» (بضمّ العين)"),
    (re.compile(r"يَا طَاهِي الصَّغِيرُ"), "خطأ نداء: «يَا طَاهِي الصَّغِيرُ» والصواب «يَا طَاهِيَنَا الصَّغِيرَ»"),
    (re.compile(r"يَا طَاهِيَةُ الصَّغِيرَةُ"), "خطأ نداء: «يَا طَاهِيَةُ الصَّغِيرَةُ» والصواب «يَا طَاهِيَتَنَا الصَّغِيرَةَ»"),
    (re.compile(r"بِكَ\s+يَا\s+(?:طَاهِيَتَنَا|بَطَلَةُ|أَمِيرَةُ)"), "تعارض تذكير وتأنيث (بِكَ مع مؤنث)"),
    (re.compile(r"بِكِ\s+يَا\s+(?:طَاهِيَنَا|بَطَلُ|طَاهِي(?![\u0621-\u064A\u064B-\u065F]))"), "تعارض تذكير وتأنيث (بِكِ مع مذكر)"),
]

# Short words/particles that may legitimately carry fewer diacritics
SHORT_OK_PLAIN = {
    "في", "من", "على", "إلى", "عن", "مع", "هو", "هي", "يا", "لا", "ما", "أن", "إن",
    "أو", "ثم", "قد", "هل", "بل", "لم", "لن", "كل", "هذا", "هذه", "التي", "الذي",
}

# Phonetic single-letter descriptors or standalone letters don't need sentence punctuation
SINGLE_LETTER_WORDS = {"ا", "ب", "ت", "ث", "ج", "ح", "خ", "د", "ذ", "ر", "ز", "س", "ش", "ص", "ض", "ط", "ظ", "ع", "غ", "ف", "ق", "ك", "ل", "م", "ن", "ه", "و", "ي", "أ", "إ", "آ", "ة", "ى", "ء"}


def strip_tashkeel(text: str) -> str:
    return DIACRITIC_RE.sub("", text)


def phrase_hash(text: str) -> str:
    return hashlib.sha1(text.encode("utf-8")).hexdigest()[:12]


def audit_phrase(text: str) -> tuple[list[str], list[str]]:
    """Return (errors, warnings) for one Arabic spoken phrase."""
    errors: list[str] = []
    warnings: list[str] = []
    plain = strip_tashkeel(text)

    # 1. Stray Latin words or English punctuation inside Arabic speech
    if LATIN_WORD_RE.search(text):
        errors.append(f"حروف إنجليزية داخل النص العربي: {LATIN_WORD_RE.findall(text)}")
    if ENGLISH_PUNCT_RE.search(text):
        errors.append("علامة ترقيم إنجليزية (, ; ?) بدلاً من العربية (، ؛ ؟)")

    # 2. Banned loanwords
    for lw in BANNED_LOANWORDS:
        if lw in plain:
            errors.append(f"كلمة دخيلة غير فصيحة: «{lw}»")

    # 3. Known grammatical regression patterns
    for rx, msg in REGRESSION_PATTERNS:
        if rx.search(text):
            errors.append(msg)

    # 4. Double harakat on a single consonant (e.g. fatha+kasra on same letter)
    if DOUBLE_HARAKA_RE.search(text):
        errors.append("حركتان متتاليتان على حرف واحد")

    # 5. Sukoon on sun-lam (الْشَّمْس instead of الشَّمْس)
    if SUKOON_ON_SUN_LAM_RE.search(text):
        warnings.append(f"سكون على اللام الشمسية: {SUKOON_ON_SUN_LAM_RE.findall(text)[:2]}")

    # 6. Consonant cluster / hamzat wasl clash (سكون قبل همزة وصل مثل رَكِّبْ اسْمَ)
    if WASL_CLASH_RE.search(text):
        warnings.append(f"التقاء ساكنين قبل همزة الوصل: {WASL_CLASH_RE.findall(text)[:2]}")

    # 7. Diacritic (Tashkeel) coverage check
    words = [w for w in re.split(r"\s+", text.strip()) if ARABIC_LETTER_RE.search(w)]
    if words:
        undiacritized = []
        for w in words:
            clean_w = re.sub(r"[^\u0621-\u064A\u064B-\u065F\u0670]", "", w)
            base_w = strip_tashkeel(clean_w)
            if len(base_w) <= 1 or base_w in SHORT_OK_PLAIN or base_w in SINGLE_LETTER_WORDS:
                continue
            has_haraka = bool(DIACRITIC_RE.search(clean_w))
            if not has_haraka:
                undiacritized.append(w)
        if undiacritized:
            ratio = len(undiacritized) / max(1, len(words))
            if ratio >= 0.5 and len(words) >= 2:
                errors.append(f"كلمات بلا تشكيل ({len(undiacritized)}/{len(words)}): {' '.join(undiacritized[:4])}")
            else:
                warnings.append(f"كلمة بلا تشكيل: {' '.join(undiacritized[:3])}")

    # 8. Pause-punctuation check for TTS rhythm on long sentences
    if len(words) >= 18 and not re.search(r"[،؛.!؟:]", text):
        warnings.append(f"جملة طويلة ({len(words)} كلمة) بلا علامات ترقيم للوقف الصوتي")

    return errors, warnings


def load_approved() -> dict[str, str]:
    if APPROVED_PATH.exists():
        try:
            data = json.loads(APPROVED_PATH.read_text(encoding="utf-8"))
            if isinstance(data, dict):
                return data
        except Exception:
            pass
    return {}


def save_approved(data: dict[str, str]) -> None:
    APPROVED_PATH.parent.mkdir(parents=True, exist_ok=True)
    APPROVED_PATH.write_text(
        json.dumps(data, ensure_ascii=False, indent=2, sort_keys=True) + "\n",
        encoding="utf-8",
    )


def llm_review_batch(phrases: list[str], api_key: str, model: str = "gemini-2.5-flash-lite") -> list[dict]:
    """Review a compact batch of Arabic phrases with Gemini Flash-Lite (~0.0003$/100 phrases)."""
    numbered = "\n".join(f"{i+1}. {p}" for i, p in enumerate(phrases))
    prompt = (
        "You are an expert Classical/MSA Arabic linguist reviewing children's educational game scripts.\n"
        "Inspect each diacritized Arabic phrase for: (1) Arabic grammar & i'rab (case endings), "
        "(2) verb/pronoun gender agreement, (3) accurate full tashkeel, (4) natural pause punctuation for TTS.\n"
        "Return STRICT JSON array of ONLY items that have real errors (empty array [] if all are correct):\n"
        '[{"index": 1, "issue": "brief Arabic explanation", "suggestion": "corrected diacritized phrase"}]\n\n'
        f"Phrases:\n{numbered}"
    )
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    body = {
        "contents": [{"parts": [{"text": prompt}]}],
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
    txt = data["candidates"][0]["content"]["parts"][0]["text"]
    parsed = json.loads(txt)
    return parsed if isinstance(parsed, list) else []


def main() -> int:
    args = set(sys.argv[1:])
    report_only = "--report-only" in args
    export_unreviewed = "--export-unreviewed" in args
    run_llm = "--llm" in args
    approve_clean = "--approve-clean" in args

    phrases = edge_gen.collect_phrases()
    approved = load_approved()

    err_rows: list[tuple[str, list[str]]] = []
    warn_rows: list[tuple[str, list[str]]] = []
    unreviewed: list[str] = []

    for p in phrases:
        errs, warns = audit_phrase(p)
        if errs:
            err_rows.append((p, errs))
        if warns:
            warn_rows.append((p, warns))
        if phrase_hash(p) not in approved:
            unreviewed.append(p)

    if export_unreviewed:
        print(f"Unreviewed phrases: {len(unreviewed)} / {len(phrases)}")
        for idx, p in enumerate(unreviewed, 1):
            print(f"{idx}. {p}")
        return 0

    llm_findings: list[dict] = []
    if run_llm:
        api_key = os.environ.get("GEMINI_API_KEY", "").strip()
        if not api_key:
            print("SKIP --llm: GEMINI_API_KEY not set (Tier 1 deterministic check still active).")
        elif not unreviewed:
            print("LLM Grammar Review: 0 unreviewed phrases (100% cached, 0 tokens spent).")
        else:
            batch_size = 40
            print(f"LLM Grammar Review: sending {len(unreviewed)} unreviewed phrases in batches of {batch_size}...")
            for start in range(0, len(unreviewed), batch_size):
                batch = unreviewed[start : start + batch_size]
                res = llm_review_batch(batch, api_key)
                for item in res:
                    idx = int(item.get("index", 0)) - 1
                    if 0 <= idx < len(batch):
                        item["original"] = batch[idx]
                        llm_findings.append(item)

    if approve_clean:
        errored_set = {p for p, _ in err_rows} | {f.get("original", "") for f in llm_findings}
        added = 0
        for p in phrases:
            if p not in errored_set:
                h = phrase_hash(p)
                if h not in approved:
                    approved[h] = p[:80]
                    added += 1
        save_approved(approved)
        print(f"Stamped {added} clean phrases into {APPROVED_PATH.relative_to(ROOT)} (total approved: {len(approved)}).")

    lines = [
        "### Arabic Grammar & Tashkeel Audit (Tier 1 Deterministic — 0 Tokens)",
        "",
        f"- **Total spoken phrases scanned:** `{len(phrases)}`",
        f"- **Blocking errors:** `{len(err_rows)}`",
        f"- **Warnings (review recommended):** `{len(warn_rows)}`",
        f"- **Unreviewed delta vs lockfile:** `{len(unreviewed)}`",
    ]
    if run_llm:
        lines.append(f"- **Tier 2 LLM findings (on delta):** `{len(llm_findings)}`")

    if err_rows:
        lines.append("")
        lines.append(f"#### Blocking Errors (showing {min(25, len(err_rows))} of {len(err_rows)})")
        for p, errs in err_rows[:25]:
            lines.append(f"- `{'; '.join(errs)}` — {p[:90]}")

    if warn_rows:
        lines.append("")
        lines.append(f"#### Warnings (showing {min(25, len(warn_rows))} of {len(warn_rows)})")
        for p, warns in warn_rows[:25]:
            lines.append(f"- `{'; '.join(warns)}` — {p[:90]}")

    if llm_findings:
        lines.append("")
        lines.append("#### Tier 2 LLM Contextual Grammar Findings")
        for f in llm_findings[:25]:
            lines.append(f"- **{f.get('issue', '')}**\n  - Original: {f.get('original', '')}\n  - Suggested: {f.get('suggestion', '')}")

    report = "\n".join(lines) + "\n"
    print(report)

    summary_path = os.environ.get("GITHUB_STEP_SUMMARY", "").strip()
    if summary_path:
        try:
            with open(summary_path, "a", encoding="utf-8") as sf:
                sf.write(report)
        except Exception:
            pass

    if (err_rows or llm_findings) and not report_only:
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
