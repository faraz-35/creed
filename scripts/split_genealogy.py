#!/usr/bin/env python3
"""Import the preface and all three essays from Gutenberg's Samuel HTML edition."""
import html
import json
import re
from pathlib import Path

BOOK = Path(__file__).resolve().parent.parent / "public/books/genealogy"
PREFACE_TITLES = [
    "Strangers to ourselves",
    "The roots of a philosophy",
    "Where do good and evil come from?",
    "A conversation with Paul Rée",
    "The value of pity",
    "Questioning moral values",
    "How to investigate morality",
    "The art of slow reading",
]


FIRST_ESSAY_TITLES = [
    "The English psychologists",
    "Who first called themselves good?",
    "The problem of forgetting",
    "Rank and the language of goodness",
    "Names for the noble",
    "Priests and purity",
    "The reversal of values",
    "Love and revenge",
    "The free spirit interrupts",
    "Ressentiment and its creations",
    "The noble enemy and the beast of prey",
    "Weariness of humanity",
    "The lambs and the birds of prey",
    "The workshop of ideals",
    "The pleasures of judgment",
    "Rome against Judea",
    "The value of a moral code",
]


SECOND_ESSAY_TITLES = [
    "The animal that can promise",
    "The sovereign individual",
    "The price of memory",
    "Guilt and debt",
    "The creditor’s satisfaction",
    "Cruelty as a festival",
    "The meaning of suffering",
    "Measuring and exchanging",
    "The community as creditor",
    "The freedom to show mercy",
    "Justice and revenge",
    "Origins and purposes",
    "The many uses of punishment",
    "Does punishment produce guilt?",
    "The prisoner’s judgment",
    "The turn inward",
    "The founding of the state",
    "The pleasure of self-denial",
    "Debts to the ancestors",
    "Debt to God",
    "The creditor’s sacrifice",
    "The will to be guilty",
    "The gods as a defense against guilt",
    "A different use of bad conscience",
    "Zarathustra the godless",
]


THIRD_ESSAY_TITLES = [
    "What do ascetic ideals mean?",
    "Wagner and chastity",
    "The turn to Parsifal",
    "The artist and his creation",
    "The artist’s need for authority",
    "Beauty and disinterested pleasure",
    "The philosopher’s conditions for thinking",
    "Poverty, humility and chastity",
    "The philosopher in disguise",
    "The priestly mask",
    "The ascetic priest’s valuation of life",
    "Perspectivism and objectivity",
    "Life against itself",
    "The sick and the healthy",
    "Redirecting resentment",
    "The treatment of suffering",
    "The search for relief",
    "Work, kindness and the herd",
    "The guilty sufferer",
    "The excess of feeling",
    "The cost of the cure",
    "Reading the Testaments",
    "Science and the ascetic ideal",
    "Faith in the value of truth",
    "Art, science and the ideal",
    "Historians and spectators",
    "Truthfulness turns on itself",
    "The will to nothingness",
]


def write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main():
    config = json.loads((BOOK / "book.json").read_text(encoding="utf-8"))
    source = (BOOK / config["source_path"]).read_text(encoding="utf-8")
    preface = source.split('id="PREFACE">PREFACE.</a></h4>', 1)[1].split('<hr class="chap"', 1)[0]
    essay = source.split('id="FIRST_ESSAY">FIRST ESSAY.</a></h5>', 1)[1].split('<hr class="chap"', 1)[0]
    second = source.split('id="SECOND_ESSAY">SECOND ESSAY.</a></h5>', 1)[1].split('<hr class="r5"', 1)[0]
    third = source.split('id="THIRD_ESSAY">THIRD ESSAY.</a></h5>', 1)[1].split('<hr class="R5"', 1)[0]
    groups = [
        split_group(preface, "preface", "Preface", config["title"], PREFACE_TITLES, 0),
        split_group(essay, "essay-1", "First essay", "“Good and Evil,” “Good and Bad”", FIRST_ESSAY_TITLES, len(PREFACE_TITLES)),
        split_group(second, "essay-2", "Second essay", "“Guilt,” “Bad Conscience,” and the Like",
                    SECOND_ESSAY_TITLES, len(PREFACE_TITLES) + len(FIRST_ESSAY_TITLES)),
        split_group(third, "essay-3", "Third essay", "What Is the Meaning of Ascetic Ideals?",
                    THIRD_ESSAY_TITLES, len(PREFACE_TITLES) + len(FIRST_ESSAY_TITLES) + len(SECOND_ESSAY_TITLES)),
    ]
    write(BOOK / "manifest.json", {
        "book": {key: config[key] for key in ("title", "author", "translator", "source", "edition_label", "foreign_label")},
        "parts": [{"n": 1, "roman": "I", "books": groups}],
    })


def split_group(text, prefix, label, title, titles, offset):
    sections = re.split(r'<p class="parnum">(\d+)\.?</p>', text)
    assert sections[1::2] == list(map(str, range(1, len(titles) + 1))), f"Unexpected {label} structure"
    chapters = []
    group = {"roman": label, "title": title, "chapters": chapters}
    for number, body in zip(sections[1::2], sections[2::2]):
        paragraphs = []
        has_epigraph = number == "1" and "<blockquote>" in sections[0]
        if has_epigraph:
            body = sections[0].split("<blockquote>", 1)[1].split("</blockquote>", 1)[0] + body
        for raw in re.findall(r"<p>(.*?)</p>", body, re.S):
            raw = re.sub(r'<span class="pagenum">.*?</span>', "", raw, flags=re.S)
            raw = re.sub(r'<span[^>]*>|</span>', "", raw)
            raw = re.sub(r"</?a[^>]*>", "", raw)
            raw = re.sub(r"<br\s*/?>", "<br>" if prefix in ("essay-2", "essay-3") else " ", raw)
            raw = raw.replace("<i>", "<em>").replace("</i>", "</em>")
            raw = raw.replace("<b>", "<strong>").replace("</b>", "</strong>")
            content = " ".join(html.unescape(raw).split())
            if content:
                paragraph = {"id": f"p{len(paragraphs) + 1}", "html": content}
                if has_epigraph and not paragraphs:
                    paragraph["epigraph"] = True
                paragraphs.append(paragraph)
        n = int(number)
        entry = {"file": f"{prefix}-{n:02}.json", "n": n, "roman": number, "title": titles[n-1], "order": offset + n}
        chapters.append(entry)
        write(BOOK / "chapters" / entry["file"], {
            **entry, "part": 1, "book_roman": group["roman"], "book_title": group["title"], "paragraphs": paragraphs
        })
    return group


if __name__ == "__main__":
    main()
