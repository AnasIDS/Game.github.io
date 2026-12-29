#!/usr/bin/env python3
"""Connect newly recorded lines to the game.

1. Record the lines of audio/new-lines.csv, naming each file as in its first column.
2. Put the mp3 files in audio/clips/.
3. Run:  python3 scripts/link_new_audio.py
Lines without a file simply stay silent, so this can be run again after every batch."""
import csv, json, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
voice = json.loads((ROOT / "data/voice-extra-base.json").read_text(encoding="utf-8"))
found = missing = 0
with open(ROOT / "audio/new-lines.csv", encoding="utf-8-sig", newline="") as f:
    for row in csv.DictReader(f):
        if not (ROOT / "audio/clips" / row["file"]).exists():
            missing += 1
            continue
        found += 1
        for g in ("boy", "girl") if row["child"] == "both" else (row["child"],):
            voice[g][row["text"]] = row["file"][:-4]
(ROOT / "assets/me/voice-extra.js").write_text("/* made by scripts/link_new_audio.py: spoken text -> audio/clips/<name>.mp3 */\nwindow.EXTRA_VOICE=" + json.dumps(voice, ensure_ascii=False, indent=0) + ";\n", encoding="utf-8")
print(f"{found} new lines connected, {missing} still to record")
