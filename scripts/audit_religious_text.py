#!/usr/bin/env python3
"""
Every verse, hadith and dua in the game is compared with its source.

  python3 scripts/audit_religious_text.py             # every quote is on the list, and verses match the Quran text
  python3 scripts/audit_religious_text.py --hadith    # also compares hadith and duas with the open hadith books (network)
  python3 scripts/audit_religious_text.py --readers   # prints what still waits for a qualified reader

The list is audio/religious_sources.json:
  kind    quran | hadith   quoted words: letters and vowel marks must be those of the source
          meaning          a teaching in our own words: has a source, must not stand in quotation marks as a quote
          own              a child's own prayer or ordinary words, not a quote
  text    the words exactly as in the game
  ref     17:24, or bukhari 6324 (numbering of the hadith API)
  whole   false when only a part of the verse or dua is used; "why" must then say why that is right
  reader  name and date of the qualified person who approved it, or null

Sources: Quran text by Tanzil Project (tanzil.net, CC BY 3.0, unchanged copy in scripts/sources);
hadith books from github.com/fawazahmed0/hadith-api (public domain).
A matching source is not a ruling: a qualified reader still approves the words and the recitation.
"""
from __future__ import annotations
import concurrent.futures, json, pathlib, re, subprocess, sys, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
LIST = ROOT / "audio" / "religious_sources.json"
QURAN = ROOT / "scripts" / "sources" / "quran-tanzil-simple.txt"
API = "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-{}/{}.json"
MARKS = "\u064b\u064c\u064d\u064e\u064f\u0650\u0651"
DROP = re.compile("[\u0610-\u061a\u0652-\u065f\u0670\u06d6-\u06ed\u0640\u200e\u200f]")
ARABIC = re.compile(r"[\u0600-\u06ff][\u0600-\u06ff\s«»!:.…\u200f-]*")
SAME = str.maketrans({"أ": "ا", "إ": "ا", "آ": "ا", "ٱ": "ا", "ى": "ي"})
# words that show a quote or a dua; each such line must be on the list
SIGNS = re.compile(r"اللهم|باسمك|سبحان الذي|الحمد لله الذي|رسول الله|النبي|عليه وسلم|قال الله|قال تعالي|\bان الله|\bوالله |\bفالله |صدقه|فليس منا|\bرب \b|\bربنا|كبد رطبه|يملك نفسه|في عون|اعوذ|استغفر الله|لا حول|توكلت|جعل الله|ينقص مال")


def words(s: str) -> list[str]:
    return re.findall("[\u0621-\u064a" + MARKS + "]+", DROP.sub("", s).translate(SAME))


def bare(w: str) -> str:
    return re.sub(f"[{MARKS}]", "", w).replace("ة", "ه")


def plain(s: str) -> str:
    return " ".join(bare(w) for w in words(s))


def letters(w: str) -> list[tuple[str, set]]:
    out: list[tuple[str, set]] = []
    for c in w:
        if c in MARKS:
            if out: out[-1][1].add(c)
        else: out.append((c, set()))
    return out


def differ(ours: str, source: str) -> str | None:
    """None when the quote stands in the source word for word, with the same vowels where both write them."""
    a, b = words(ours), words(source)
    A, B = [bare(w) for w in a], [bare(w) for w in b]
    best = None
    for i in range(len(B) - len(A) + 1):
        joined = B[i] in ("و" + A[0], "ف" + A[0])  # the source joins it to the sentence before
        if B[i + 1:i + len(A)] != A[1:] or not (joined or B[i] == A[0]): continue
        bad = []
        for j, (x, y) in enumerate(zip(a, b[i:])):
            if j == 0 and joined: y = re.sub(f"^.[{MARKS}]*", "", y)
            X, Y = letters(x), letters(y)
            for k, ((c, m), (_, v)) in enumerate(zip(X, Y)):
                if j == len(a) - 1 and k == len(X) - 1: continue  # the pause at the end
                if k == 0: m, v = m - {"\u0651"}, v - {"\u0651"}  # letters joined to the word before
                if m and v and m != v: bad.append(f"{x} / {y}"); break
        if not bad: return None
        best = best or "vowels differ: " + "، ".join(bad)
    return best or "these words do not stand in the source in this order"


def game_lines() -> dict[str, str]:
    files = subprocess.run(["git", "-C", str(ROOT), "ls-files", "-co", "--exclude-standard"], capture_output=True, text=True, check=True).stdout.split("\n")
    found: dict[str, str] = {}
    for f in files:
        if not re.search(r"\.(js|html|json|csv)$", f) or f.startswith("vendor/") or re.search(r"approved|failures|manifest|religious_sources", f): continue
        if not (ROOT / f).exists(): continue
        for i, line in enumerate((ROOT / f).read_text(encoding="utf8", errors="ignore").split("\n"), 1):
            for m in ARABIC.findall(line):
                if len(words(m)) > 1: found.setdefault(m.strip(), f"{f}:{i}")
    return found


def fetch(ref: str) -> dict:
    book, number = ref.split()
    with urllib.request.urlopen(API.format(book, number), timeout=20) as r:
        return json.load(r)["hadiths"][0]


def main() -> int:
    items = json.loads(LIST.read_text(encoding="utf8"))["items"]
    verses = {}
    for l in QURAN.read_text(encoding="utf8").split("\n"):
        p = l.split("|")
        if len(p) == 3: verses[f"{p[0]}:{p[1]}"] = p[2]
    errors: list[str] = []
    lines = game_lines()
    flat = {t: plain(t) for t in lines}

    for q in items:
        t, kind = q["text"], q["kind"]
        if not any(t in line for line in lines): errors.append(f"on the list but not in the game with these marks: {t}")
        if q.get("problem"): errors.append(f"differs from {q['ref']}: {t}\n    {q['problem']}"); continue
        if kind == "quran":
            src = verses.get(q["ref"])
            bad = differ(t, src) if src else "no such verse"
            if bad: errors.append(f"Quran {q['ref']}: {t}\n    {bad}")
        if kind in ("quran", "hadith") and not q.get("whole") and not q.get("why"): errors.append(f"only a part is quoted and no reason is given: {t}")
        if kind == "meaning" and q.get("ref", "").startswith("Quran "):
            bad = differ(q["source"], verses.get(q["ref"][6:], ""))
            if bad: errors.append(f"{q['ref']}, source of «{t}»: {bad}")
        if kind in ("hadith", "meaning") and not q.get("ref"): errors.append(f"no source: {t}")

    known = sorted((plain(q["text"]) for q in items), key=len, reverse=True)
    runs: dict[str, str] = {}
    for ref, v in verses.items():
        w = plain(v).split()
        for i in range(len(w) - 3): runs.setdefault(" ".join(w[i:i + 4]), ref)
    for t, where in lines.items():
        rest = flat[t]
        for k in known: rest = rest.replace(k, " | ")
        w = rest.split()
        verse = next((runs[g] for g in (" ".join(w[i:i + 4]) for i in range(len(w) - 3)) if g in runs), None)
        sign = SIGNS.search(rest + " ")
        if verse or sign: errors.append(f"not on the list ({'like Quran ' + verse if verse else sign.group().strip()}): {where}: {t[:160]}")

    if "--hadith" in sys.argv:
        need = [q for q in items if q["kind"] in ("hadith", "meaning") and not q.get("problem") and re.match(r"^[a-z]+ \d+$", q["ref"])]
        with concurrent.futures.ThreadPoolExecutor(6) as pool:
            jobs = {pool.submit(fetch, q["ref"]): q for q in need}
            for job in concurrent.futures.as_completed(jobs):
                q = jobs[job]
                try: h = job.result()
                except Exception as e: errors.append(f"could not read {q['ref']}: {e}"); continue
                bad = differ(q["text"] if q["kind"] == "hadith" else q["source"], h["text"])
                if bad: errors.append(f"{q['ref']}: {q['text']}\n    {bad}")
                weak = [g for g in h.get("grades", []) if re.search("daif|mawdu|munkar", g["grade"], re.I)]
                if weak and not q.get("grade"): errors.append(f"{q['ref']} is graded weak by {weak[0]['name']}: {q['text']}")

    waiting = [q for q in items if q["kind"] in ("quran", "hadith") and not q.get("reader")]
    if "--readers" in sys.argv:
        for q in waiting: print(f"- {q['ref']}: {q['text']}")
    for e in errors: print("ERROR", e)
    print(f"{len(lines)} lines of Arabic, {len(items)} on the list, {len(errors)} errors, {len(waiting)} quotes wait for a qualified reader")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
