#!/usr/bin/env python3
"""
Automated Arabic Grammar, Diacritics (Tashkeel), & Pause-Punctuation Linter
for all current and future scripts in the repository.

Tier 1 (Default — 0 LLM tokens, <1s, runs in GitHub Actions):
  - Pure Fusha check (blocks foreign loanwords & stray Latin chars in Arabic speech)
  - Full Tashkeel / Harakat hygiene (flags undiacritized content words, double harakat,
    sukoon on sun-lam after ال, wasl sukoon-before-ال clashes)
  - Deterministic i'rab rules (prepositions فِي/عَلَى/إِلَى/مِنْ/عَنْ + الـ nouns,
    subjunctive أَنْ/لَنْ + present verb, jussive لَمْ + present verb)
  - Gender consistency check (catches mixed boy/girl pronouns in the same line)
  - Punctuation & pause readiness (Arabic comma/question mark instead of English,
    flags long run-on lines without pause punctuation)

Tier 2 (Optional diff-only LLM review — optimum token cost):
  - Tracks reviewed phrase SHA-1 hashes in audio/grammar_approved.json
  - `--export-unreviewed` prints ONLY new/edited phrases not yet approved
  - `--irab-prompt` prints a compact i'rab review prompt for unreviewed phrases
  - `--llm` sends ONLY unreviewed phrases in batches of 40 to Gemini Flash-Lite
  - `--llm-irab` performs dedicated word-ending i'rab verification with a Markdown table
    (GEMINI_API_KEY env var; never auto-overwrites scripts)
  - `--approve-clean` stamps all clean phrases into audio/grammar_approved.json

Usage:
  python3 scripts/audit_arabic_grammar.py                 # strict Tier 1 check (exit 1 on errors)
  python3 scripts/audit_arabic_grammar.py --report-only   # exit 0, print full Markdown report
  python3 scripts/audit_arabic_grammar.py --export-unreviewed
  python3 scripts/audit_arabic_grammar.py --irab-prompt   # print ready-to-use i'rab prompt
  python3 scripts/audit_arabic_grammar.py --llm           # review only unreviewed delta via Gemini
  python3 scripts/audit_arabic_grammar.py --llm-irab      # verify word-ending i'rab via Gemini
  python3 scripts/audit_arabic_grammar.py --approve-clean # record clean phrases in lockfile
"""

from __future__ import annotations

import csv
import hashlib
import json
import os
import pathlib
import re
import sys
import time
import urllib.error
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
    (re.compile(r"مَرْبُوطَة[ٌْ]?\s*،\s*ة(?:\s|$)"), "نطق غير واضح للتاء المربوطة المعزولة «، ة» — استخدم «تَاءٌ مَرْبُوطَةٌ، تُنْ» بدلاً منها"),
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

    # 9. Deterministic i'rab (word-ending case marker) checks
    irab_warns = check_deterministic_irab(text)
    warnings.extend(irab_warns)

    return errors, warnings


PREPOSITIONS_PLAIN = {"في", "من", "على", "إلى", "عن"}
SUBJUNCTIVE_PARTICLES = {"أَنْ", "لَنْ"}
JUSSIVE_PARTICLES = {"لَمْ"}
# Words that are invariant or commonly exempt from simple singular kasra checks
IRAB_INVARIANT_PLAIN = {
    "الذي", "التي", "الذين", "اللواتي", "اللائي", "اللذين", "اللتين", "الآن",
    "الأمس", "هناك", "هنا", "هذا", "هذه", "ذلك", "تلك", "أولئك",
}
HARAKA_NAME = {
    "\u064E": "فتحة (ـَ)",
    "\u064F": "ضمة (ـُ)",
    "\u0650": "كسرة (ـِ)",
    "\u0652": "سكون (ـْ)",
    "\u064B": "تنوين فتح (ـً)",
    "\u064C": "تنوين ضم (ـٌ)",
    "\u064D": "تنوين كسر (ـٍ)",
}


def _last_haraka(word_clean: str) -> str:
    """Return the final haraka attached to the last Arabic letter (ignoring trailing shadda alone)."""
    if not word_clean:
        return ""
    # Strip trailing punctuation already handled by caller
    i = len(word_clean) - 1
    found = ""
    while i >= 0 and word_clean[i] in DIACRITIC_SET:
        if word_clean[i] in HARAKA_NAME:
            found = word_clean[i]
            break
        i -= 1
    return found


DIACRITIC_SET = set("\u064B\u064C\u064D\u064E\u064F\u0650\u0651\u0652\u0653\u0654\u0655\u0670")


def check_deterministic_irab(text: str) -> list[str]:
    """Check high-precision local 2-word Arabic i'rab rules (0 LLM tokens)."""
    warns: list[str] = []
    tokens = re.split(r"\s+", text.strip())
    for i in range(len(tokens) - 1):
        raw_prev, raw_nxt = tokens[i], tokens[i + 1]
        # Skip across sentence/clause punctuation
        if re.search(r"[،؛.!؟:«»]", raw_prev):
            continue
        prev = re.sub(r"[^\u0621-\u064A\u064B-\u065F\u0670]", "", raw_prev)
        nxt = re.sub(r"[^\u0621-\u064A\u064B-\u065F\u0670]", "", raw_nxt)
        if not prev or not nxt:
            continue
        prev_plain = strip_tashkeel(prev)
        nxt_plain = strip_tashkeel(nxt)
        end_h = _last_haraka(nxt)

        # Rule A: Preposition + definite noun (الـ...) -> should be majroor (kasra ـِ, not fatha/damma)
        if prev_plain in PREPOSITIONS_PLAIN and nxt_plain.startswith("ال") and nxt_plain not in IRAB_INVARIANT_PLAIN:
            # Exclude dual/sound masculine plural endings (ين/ون/ان) and alif/yaa maqsura endings
            if not nxt_plain.endswith(("ين", "ون", "ان", "ى", "ا", "ي", "و")):
                if end_h in ("\u064E", "\u064F", "\u064B", "\u064C"):
                    warns.append(
                        f"إعراب (مجرور بعد «{raw_prev}»): «{raw_nxt}» آخره {HARAKA_NAME[end_h]} والمتوقع كسرة (ـِ)"
                    )

        # Rule B: Subjunctive particle (أَنْ / لَنْ) + present verb (ي/ت/ن/أ...) -> not damma ـُ
        if prev in SUBJUNCTIVE_PARTICLES and nxt_plain[0] in ("ي", "ت", "ن", "أ"):
            if not nxt_plain.endswith(("وا", "ون", "ين", "ان", "ى", "ا", "ي", "و")):
                if end_h == "\u064F":
                    warns.append(
                        f"إعراب (مضارع منصوب بعد «{raw_prev}»): «{raw_nxt}» آخره ضمة (ـُ) والمتوقع فتحة (ـَ)"
                    )

        # Rule C: Jussive particle (لَمْ) + present verb -> not damma ـُ or fatha ـَ
        if prev in JUSSIVE_PARTICLES and nxt_plain[0] in ("ي", "ت", "ن", "أ"):
            if not nxt_plain.endswith(("وا", "ون", "ين", "ان", "ى", "ا", "ي", "و")):
                if end_h in ("\u064F", "\u064E"):
                    warns.append(
                        f"إعراب (مضارع مجزوم بعد «{raw_prev}»): «{raw_nxt}» آخره {HARAKA_NAME[end_h]} والمتوقع سكون (ـْ)"
                    )
    return warns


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


def ask_gemini(req: urllib.request.Request) -> list[dict]:
    """Send one batch; wait and retry when Gemini is busy or a per-minute limit is hit."""
    for attempt in range(6):
        try:
            with urllib.request.urlopen(req, timeout=120) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            parsed = json.loads(data["candidates"][0]["content"]["parts"][0]["text"])
            return parsed if isinstance(parsed, list) else []
        except urllib.error.HTTPError as e:
            detail = e.read().decode("utf-8", errors="ignore")[:400]
            if e.code not in (429, 500, 503) or attempt == 5:
                raise RuntimeError(f"Gemini HTTP {e.code}: {detail}") from e
        except (KeyError, ValueError, OSError):
            if attempt == 5:
                raise
        time.sleep(20)
    return []


def llm_review_batch(phrases: list[str], api_key: str, model: str = "gemini-3.5-flash-lite") -> list[dict]:
    """Review a compact batch of Arabic phrases with Gemini 3.5 Flash-Lite."""
    numbered = "\n".join(f"{i+1}. {p}" for i, p in enumerate(phrases))
    prompt = (
        "You are an expert Classical/MSA Arabic linguist reviewing children's educational game scripts.\n"
        "Inspect each diacritized Arabic phrase for: (1) Arabic grammar & i'rab (case endings), "
        "(2) verb/pronoun gender agreement, (3) accurate full tashkeel, (4) natural pause punctuation for TTS.\n"
        "Return STRICT JSON array of ONLY items that have real errors (empty array [] if all are correct):\n"
        '[{"index": 1, "issue": "brief Arabic explanation", "suggestion": "corrected diacritized phrase"}]\n\n'
        f"Phrases:\n{numbered}"
    )
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    body = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.1, "responseMimeType": "application/json"},
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(body, ensure_ascii=False).encode("utf-8"),
        headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
        method="POST",
    )
    return ask_gemini(req)


def build_irab_prompt(phrases: list[str]) -> str:
    numbered = "\n".join(f"{i+1}. {p}" for i, p in enumerate(phrases))
    return (
        "You are an expert Arabic grammarian (عالم نحو وإعراب) auditing children's MSA (الفصحى) scripts.\n"
        "Focus STRICTLY on final-letter diacritics (حركات الإعراب على أواخر الكلمات): "
        "مبتدأ، خبر، فاعل، مفعول به، مضاف إليه، مجرور، صفة، مضارع منصوب/مجزوم، نداء، والتقاء الساكنين قبل همزة الوصل.\n"
        "Ignore optional stylistic preferences (like stopping on sukoon at sentence end) and invariant names.\n"
        "Return a STRICT JSON array of ONLY real i'rab errors (empty array [] if all endings are valid):\n"
        '[{"index": 1, "word": "الكلمة كما وردت", "written": "الحركة المكتوبة", "expected": "الحركة الصحيحة", '
        '"irab_reason": "سبب إعرابي موجز", "suggestion": "الجملة كاملة بعد التصحيح"}]\n\n'
        f"Phrases:\n{numbered}"
    )


def llm_irab_batch(phrases: list[str], api_key: str, model: str = "gemini-3.5-flash-lite") -> list[dict]:
    """Check final-letter i'rab diacritics on a batch of phrases via Gemini 3.5 Flash-Lite."""
    prompt = build_irab_prompt(phrases)
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    body = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.05, "responseMimeType": "application/json"},
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(body, ensure_ascii=False).encode("utf-8"),
        headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
        method="POST",
    )
    return ask_gemini(req)


def main() -> int:
    args = set(sys.argv[1:])
    report_only = "--report-only" in args
    export_unreviewed = "--export-unreviewed" in args
    irab_prompt_only = "--irab-prompt" in args
    run_llm = "--llm" in args
    run_llm_irab = "--llm-irab" in args
    approve_clean = "--approve-clean" in args

    phrases = list(edge_gen.collect_phrases())
    # the newer lines live in their own list and must pass the same check
    with open(ROOT / "audio" / "new-lines.csv", encoding="utf-8-sig", newline="") as f:
        phrases += [r["text"] for r in csv.DictReader(f)]
    phrases = list(dict.fromkeys(phrases))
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

    if irab_prompt_only:
        target = unreviewed if unreviewed else phrases[:40]
        print(build_irab_prompt(target[:40]))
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

    irab_findings: list[dict] = []
    if run_llm_irab:
        api_key = os.environ.get("GEMINI_API_KEY", "").strip()
        if not api_key:
            print("SKIP --llm-irab: GEMINI_API_KEY not set (Tier 1 deterministic i'rab rules still active).")
        elif not unreviewed:
            print("LLM I'rab Review: 0 unreviewed phrases (100% cached, 0 tokens spent).")
        else:
            batch_size = 30
            print(f"LLM I'rab Review: checking {len(unreviewed)} unreviewed phrases in batches of {batch_size}...")
            for start in range(0, len(unreviewed), batch_size):
                batch = unreviewed[start : start + batch_size]
                res = llm_irab_batch(batch, api_key)
                for item in res:
                    idx = int(item.get("index", 0)) - 1
                    if 0 <= idx < len(batch):
                        item["original"] = batch[idx]
                        irab_findings.append(item)

    if approve_clean:
        errored_set = (
            {p for p, _ in err_rows}
            | {f.get("original", "") for f in llm_findings}
            | {f.get("original", "") for f in irab_findings}
        )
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
        "### Arabic Grammar, Tashkeel & I'rab Audit (Tier 1 Deterministic — 0 Tokens)",
        "",
        f"- **Total spoken phrases scanned:** `{len(phrases)}`",
        f"- **Blocking errors:** `{len(err_rows)}`",
        f"- **Warnings (review recommended):** `{len(warn_rows)}`",
        f"- **Unreviewed delta vs lockfile:** `{len(unreviewed)}`",
    ]
    if run_llm:
        lines.append(f"- **Tier 2 LLM grammar findings (on delta):** `{len(llm_findings)}`")
    if run_llm_irab:
        lines.append(f"- **Tier 2 LLM i'rab findings (on delta):** `{len(irab_findings)}`")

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

    if irab_findings:
        lines.append("")
        lines.append("#### Tier 2 LLM I'rab Case-Ending Findings")
        lines.append("| Word | Written | Expected | I'rab Reason |")
        lines.append("| --- | --- | --- | --- |")
        for f in irab_findings[:40]:
            lines.append(
                f"| {f.get('word', '')} | {f.get('written', '')} | "
                f"{f.get('expected', '')} | {f.get('irab_reason', '')} |"
            )

    findings_out = os.environ.get("FINDINGS_OUT", "").strip()
    if findings_out:  # the full list; the report below is shortened
        pathlib.Path(findings_out).write_text(
            json.dumps({"reviewed": len(unreviewed), "grammar": llm_findings, "irab": irab_findings}, ensure_ascii=False, indent=1),
            encoding="utf-8",
        )

    report = "\n".join(lines) + "\n"
    print(report)

    summary_path = os.environ.get("GITHUB_STEP_SUMMARY", "").strip()
    if summary_path:
        try:
            with open(summary_path, "a", encoding="utf-8") as sf:
                sf.write(report)
        except Exception:
            pass

    if (err_rows or llm_findings or irab_findings) and not report_only:
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
