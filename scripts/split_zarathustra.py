"""Import Thomas Common's translation, preserving Nietzsche's internal numbering."""
import json
import re
from pathlib import Path

BOOK = Path(__file__).resolve().parents[1] / "public/books/zarathustra"
PROLOGUE = [
    "The Sun and the Cave", "The Saint in the Forest", "The Superman",
    "The Rope over the Abyss", "The Last Man", "The Rope-Dancer",
    "The Promise of Burial", "The Journey through the Night",
    "The Search for Companions", "The Eagle and the Serpent",
]
PARTS = [
    ("I", "Zarathustra’s Discourses"), ("II", "Second Part"),
    ("III", "Third Part"), ("IV", "Fourth and Last Part"),
]


def write(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def paragraphs(raw):
    for tag, body in re.findall(r'<(p|div class="ph3"|div class="pre")>(.*?)</(?:p|div)>', raw, re.S):
        if tag == 'div class="pre"':
            for stanza in re.split(r"\n\s*\n", body.strip()):
                yield "<br>".join(line.strip() for line in stanza.splitlines())
            continue
        text = re.sub(r'<a id="[^"]+">.*?</a>', "", body, flags=re.S)
        text = " ".join(text.replace("<br>", " ").split())
        if text:
            yield text.replace("<i>", "<em>").replace("</i>", "</em>")


def sections(source):
    text = source.split("ZARATHUSTRA’S PROLOGUE.\n    </h2></div>", 1)[1]
    text = text.split('<a id="link2H_APPE">', 1)[0]
    blocks = re.split(r'<div class="chapter"><h2>(.*?)</h2></div>', text, flags=re.S)
    intro = []
    for p in paragraphs(blocks[0]):
        if re.fullmatch(r"\d+\.", p):
            assert p == f"{len(intro)+1}."
            intro.append([])
        else:
            intro[-1].append(p)
    assert len(intro) == 10
    for i, body in enumerate(intro):
        yield 1, str(i+1), PROLOGUE[i], body, 0
    part = 1
    count = 0
    epigraph = []
    for header, raw in zip(blocks[1::2], blocks[2::2]):
        body = list(paragraphs(raw))
        if header.strip() == "ZARATHUSTRA’S DISCOURSES.":
            continue
        if not re.match(r"[IVXL]+\.", header.strip()):
            part += 1
            epigraph = body
            continue
        roman, title = header.strip().rstrip(".").split(". ", 1)
        title = re.sub(r"\b(?:And|Of|The|With|In|On|To|For|By)\b", lambda m: m[0].lower(), title.title())
        title = title[0].upper() + title[1:]
        count += 1
        yield part, roman, title, epigraph + body, len(epigraph)
        epigraph = []
    assert count == 80 and part == 4


def main():
    config = json.loads((BOOK / "book.json").read_text())
    parts = [{"n": i, "roman": roman, "books": [{"roman": "", "title": title, "chapters": []}]}
             for i, (roman, title) in enumerate(PARTS, 1)]
    parts[0]["books"].insert(0, {"roman": "", "title": "Zarathustra’s Prologue", "chapters": []})
    source = (BOOK / config["source_path"]).read_text()
    for order, (part, roman, title, body, opening) in enumerate(sections(source), 1):
        group = parts[part-1]["books"][0 if order <= 10 else -1]
        n = order if order <= 10 else order-10
        name = f"prologue-{n:02}" if order <= 10 else f"discourse-{n:02}"
        entry = {"file": name + ".json", "n": n, "roman": roman, "title": title, "order": order}
        group["chapters"].append(entry)
        write(BOOK / "chapters" / entry["file"], {
            **entry, "part": part, "book_roman": "", "book_title": group["title"],
            "paragraphs": [{"id": f"p{i}", "html": p, **({"epigraph": True} if i <= opening else {})}
                           for i, p in enumerate(body, 1)],
        })
    write(BOOK / "manifest.json", {
        "book": {key: config[key] for key in ("title", "author", "translator", "source", "edition_label", "foreign_label")},
        "parts": parts,
    })


if __name__ == "__main__":
    main()
