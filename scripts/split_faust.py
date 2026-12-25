"""Rebuild Faust from cached Wikisource HTML. Use uv run scripts/split_faust.py."""

# /// script
# dependencies = ["beautifulsoup4"]
# ///
from pathlib import Path
import html, json, re, subprocess, time
from bs4 import BeautifulSoup

root = Path(__file__).resolve().parents[1] / "public/books/faust"
cache = Path.home() / ".cache/creed/faust"
cache.mkdir(parents=True, exist_ok=True)


def write(p, d):
    p.write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n")


def rows(i, url):
    p = cache / str(i)
    if not p.exists():
        raw = subprocess.check_output(["curl", "--retry", "4", "-fsSL", url])
        p.write_bytes(raw)
        time.sleep(1)
    soup = BeautifulSoup(p.read_text(), "html.parser")
    for x in soup.select(
        "style, .pagenum, sup, .mw-references-wrap, .mw-editsection, .thumb, figure"
    ):
        x.decompose()
    out = []
    for b in soup.select(".prp-pages-output"):
        if "Photogravure" in b.text:
            continue
        for br in b.select("br"):
            br.replace_with(" ")
        for x in b.select(".ws-poem-line, p"):
            if x.select_one(".ws-poem-line") or x.find_parent("li"):
                continue
            raw = x.text.replace("\u200b", "").replace("\u00ad", "")
            t = " ".join(raw.split())
            if not t:
                continue
            style = x.get("class", [])
            ind = len(raw) - len(raw.lstrip("\u2003"))
            st = x.find_parent(class_="ws-poem-stanza")
            first = st and st.select_one(".ws-poem-line") == x
            k = (
                "p"
                if x.name == "p"
                else "c"
                if "ws-poem-center" in style
                else "r"
                if "ws-poem-right" in style
                else "v"
            )
            it = sum(len(z.text.strip()) for z in x.select("i"))
            out.append([k, ind, bool(first), it, t])
    assert out, url
    return out


# The long third act and the end of the fifth change sets without new scene numbers.
cuts = {
    43: [
        ("[Inner court", "The Castle Courtyard"),
        ("[The scene is entirely changed", "Arcadia"),
    ],
    49: [
        ("Deep Night.", "Deep Night"),
        ("Enter Four Gray Women.", "The Four Gray Women"),
    ],
    50: [("Burial.", "Burial")],
}
groups = {
    1: "Overture",
    4: "Act I",
    7: "Act II",
    11: "Act III",
    20: "Act IV",
    26: "Act V",
    29: "Act I",
    36: "Act II",
    43: "Act III",
    44: "Act IV",
    47: "Act V",
}


def join(left, right):
    if (
        left.endswith("-")
        and (right[:1].islower() or right.startswith("ELES"))
        and not left.endswith(("Commander-", "horror-", "bird-"))
    ):
        return left[:-1] + right
    return left + " " + right


def format_lines(lines, i):
    result = []

    def push(kind, t, ind=0, gap=False):
        if not t:
            return
        p = dict(
            id="p" + str(len(result) + 1), kind=kind, html=html.escape(t, quote=False)
        )
        if ind:
            p["indent"] = min(ind, 6)
        if gap:
            p["gap"] = True
        result.append(p)

    j = 0
    while j < len(lines):
        k, ind, gap, it, t = lines[j]
        j += 1
        if t == "END OF VOLUME I.":
            continue
        t = t.replace("Faust relining in", "Faust reclining in").replace(
            "Prive Council", "Privy Council"
        )
        t = t.replace("MEPHISTOHPELES", "MEPHISTOPHELES").replace("SIEBEIL.", "SIEBEL.")
        t = t.replace("Who many on man's", "Who may on man's").replace(
            "be hold, and further", "be bold, and further"
        ).replace("man is season due", "man in season due").replace("Parisaic scorn", "Pharisaic scorn")
        if i == 32 and j == 1:
            t = " ".join(row[-1] for row in lines[:3])
            j = 3
            k = "c"
        if re.match(r"^(?:[A-ZÆŒÄÜÖÉ]{2}|A [A-Z]{2})", t) and t not in (
            "TWILIGHT.",
            "CLASSICAL WALPURGIS NIGHT.",
        ):
            while j < len(lines) and t.count("(") > t.count(")"):
                t = join(t, lines[j][-1])
                j += 1
            who, sep, aside = t.partition(" (")
            push("speaker", who.removesuffix("."))
            if sep:
                push("aside", "(" + aside)
        elif (
            k in ("c", "r")
            or t.startswith("[")
            or (k == "p" and i != 26)
            or (
                it
                and it >= len(t) * 0.7
                and i != 23
                and "[" not in t
                and not t.startswith("Eritis")
            )
            or t.startswith("(To Mephistopheles")
        ):
            # A hanging inset in the printed edition continues a single direction.
            while j < len(lines):
                nk, ni, ng, nit, nt = lines[j]
                if (
                    nk == "v"
                    and (ni > ind or nt == "hand The Astrologer.")
                    and (nit or nt == "Mephistopheles." or t.endswith("-"))
                    and not nt.startswith("[")
                    and not t.endswith((".", "]"))
                ):
                    pass
                elif (
                    nk == "c"
                    and k == "c"
                    and not t.endswith((".", "!", "?"))
                    and not nt.isupper()
                ):
                    pass
                else:
                    break
                t = join(t, nt)
                j += 1
            push("stage", t.removeprefix("[").strip())
        elif k == "p":
            for part in re.split(r"(\[[^]]+\])", t):
                if part.startswith("["):
                    push("stage", part[1:-1])
                else:
                    push("prose", part.strip())
        else:
            text, sep, action = t.partition("[")
            push(
                "line",
                text.rstrip(),
                ind,
                gap and bool(result) and result[-1]["kind"] == "line",
            )
            if sep:
                push("stage", action)
    return result


def main():
    config = json.loads((root / "book.json").read_text())
    parts = []
    order = 0
    for i, url, label in json.loads((root / config["source_path"]).read_text()):
        if i in (1, 29):
            part = dict(n=len(parts) + 1, roman="I" if i == 1 else "II", books=[])
            parts.append(part)
        if i in groups:
            group = dict(roman="", title=groups[i], chapters=[])
            part["books"].append(group)
        lines = rows(i, url)
        if i == 26:
            lines[0] = ["c", 0, False, 0, "Faust, Mephistopheles."]
        elif i == 25:
            lines[0] = [
                "c",
                0,
                False,
                0,
                "Oberon and Titania’s Golden Wedding · Intermezzo",
            ]
        elif i == 38:
            lines = lines[1:2] + lines[:1] + lines[2:]
        if i in (1, 2, 3):
            lines = lines[2:]
        elif i not in (25, 26):
            while lines[0][-1] in ("Faust", "A Tragedy", "Faust: A Tragedy") or lines[
                0
            ][-1].startswith("ACT "):
                lines.pop(0)
            assert lines[0][-1].startswith("Scene"), (i, lines[0])
            lines.pop(0)
            if i in (31, 36, 37, 42, 43, 44):
                lines = lines[{37: 2}.get(i, 1) :]
        title = label.split(": ")[-1].rstrip(".")
        title = {
            13: "The Neighbours’ House",
            31: "Spacious Hall, Adjoining Rooms Prepared for a Masquerade",
            36: "A High-Vaulted, Narrow Gothic Chamber",
            37: "Laboratory, after the Fashion of the Middle Ages",
            38: "Classical Walpurgis Night · Pharsalian Fields",
            42: "Rocky Bays of the Ægean Sea",
            43: "The Palace of Menelaus at Sparta",
            44: "A High Mountain Region",
            50: "Great Forecourt of the Palace",
        }.get(i, title).replace("'", "’")
        settings = {
            36: "Formerly Faust’s, unaltered.",
            37: "A quantity of useless apparatus, for fantastic purposes.",
            42: "The Moon pausing in the Zenith.",
            44: "Strong, jagged, rocky peaks.",
            50: "Torches.",
        }
        if i in settings:
            lines.insert(0, ["c", 0, False, 0, settings[i]])
        starts = [(0, title)] + [
            (next(j for j, r in enumerate(lines) if r[-1].startswith(key)), name)
            for key, name in cuts.get(i, [])
        ]
        for n, (start, name) in enumerate(starts):
            order += 1
            end = starts[n + 1][0] if n + 1 < len(starts) else len(lines)
            seg = lines[start:end]
            if name in ("Deep Night", "Burial"):
                seg = seg[1:]
            paras = format_lines(seg, i)
            assert paras and max(len(p["html"]) for p in paras) < 1500, i
            meta = dict(
                file=f"scene-{order:02}.json",
                n=order,
                roman="",
                title=name,
                order=order,
            )
            group["chapters"].append(meta)
            write(
                root / "chapters" / meta["file"],
                dict(
                    **meta,
                    part=part["n"],
                    book_title=group["title"],
                    book_roman="",
                    source=url,
                    paragraphs=paras,
                ),
            )
    assert order == 56
    write(
        root / "manifest.json",
        dict(
            book={
                k: config[k]
                for k in ("title", "author", "translator", "source", "edition_label")
            },
            parts=parts,
        ),
    )


if __name__ == "__main__":
    main()
