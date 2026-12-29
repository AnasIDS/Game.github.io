#!/usr/bin/env python3
"""
Generate studio-quality Arabic neural audio clips (MP3 + exact WordBoundary timings)
for all stories, stickers, prompts, and spelling cues using rany2/edge-tts.

Voice: ar-SA-ZariyahNeural (warm, fluent Modern Standard Arabic female storyteller voice).
Uses SHA-1 content hashes so re-runs only synthesize new/changed phrases.
"""

import asyncio
import hashlib
import json
import pathlib
import re
import sys
try:
    import edge_tts
except ImportError:
    edge_tts = None

ROOT = pathlib.Path(__file__).resolve().parent.parent
AUDIO_DIR = ROOT / "audio"
CLIPS_DIR = AUDIO_DIR / "clips"
MANIFEST_PATH = AUDIO_DIR / "manifest.json"

DEFAULT_VOICE = "ar-SA-ZariyahNeural"
DEFAULT_RATE = "-8%"
CONCURRENCY = 5


def norm_text(s: str) -> str:
    return re.sub(r"\s+", " ", (s or "").strip())


def clip_hash(text: str, voice: str = DEFAULT_VOICE) -> str:
    return hashlib.sha1(f"{voice}|{norm_text(text)}".encode("utf-8")).hexdigest()[:12]


def _genitive_title(title: str) -> str:
    return (
        title.replace("حَسَاءُ", "حَسَاءِ")
        .replace("فَطِيرَةُ", "فَطِيرَةِ")
        .replace("عُجَّةُ", "عُجَّةِ")
        .replace("كَعْكُ", "كَعْكِ")
        .replace("خُبْزُ", "خُبْزِ")
    )


def adapt_arabic_gender_boy(text: str) -> str:
    """Mirror adaptArabicGender() from index.html so Boy mode has exact ElevenLabs clips."""
    if not text:
        return text
    pairs = [
        ("يَا أَمِيرَةُ", "يَا بَطَلُ"),
        ("يا أميرة", "يا بطل"),
        ("يَا بَطَلَةُ", "يَا بَطَلُ"),
        ("يا بطلة", "يا بطل"),
        ("يَا جَمِيلَةُ", "يَا ذَكِيُّ"),
        ("يَا ذَكِيَّةُ", "يَا ذَكِيُّ"),
        ("يَا صَغِيرَتِي", "يَا بَطَلِي"),
        ("يَا نَجْمَةُ", "يَا بَطَلُ"),
        ("بِكِ", "بِكَ"),
        ("عَلَيْكِ", "عَلَيْكَ"),
        ("فِيكِ", "فِيكَ"),
        ("أَحْسَنْتِ", "أَحْسَنْتَ"),
        ("أحسنتِ", "أحسنتَ"),
        ("أَكْمَلْتِ", "أَكْمَلْتَ"),
        ("أكملتِ", "أكملتَ"),
        ("كَتَبْتِ", "كَتَبْتَ"),
        ("كتبتِ", "كتبتَ"),
        ("وَضَعْتِ", "وَضَعْتَ"),
        ("وضعتِ", "وضعتَ"),
        ("رَائِعَةٌ", "رَائِعٌ"),
        ("مُمْتَازَةٌ", "مُمْتَازٌ"),
        ("ضَعِي", "ضَعْ"),
        ("ضعي", "ضع"),
        ("اسْحَبِي", "اسْحَبْ"),
        ("اسحبي", "اسحب"),
        ("اُكْتُبِي", "اُكْتُبْ"),
        ("اكتبي", "اكتب"),
        ("أَكْمِلِي", "أَكْمِلْ"),
        ("أكملي", "أكمل"),
        ("تَتَبَّعِي", "تَتَبَّعْ"),
        ("تتبّعي", "تتبّع"),
        ("حَاوِلِي", "حَاوِلْ"),
        ("حاولي", "حاول"),
        ("اضْغَطِي", "اضْغَطْ"),
        ("اضغطي", "اضغط"),
        ("انْظُرِي", "انْظُرْ"),
        ("انظري", "انظر"),
        ("قَلَمِكِ", "قَلَمِكَ"),
        ("مَكَانِهَا", "مَكَانِهَا"),
        ("أَنْتِ", "أَنْتَ"),
        ("أنتِ", "أنتَ"),
    ]
    out = text
    for f, m in pairs:
        out = out.replace(f, m)
    # Prevent التقاء الساكنين before همزة الوصل (e.g., ضَعْ الْـ -> ضَعِ الْـ)
    out = re.sub(r"([\u0621-\u064A])\u0652(\s+(?:ال|اسْم|ابْن))", "\\1\u0650\\2", out)
    return out


def collect_ui_priority_phrases() -> list[str]:
    """Return high-priority gender-switch greetings, voice test lines, praises, and UI prompts."""
    raw = [
        # index.html gender switch & voiceModal test lines
        "أَهْلًا بِكَ يَا بَطَلُ! هَيَّا نَتَعَلَّمُ وَنَلْعَبُ مَعًا!",
        "أَهْلًا بِكِ يَا بَطَلَةُ! هَيَّا نَتَعَلَّمُ وَنَلْعَبُ مَعًا!",
        "أَهْلًا بِكَ يَا بَطَلُ! هَيَّا نَبْدَأُ مُغَامَرَةَ الْحُرُوفِ.",
        "مَرْحَبًا يَا أَمِيرَةُ! هَيَّا نَضَعُ الْأَمِيرَةَ لَيْلَى فِي مَكَانِهَا الصَّحِيحِ.",
        "مَرْحَبًا يَا أَمِيرَةُ! أَنَا صَوْتُ الْقِصَّةِ.",
        "مَرْحَبًا يَا أَمِيرَةُ! هَيَّا نَبْدَأُ الْقِصَّةَ.",
        # index.html puzzle, praises & tracing prompts
        "هَيَّا نُرَكِّبْ أُحْجِيَةَ الْخَمْسِينَ قِطْعَةً الْكَبِيرَةَ مَعًا!",
        "مَا شَاءَ اللَّهُ! أَكْمَلْتِ أُحْجِيَةَ الْخَمْسِينَ قِطْعَةً بِكَامِلِهَا! أَنْتِ رَائِعَةٌ!",
        "أَحْسَنْتِ يَا بَطَلَةُ!",
        "أَحْسَنْتَ يَا بَطَلُ!",
        "حَاوِلْ مَرَّةً أُخْرَى يَا بَطَلُ!",
        "حَاوِلِي مَرَّةً أُخْرَى يَا بَطَلَةُ!",
        "مَا شَاءَ اللَّهُ عَلَيْكِ يَا ذَكِيَّةُ!",
        "رَائِعَةٌ جِدًّا يَا نَجْمَةُ!",
        "بَارَكَ اللَّهُ فِيكِ، مُمْتَازَةٌ!",
        "اُكْتُبِي الْكَلِمَةَ أَوَّلًا بِقَلَمِكِ فَوْقَ الْحُرُوفِ الْمُنَقَّطَةِ!",
        "تَتَبَّعِي الْحُرُوفَ كَامِلَةً مِنَ الْأَعْلَى إِلَى الْأَسْفَلِ!",
        "حَاوِلِي الْكِتَابَةَ بِدِقَّةٍ فَوْقَ الْخَطِّ الْمُنَقَّطِ!",
        "أَحْسَنْتِ، أَكْمِلِي كِتَابَةَ بَقِيَّةِ حُرُوفِ الْكَلِمَةِ!",
    ]
    # cooking.html already provides explicit boy/girl variants; do not adapt them.
    raw_exact = [
        "أَهْلًا بِكَ يَا طَاهِيَنَا الصَّغِيرَ! تَمَّ تَفْعِيلُ وَضْعِ الْبَطَلِ.",
        "أَهْلًا بِكِ يَا طَاهِيَتَنَا الصَّغِيرَةَ! تَمَّ تَفْعِيلُ وَضْعِ الْبَطَلَةِ.",
    ]
    out: set[str] = set()
    for p in raw_exact:
        t = norm_text(p)
        if t:
            out.add(t)
    for p in raw:
        t = norm_text(p)
        if t:
            out.add(t)
            bt = norm_text(adapt_arabic_gender_boy(t))
            if bt:
                out.add(bt)
    return sorted(out)


def collect_cooking_phrases() -> list[str]:
    """Extract every exact Arabic phrase spoken by cooking.html (boy & girl variants)."""
    cook_path = ROOT / "cooking.html"
    if not cook_path.exists():
        return []
    html = cook_path.read_text(encoding="utf-8")
    phrases: set[str] = set()

    def add(txt: str):
        t = norm_text(txt)
        if t:
            phrases.add(t)

    # 1. DISHES dialogues, replies, ingredients, dish words, letter/distractor phonetics
    m = re.search(r"const DISHES = \[(.*?)\n        \];", html, re.S)
    if m:
        block = m.group(1)
        for field in ("orderBoy", "orderGirl", "thanksBoy", "thanksGirl", "word"):
            for val in re.findall(rf"\b{field}:\s*'([^']+)'", block):
                add(val)
        for rep_block in re.findall(r"replies:\s*\[(.*?)\]", block, re.S):
            for val in re.findall(r"\b(?:boy|girl):\s*'([^']+)'", rep_block):
                add(val)
        for ing_block in re.findall(r"ingredients:\s*\[(.*?)\]", block, re.S):
            for val in re.findall(r"\bname:\s*'([^']+)'", ing_block):
                add(val)
        for spk_block in re.findall(r"(?:letters|distractors):\s*\[(.*?)\]", block, re.S):
            for val in re.findall(r"\bspeak:\s*'([^']+)'", spk_block):
                add(val)
        for title in re.findall(r"\btitle:\s*'([^']+)'", block):
            g_title = _genitive_title(title)
            add(f"هَيَّا نَجْمَعُ مُكَوِّنَاتِ {g_title}! اِضْغَطْ عَلَى كُلِّ مُكَوِّنٍ لِسَمَاعِ اسْمِهِ.")
            add(f"هَيَّا نَجْمَعُ مُكَوِّنَاتِ {g_title}! اِضْغَطِي عَلَى كُلِّ مُكَوِّنٍ لِسَمَاعِ اسْمِهِ.")
        for word in re.findall(r"\bword:\s*'([^']+)'", block):
            add(f"رَائِعٌ! الْآنَ رَكِّبِ اسْمَ الطَّبَقِ بِالْحُرُوفِ الْعَرَبِيَّةِ: {word}!")
            add(f"رَائِعَةٌ! الْآنَ رَكِّبِي اسْمَ الطَّبَقِ بِالْحُرُوفِ الْعَرَبِيَّةِ: {word}!")

    # 2. All 8 cooking actions' speak & doneMsg prompts from getActionMeta()
    am = re.search(r"function getActionMeta\(action\)\s*\{(.*?)\n        \}", html, re.S)
    if am:
        meta_block = am.group(1)
        for key in ("speak", "doneMsg"):
            for boy_txt, girl_txt in re.findall(rf"{key}:\s*gText\('([^']+)',\s*'([^']+)'\)", meta_block):
                add(boy_txt)
                add(girl_txt)

    # 3. Fixed standalone cooking prompts, praises, retries, and gender greetings
    fixed_cooking = [
        "أَحْسَنْتَ يَا بَطَلُ!",
        "أَحْسَنْتِ يَا بَطَلَةُ!",
        "حَاوِلْ مَرَّةً أُخْرَى يَا بَطَلُ!",
        "حَاوِلِي مَرَّةً أُخْرَى يَا بَطَلَةُ!",
        "أَهْلًا بِكَ يَا طَاهِيَنَا الصَّغِيرَ! تَمَّ تَفْعِيلُ وَضْعِ الْبَطَلِ.",
        "أَهْلًا بِكِ يَا طَاهِيَتَنَا الصَّغِيرَةَ! تَمَّ تَفْعِيلُ وَضْعِ الْبَطَلَةِ.",
    ]
    for p in fixed_cooking:
        add(p)

    return sorted(phrases)


def collect_phrases() -> list[str]:
    phrases: set[str] = set()

    def add(txt: str):
        t = norm_text(txt)
        if t:
            phrases.add(t)

    def add_both_genders(txt: str):
        t = norm_text(txt)
        if t:
            phrases.add(t)
            bt = norm_text(adapt_arabic_gender_boy(t))
            if bt:
                phrases.add(bt)

    # 1. Fixed UI & system prompts from index.html and cooking.html (both boy & girl forms)
    for p in collect_ui_priority_phrases():
        add(p)
    add_both_genders("مَا شَاءَ اللَّهُ! أَكْمَلْتِ قِصَّةَ الْأَمِيرَةُ لَيْلَى وَغَابَةُ الْحُرُوفِ بِنَجَاحٍ رَائِعٍ!")

    # 2. Extract Princess Layla story texts, prompts, names, keywords, phonetics from index.html
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    m = re.search(r"const STORY_PAGES = \[(.*?)\n        \];", html, re.S)
    if m:
        block = m.group(1)
        for field in ("storyText", "prompt", "name", "keywordSpoken"):
            for val in re.findall(rf"{field}:\s*'([^']+)'", block):
                if field == "prompt":
                    add_both_genders(val)
                else:
                    add(val)
                if field == "keywordSpoken":
                    add_both_genders(f"اُكْتُبِي كَلِمَةَ {val} بِقَلَمِكِ السِّحْرِيِّ!")
                    add_both_genders(f"مَا شَاءَ اللَّهُ! كَتَبْتِ كَلِمَةَ {val} بِخَطٍّ جَمِيلٍ!")
        for arr_str in re.findall(r"keywordPhonetics:\s*\[([^\]]+)\]", block):
            for val in re.findall(r"'([^']+)'", arr_str):
                add(val)

    # 3. Extract all illustrated stories from data/stories/*.json
    stories_dir = ROOT / "data" / "stories"
    if stories_dir.exists():
        for jf in sorted(stories_dir.glob("*.json")):
            if jf.name == "index.json":
                continue
            data = json.loads(jf.read_text(encoding="utf-8"))
            title = data.get("title", "")
            if title:
                add_both_genders(f"مَا شَاءَ اللَّهُ! أَكْمَلْتِ قِصَّةَ {title} بِنَجَاحٍ رَائِعٍ!")
            for pg in data.get("pages", []):
                add(pg.get("storyText", ""))
                kw_spoken = pg.get("keywordSpoken") or pg.get("keyword", "")
                if kw_spoken:
                    add(kw_spoken)
                    add_both_genders(f"اُكْتُبِي كَلِمَةَ {kw_spoken} بِقَلَمِكِ السِّحْرِيِّ!")
                    add_both_genders(f"مَا شَاءَ اللَّهُ! كَتَبْتِ كَلِمَةَ {kw_spoken} بِخَطٍّ جَمِيلٍ!")
                for ph in pg.get("keywordPhonetics", []):
                    add(ph)
                for st in pg.get("stickers", []):
                    name = st.get("name", "")
                    prompt = st.get("prompt", "")
                    w_spoken = st.get("wordSpoken") or st.get("word", "")
                    add(name)
                    add_both_genders(prompt)
                    if w_spoken:
                        add(w_spoken)
                        add_both_genders(f"اُكْتُبِي كَلِمَةَ {w_spoken} بِالْقَلَمِ!")
                        add_both_genders(f"اُكْتُبِي كَلِمَةَ {w_spoken} بِقَلَمِكِ السِّحْرِيِّ!")
                        add_both_genders(f"مَا شَاءَ اللَّهُ! كَتَبْتِ كَلِمَةَ {w_spoken} بِخَطٍّ جَمِيلٍ!")
                    for ph in st.get("phonetics", []):
                        add(ph)

    # 4. Include all cooking.html spoken Arabic phrases (boy & girl)
    for cp in collect_cooking_phrases():
        add(cp)

    # 5. Include all town.html spoken Arabic phrases (Goodness Neighborhood game)
    for tp in collect_town_phrases():
        add(tp)

    return sorted(phrases)


def collect_town_phrases() -> list[str]:
    """Extract every spoken Arabic phrase from town.html (UI, quests, sentence words, sandbox items)."""
    town_path = ROOT / "town.html"
    if not town_path.exists():
        return []
    src = town_path.read_text(encoding="utf-8")
    out: set[str] = set()

    def add(s: str):
        t = norm_text(s)
        if t and re.search(r"[\u0600-\u06FF]", t):
            out.add(t)

    # 1. TOWN_UI_PHRASES object
    m_ui = re.search(r"const TOWN_UI_PHRASES = \{(.*?)\n        \};", src, re.S)
    if m_ui:
        for val in re.findall(r":\s*'([^']+)'", m_ui.group(1)):
            add(val)

    # 2. QUESTS array spoken fields
    m_q = re.search(r"const QUESTS = \[(.*?)\n        \];", src, re.S)
    if m_q:
        qblk = m_q.group(1)
        for field in ("intro", "doneSay", "choicePrompt", "choiceBravo", "sentencePrompt", "sentenceFull"):
            for val in re.findall(rf"\b{field}:\s*'([^']+)'", qblk):
                add(val)
        for arr_str in re.findall(r"sentenceWords:\s*\[([^\]]+)\]", qblk):
            for val in re.findall(r"'([^']+)'", arr_str):
                add(val)

    # 3. SANDBOX_CATALOG item names (spoken when tapped/placed)
    m_sb = re.search(r"const SANDBOX_CATALOG = \[(.*?)\n        \];", src, re.S)
    if m_sb:
        for val in re.findall(r"\bname:\s*'([^']+)'", m_sb.group(1)):
            add(val)

    return sorted(out)


async def synthesize_one(sem: asyncio.Semaphore, text: str, voice: str, out_path: pathlib.Path):
    async with sem:
        for attempt in range(1, 4):
            try:
                communicate = edge_tts.Communicate(
                    text, voice=voice, rate=DEFAULT_RATE, boundary="WordBoundary"
                )
                audio_chunks = bytearray()
                words = []
                async for chunk in communicate.stream():
                    ctype = chunk.get("type")
                    if ctype == "audio":
                        audio_chunks.extend(chunk["data"])
                    elif ctype == "WordBoundary":
                        start = round(chunk["offset"] / 10_000_000, 3)
                        dur = round(chunk["duration"] / 10_000_000, 3)
                        words.append({
                            "text": chunk.get("text", ""),
                            "start": start,
                            "end": round(start + dur, 3),
                        })
                if not audio_chunks:
                    raise RuntimeError("Empty audio received")
                out_path.write_bytes(audio_chunks)
                return words
            except Exception as exc:
                if attempt == 3:
                    raise
                await asyncio.sleep(1.2 * attempt)


async def main():
    CLIPS_DIR.mkdir(parents=True, exist_ok=True)
    voice = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_VOICE

    existing_manifest = {"voice": voice, "rate": DEFAULT_RATE, "clips": {}}
    if MANIFEST_PATH.exists():
        try:
            loaded = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
            if isinstance(loaded.get("clips"), dict):
                existing_manifest = loaded
        except Exception:
            pass

    phrases = collect_phrases()
    print(f"Found {len(phrases)} unique Arabic phrases for voice {voice}")

    clips_map = existing_manifest.get("clips", {})
    to_generate = []
    for txt in phrases:
        cur = clips_map.get(txt)
        # Preserve any studio recordings (ElevenLabs / Gemini TTS) already generated for this phrase!
        if cur and cur.get("engine") in ("elevenlabs", "gemini"):
            cur_file = ROOT / cur.get("file", "")
            if cur_file.exists() and cur_file.stat().st_size > 200:
                continue
        h = clip_hash(txt, voice)
        rel_file = f"audio/clips/{h}.mp3"
        abs_file = ROOT / rel_file
        if cur and cur.get("file") == rel_file and abs_file.exists() and abs_file.stat().st_size > 200:
            continue
        to_generate.append((txt, h, rel_file, abs_file))

    print(f"Skipping {len(phrases) - len(to_generate)} cached clips; generating {len(to_generate)} new clips...")

    # house rule: nothing is recorded before it passed every grammar check (docs/ARABIC_QA_PROCESS.md)
    import audit_arabic_grammar as audit
    approved = audit.load_approved()
    cleared = [x for x in to_generate if audit.phrase_hash(x[0]) in approved and not audit.audit_phrase(x[0])[0]]
    print(f"{len(to_generate) - len(cleared)} clips held back until the grammar checks pass")
    to_generate = cleared
    sem = asyncio.Semaphore(CONCURRENCY)

    async def run_item(item):
        txt, h, rel_file, abs_file = item
        words = await synthesize_one(sem, txt, voice, abs_file)
        clips_map[txt] = {"file": rel_file, "engine": "edge", "words": words}

    # Process in small batches so progress is visible
    batch_size = 20
    for i in range(0, len(to_generate), batch_size):
        batch = to_generate[i : i + batch_size]
        await asyncio.gather(*(run_item(it) for it in batch))
        print(f"Generated {min(i + batch_size, len(to_generate))}/{len(to_generate)}")

    # Prune stale keys not in phrases (keep files clean)
    active_set = set(phrases)
    pruned_clips = {k: v for k, v in clips_map.items() if k in active_set}
    active_files = {pathlib.Path(v["file"]).name for v in pruned_clips.values()}
    for mp3 in CLIPS_DIR.glob("*.mp3"):
        if mp3.name not in active_files and not mp3.name.startswith("new_"):
            mp3.unlink(missing_ok=True)

    has_elevenlabs = any(v.get("engine") == "elevenlabs" for v in pruned_clips.values())
    has_gemini = any(v.get("engine") == "gemini" for v in pruned_clips.values())
    if has_elevenlabs:
        out_engine = "elevenlabs"
        out_voice = existing_manifest.get("voice", voice)
        out_label = existing_manifest.get("voiceLabel", "ElevenLabs ✨")
    elif has_gemini:
        out_engine = "gemini"
        out_voice = existing_manifest.get("voice", voice)
        out_label = existing_manifest.get("voiceLabel", "جيميني العربي (Gemini TTS)")
    else:
        out_engine = "edge"
        out_voice = voice
        out_label = "زاريا العربية (Microsoft Neural)"
    manifest_out = {
        "engine": out_engine,
        "voice": out_voice,
        "voiceLabel": out_label,
        "rate": DEFAULT_RATE,
        "count": len(pruned_clips),
        "clips": pruned_clips,
    }
    MANIFEST_PATH.write_text(
        json.dumps(manifest_out, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    total_kb = sum(p.stat().st_size for p in CLIPS_DIR.glob("*.mp3")) / 1024
    print(f"Done! {len(pruned_clips)} clips saved ({total_kb:.1f} KB total) -> {MANIFEST_PATH}")


if __name__ == "__main__":
    asyncio.run(main())
