"""Split Gutenberg 52124 into prose sections and individual poems."""

import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "public/books/science"
config = json.loads((ROOT / "book.json").read_text())
source = (ROOT / config["source_path"]).read_text()
source = re.sub(
    r'<span class="pagenum">.*?</span>|<div class="footnote">.*?</div>|<a [^>]*class="fnanchor">.*?</a>',
    "",
    source,
    flags=re.S,
)
source = re.sub(r'<p class="pagenum">.*?</p>', "", source, flags=re.S)
# Repair broken heading separators and obvious transcription slips in the e-text.
source = (
    source.replace("Last Words.</i>-", "Last Words.</i>—")
    .replace("Artists.</i>I think", "Artists.</i>—I think")
    .replace("No Altruism!</i>/", "No Altruism!</i>")
    .replace("With, the Multitude", "With the Multitude")
    .replace(
        "Injuring with ones best Qualities.</i>&mdash;Out strong",
        "Injuring with one's best Qualities.</i>&mdash;Our strong",
    )
    .replace("Homerr</i>", "Homer</i>")
    .replace('unto death"?[2]', 'unto death"?')
    .replace("Plaudite amid,", "Plaudite amici,")
    .replace("Socrates.&mdash;</i>-I", "Socrates.&mdash;</i>I")
    .replace("Epilogue.</i>&mdash;-But", "Epilogue.</i>&mdash;But")
)
source = source.replace("6l.</p>", "61.</p>").replace("<p>>", "<p>")
parts = re.split(
    r'<h[34]><a name="(?:PREFACE_TO_THE_SECOND_EDITION|JEST_RUSE_AND_REVENGE|BOOK_\w+|APPENDIX)".*?</h[34]>',
    source,
)[1:]
assert len(parts) == 8
groups = []
order = 0
(ROOT / "chapters").mkdir(exist_ok=True)


def write(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")


def group(title):
    groups.append(dict(roman="", title=title, chapters=[]))


def clean(raw):
    raw = re.sub(r"<br\s*/?>", "\n", " ".join(raw.split()))
    raw = re.sub(r"<(?!/?i>)[^>]+>", "", raw)
    return html.unescape(raw).replace("<i>", "<em>").replace("</i>", "</em>").strip()


def plain(s):
    return re.sub("<[^>]*>", "", s)


def add(key, n, title, paragraphs):
    global order
    order += 1
    entry = dict(
        file=key + ".json", n=n or 1, roman=str(n or ""), title=title, order=order
    )
    groups[-1]["chapters"].append(entry)
    assert paragraphs and title, key
    rows = [dict(id=f"p{i}", html=p) for i, p in enumerate(paragraphs, 1)]
    if key.startswith("section-"):
        rows.insert(0, dict(id="heading", html=title))
    write(
        ROOT / "chapters" / entry["file"],
        dict(
            **entry,
            part=1,
            book_roman="",
            book_title=groups[-1]["title"],
            paragraphs=rows,
        ),
    )


def prose(raw):
    return [
        p.replace("\n", "<br>")
        for p in map(clean, re.findall(r"<p\b[^>]*>(.*?)</p>", raw, re.S))
        if p
    ]


def stanzas(s):
    return [
        "<br>".join(line.strip() for line in p.splitlines())
        for p in re.split(r"\n\s*\n", s.strip())
        if p.strip()
    ]


def poems(raw, prelude):
    text = clean(re.sub("<h5>.*?</h5>", "", raw).split("<hr")[0])
    pattern = r"(?m)^ *(\d+)\. *$" if prelude else r"(?m)^ *([A-Z][A-Z '.-]+) *$"
    split = re.split(pattern, text)
    assert not split[0].strip() and len(split) == (127 if prelude else 27), (
        split[0],
        len(split),
    )
    for i, (head, body) in enumerate(zip(split[1::2], split[2::2]), 1):
        if prelude:
            assert int(head) == i
            title, body = body.strip().split("\n", 1)
            add(
                f"prelude-{i:02}",
                i,
                plain(title).strip().rstrip(".").strip(),
                stanzas(body),
            )
        else:
            title = head.strip().rstrip(".").title().replace("'S", "'s")
            add(f"song-{i:02}", i, title, stanzas(body))


group("Preface to the Second Edition")
numbers = re.compile(r'<p(?: class="parnum")? *>(\d+)\.</p>')
preface = numbers.split(parts[0])
for i, title in enumerate(
    [
        "Convalescence",
        "The Body Behind a Philosophy",
        "The Great Pain",
        "The Art of Surfaces",
    ],
    1,
):
    assert int(preface[2 * i - 1]) == i
    add(f"preface-{i}", i, title, prose(preface[2 * i]))
group("Jest, Ruse and Revenge · A Prelude in Rhyme")
poems(parts[1], True)
count = 0
for j, title in enumerate(
    [
        "Book I",
        "Book II",
        "Book III",
        "Book IV · Sanctus Januarius",
        "Book V · We Fearless Ones",
    ]
):
    group(title)
    split = numbers.split(parts[j + 2])
    opening = prose(split[0])
    if opening:
        add(
            f"opening-{j + 1}",
            0,
            "Sanctus Januarius" if j == 3 else "Turenne’s Epigraph",
            opening,
        )
    for number, body in zip(split[1::2], split[2::2]):
        count += 1
        assert int(number) == count, (number, count)
        ps = prose(body)
        heading, separator, body = ps[0].partition("—")
        assert separator and len(heading) < 100
        if heading.count("<em>") > heading.count("</em>"):
            body = body[5:] if body.startswith("</em>") else "<em>" + body
        first = plain(heading).strip().rstrip(".")
        ps[0] = body.strip()
        assert ps[0]
        add(f"section-{count:03}", count, first, ps)
assert count == 383
group("Songs of Prince Free-as-a-Bird")
poems(parts[-1], False)
write(
    ROOT / "manifest.json",
    dict(
        book={
            k: config[k]
            for k in (
                "title",
                "author",
                "translator",
                "source",
                "edition_label",
                "foreign_label",
            )
        },
        parts=[dict(n=1, roman="I", books=groups)],
    ),
)
