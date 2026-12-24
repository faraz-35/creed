"""Rebuild the reading sections from Gutenberg #4363 and the editorial titles."""
import json
import re
from pathlib import Path

BOOK = Path(__file__).resolve().parents[1] / "public/books/beyond"
GROUPS = [
    (0, "Preface"), (1, "Prejudices of Philosophers"), (24, "The Free Spirit"),
    (45, "The Religious Mood"), (63, "Apophthegms and Interludes"),
    (186, "The Natural History of Morals"), (204, "We Scholars"),
    (214, "Our Virtues"), (240, "Peoples and Countries"), (257, "What Is Noble?"),
    (297, "From the Heights"),
]


def write(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def sections(source):
    body = source.split("PREFACE\n    </h2>", 1)[1].split("FROM THE HEIGHTS\n    </h2>", 1)
    # Restore the two Greek passages omitted by the e-text.
    # https://www.nietzschesource.org/eKGWB/JGB-190 and JGB-274
    prose = body[0].replace("[Greek words inserted here.]", "πρόσθε Πλάτων ὄπιθέν τε Πλάτων μέσση τε Χίμαιρα")
    prose = prose.replace("[GREEK INSERTED HERE]", "καιρός")
    texts = [[]]
    for tag, raw in re.findall(r"<(p|pre)>(.*?)</\1>", prose, re.S):
        if tag == "pre":
            text = "<br>".join(line.strip() for line in raw.strip().splitlines())
        else:
            text = " ".join(re.sub(r"<[^>]+>", "", raw).split())
        number = re.match(r"^(\d+)\. *", text)
        if number:
            assert int(number[1]) == len(texts), number[1]
            texts.append([])
            text = text[number.end():]
        if text:
            texts[-1].append(text)
    assert len(texts) == 297
    poem = body[1].split("<pre>", 1)[1].split("</pre>", 1)[0]
    stanzas = re.split(r"(?m)^ +\d+\.\s*$", poem)[1:]
    assert len(stanzas) == 15
    texts.append([f"{n}.<br>" + "<br>".join(line.strip() for line in stanza.strip().splitlines())
                  for n, stanza in enumerate(stanzas, 1)])
    return texts


def main():
    config = json.loads((BOOK / "book.json").read_text())
    texts = sections((BOOK / config["source_path"]).read_text())
    titles = (BOOK / "titles.txt").read_text().splitlines()
    assert len(titles) == len(texts)
    groups = []
    for index, (first, title) in enumerate(GROUPS):
        end = GROUPS[index + 1][0] if index + 1 < len(GROUPS) else len(texts)
        entries = []
        groups.append({"roman": "", "title": title, "chapters": entries})
        for n in range(first, end):
            special = n in (0, 297)
            name = "preface" if n == 0 else "heights" if n == 297 else f"section-{n:03}"
            entry = {"file": name + ".json", "n": 1 if special else n,
                     "roman": "" if special else str(n), "title": titles[n], "order": n + 1}
            entries.append(entry)
            write(BOOK / "chapters" / entry["file"], {
                **entry, "part": 1, "book_roman": "", "book_title": title,
                "paragraphs": [{"id": f"p{i}", "html": p} for i, p in enumerate(texts[n], 1)],
            })
    write(BOOK / "manifest.json", {
        "book": {key: config[key] for key in ("title", "author", "translator", "source", "edition_label", "foreign_label")},
        "parts": [{"n": 1, "roman": "I", "books": groups}],
    })


if __name__ == "__main__":
    main()
