"""Import Nietzsche's Twilight of the Idols from Ludovici's 1911 edition."""
import html
import json
import re
from pathlib import Path

BOOK = Path(__file__).resolve().parent.parent / "public/books/twilight"
GROUPS = [
    ("preface", "Preface", 1),
    ("maxims", "Maxims and Missiles", 44),
    ("socrates", "The Problem of Socrates", 12),
    ("reason", "“Reason” in Philosophy", 6),
    ("fable", "How the “True World” Ultimately Became a Fable", 6),
    ("morality", "Morality as the Enemy of Nature", 6),
    ("errors", "The Four Great Errors", 8),
    ("improvers", "The “Improvers” of Mankind", 5),
    ("germans", "Things the Germans Lack", 7),
    ("skirmishes", "Skirmishes in a War with the Age", 51),
    ("ancients", "Things I Owe to the Ancients", 5),
    ("hammer", "The Hammer Speaketh", 1),
]


SECTION_TITLES = {
    "maxims": "Idleness|Courage to know|Solitude|Simple truth|Limits of knowledge|Recovery|God and man|The school of life|Neighbor-love|Owning a deed|The tragic donkey|The reason for living|The rib|Followers|Posthumous authority|Modesty|Bread and Circe|Meaning and will|Virtue and advantage|Writing in secret|The tightrope|Songs|German intellect|Looking backwards|Contentment|Systems|Depth|Masculine virtues|Conscience’s teeth|Haste|Humility|The hatred of lies|Music|Walking and thinking|The psychologist’s shadow|Attacking morality|Running ahead|The actor|Imitations|The spectator|Company or solitude|The ladder|The last laugh|Happiness",
    "socrates": "The verdict on life|The value of life|Socrates’ appearance|Reason and instinct|The turn to dialectic|A weapon of last resort|Socratic irony|The contest|Athens in crisis|Reason as tyrant|The supposed cure|The last words",
    "reason": "The hatred of becoming|Heraclitus and the senses|The work of the senses|First and last things|Grammar and belief|Four propositions",
    "fable": "Plato|The Christian promise|Kant|Positivism|Abolishing the true world|Noon",
    "morality": "The passions|Uprooting desire|Spiritualization|Natural and hostile morality|Judging life|The diversity of life",
    "errors": "Cause and effect|Happiness and virtue|False causality|Imaginary causes|The need for explanations|Religion and morality|Free will|The innocence of becoming",
    "improvers": "Moral judgments|Taming|Breeding|The outcast|The means of improvement",
    "germans": "Intellect and the empire|German culture|The cost of politics|Culture and the state|Higher education|Learning to see|Learning to think",
    "skirmishes": "Impossible people|Renan|Sainte-Beuve|The Imitation of Christ|George Eliot|George Sand|The psychologist’s notebook|Art and intoxication|Idealization|Apollo and Dionysus|The artist’s instincts|Carlyle|Emerson|Anti-Darwin|The psychologist’s motives|German psychology|Courage and tragedy|Intellectual conscience|Beauty and ugliness|The image of humanity|Schopenhauer|Beauty and the will|Plato and desire|Art for art’s sake|Familiarity|Language|The beautiful picture|The objective observer|Higher schooling|The right to stupidity|Caesar’s diet|The immoralist|The value of egoism|The Christian and the anarchist|Decadence|A moral for doctors|Moral progress|Freedom|Modern institutions|The worker|A different freedom|The need for faith|Conservatism|Genius|The criminal|The philosopher’s silence|Beauty and inheritance|Return to nature|Goethe|The nineteenth century|The Dionysian faith",
    "ancients": "Roman style|The Greeks|Greek strength|Dionysian mysteries|Tragedy and recurrence",
}


def write(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def paragraphs(text):
    result = []
    for raw in re.findall(r"<p(?: [^>]*)?>(.*?)</p>", text, re.S):
        raw = re.sub(r'<span class="pagenum">.*?</span>', "", raw, flags=re.S)
        raw = re.sub(r"</?a[^>]*>", "", raw)
        raw = raw.replace("<i>", "<em>").replace("</i>", "</em>").replace("<br />", "<br>")
        content = " ".join(html.unescape(raw).split())
        if content:
            result.append({"id": f"p{len(result)+1}", "html": content})
    return result


def main():
    config = json.loads((BOOK / "book.json").read_text(encoding="utf-8"))
    source = (BOOK / config["source_path"]).read_text(encoding="utf-8")
    source = source.split('id="PREFACE">PREFACE</a></h4>', 1)[1].split('id="THE_ANTICHRIST">', 1)[0]
    parts = re.split(r'<h4><a name="[^"]+" id="[^"]+">.*?</a></h4>|<h5>HOW THE “TRUE WORLD” ULTIMATELY BECAME A FABLE</h5>', source)
    assert len(parts) == len(GROUPS)
    books = []
    order = 0
    for (slug, title, total), part in zip(GROUPS, parts):
        text = part.split('<hr class="r5"', 1)[0].split('<hr class="chap"', 1)[0]
        if slug == "fable":
            pieces = re.split(r"<p>(\d+)\. ", text)
            bodies = ["<p>" + body for body in pieces[2::2]]
        elif total == 1:
            bodies = [text]
        else:
            pieces = re.split(r'<p class="parnum">(\d+)</p>', text)
            bodies = pieces[2::2]
        if total > 1:
            assert pieces[1::2] == list(map(str, range(1, total+1))), slug
        titles = SECTION_TITLES[slug].split("|") if total > 1 else [title]
        assert len(titles) == total
        chapters = []
        books.append({"roman": "", "title": title, "chapters": chapters})
        for n, body in enumerate(bodies, 1):
            order += 1
            entry = {"file": f"{slug}-{n:02}.json", "n": n, "roman": str(n) if total > 1 else "",
                     "title": titles[n-1], "order": order}
            chapters.append(entry)
            write(BOOK / "chapters" / entry["file"], {
                **entry, "part": 1, "book_roman": "", "book_title": title,
                "paragraphs": paragraphs(body),
            })
    write(BOOK / "manifest.json", {
        "book": {key: config[key] for key in ("title", "author", "translator", "source", "edition_label", "foreign_label")},
        "parts": [{"n": 1, "roman": "I", "books": books}],
    })


if __name__ == "__main__":
    main()
