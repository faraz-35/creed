import { useEffect, useMemo, useRef, useState } from "react";
import type {
  Annotation,
  AnnotationsDoc,
  ChapterDoc,
  ChapterMeta,
} from "./types";
import { typeLabel, VOICE_LABEL } from "./types";
import { loadProgress, saveProgress } from "./App";
import Narration from "./Narration";
import { DanteMap, DanteVerse } from "./Dante";
import { FaustText } from "./Faust";
import { Journey, JavidText } from "./Javid";

const CONFIDENCE_GLYPH: Record<string, string> = {
  certain: "●",
  likely: "◐",
  uncertain: "○",
};

const PLACEMENT_LABEL: Record<string, string> = {
  inline: "inline",
  before: "before",
  after: "after",
  page: "reference pages",
};

/** Wrap the exact quote inside a rendered paragraph with a span.
 * Works across element boundaries (e.g. a quote crossing an <em>). */
function wrapQuote(
  p: HTMLElement,
  a: Annotation,
  cls: string,
  foreignLabel?: string
) {
  if (p.querySelector(`[data-aid="${a.id}"]`)) return; // idempotent
  const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => {
      let el: HTMLElement | null = n.parentElement;
      while (el && el !== p) {
        if (el.classList.contains("ann-pop") || el.classList.contains("vw-pop"))
          return NodeFilter.FILTER_REJECT;
        el = el.parentElement;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  const texts: Text[] = [];
  const starts: number[] = [];
  let cum = "";
  while (walker.nextNode()) {
    const t = walker.currentNode as Text;
    starts.push(cum.length);
    cum += t.data;
    texts.push(t);
  }
  const idx = cum.indexOf(a.quote);
  if (idx < 0) return;
  const end = idx + a.quote.length;
  let si = 0;
  while (si < texts.length - 1 && starts[si + 1] <= idx) si++;
  let ei = si;
  while (ei < texts.length - 1 && starts[ei + 1] < end) ei++;
  const range = document.createRange();
  range.setStart(texts[si], idx - starts[si]);
  range.setEnd(texts[ei], end - starts[ei]);
  const span = document.createElement("span");
  span.className = cls;
  span.setAttribute("data-aid", a.id);
  span.appendChild(range.extractContents());
  range.insertNode(span);
  if (cls === "ann-inline") {
    const pop = document.createElement("span");
    pop.className = "ann-pop";
    const chip = document.createElement("span");
    chip.className = "ann-pop-type";
    chip.textContent = `${typeLabel(a.type, foreignLabel)} · ${a.confidence}`;
    const body = document.createElement("span");
    body.className = "ann-pop-body";
    body.textContent = a.label ? `${a.label} — ${a.note}` : a.note;
    pop.append(chip, body);
    span.appendChild(pop);
  } else if (cls === "ann-vocab") {
    // dictionary-style hover card, visually quieter than editorial notes
    const pop = document.createElement("span");
    pop.className = "vw-pop";
    const word = document.createElement("span");
    word.className = "vw-word";
    word.textContent = a.label ?? a.quote;
    const def = document.createElement("span");
    def.className = "vw-def";
    def.textContent = a.note;
    if (a.render && p.lang === "fa") {
      const meaning = document.createElement("span");
      meaning.lang = "ur";
      meaning.dir = "rtl";
      meaning.textContent = a.render;
      pop.append(meaning);
    }
    pop.append(word, def);
    span.appendChild(pop);
  }
}

export default function Reader({
  book,
  file,
  flat,
  multiPart,
  foreignLabel,
  anchor,
  noteId,
}: {
  book: string;
  file: string;
  flat: ChapterMeta[];
  multiPart: boolean;
  foreignLabel?: string;
  anchor: string | null;
  noteId: string | null;
}) {
  const [doc, setDoc] = useState<ChapterDoc | null>(null);
  const [ann, setAnn] = useState<AnnotationsDoc | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pct, setPct] = useState(0);
  const [clean, setClean] = useState(false);
  const [spoilers, setSpoilers] = useState(
    () => localStorage.getItem(`creed.spoilers.${book}`) === "1"
  );
  const [revealed, setRevealed] = useState<Set<string>>(new Set());
  const [openPage, setOpenPage] = useState<Annotation | null>(null);
  const [voice, setVoice] = useState<string>("scholarly");
  const [reflectionChoice, setReflectionChoice] = useState<number | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  const idx = flat.findIndex((c) => c.file === file);
  const prev = idx > 0 ? flat[idx - 1] : null;
  const next = idx >= 0 && idx < flat.length - 1 ? flat[idx + 1] : null;

  useEffect(() => {
    setDoc(null);
    setAnn(null);
    setErr(null);
    setOpenPage(null);
    Promise.all([
      fetch(`books/${book}/chapters/${file}`).then((r) => {
        if (!r.ok) throw new Error(`chapter ${file}: ${r.status}`);
        return r.json();
      }),
      fetch(`books/${book}/annotations/${file}`)
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    ])
      .then(([d, a]) => {
        setDoc(d);
        setAnn(a);
        if (a?.reflection && a?.commentary?.correader) setVoice("correader");
        const saved = loadProgress(book);
        if (anchor) return;
        if (saved && saved.file === file && saved.pct > 0.01) {
          requestAnimationFrame(() => {
            const h =
              document.documentElement.scrollHeight - window.innerHeight;
            window.scrollTo({ top: saved.pct * h });
          });
        } else {
          window.scrollTo({ top: 0 });
        }
      })
      .catch((e) => setErr(String(e)));
  }, [book, file]);

  useEffect(() => {
    localStorage.setItem(`creed.spoilers.${book}`, spoilers ? "1" : "0");
  }, [spoilers, book]);

  // scroll: hairline progress
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const h = document.documentElement.scrollHeight - window.innerHeight;
        const p = h > 0 ? Math.min(1, window.scrollY / h) : 0;
        setPct(p);
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [file]);

  const saveTimer = useRef<number | undefined>(undefined);
  useEffect(() => {
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(
      () => saveProgress(book, file, pct),
      400
    ) as unknown as number;
    return () => window.clearTimeout(saveTimer.current);
  }, [pct, book, file]);

  // reading keys
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector("dialog[open]") || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "j")
        window.scrollBy({
          top: window.innerHeight * 0.7,
          behavior: "smooth",
        });
      else if (e.key === "k")
        window.scrollBy({
          top: -window.innerHeight * 0.7,
          behavior: "smooth",
        });
      else if (e.key === "n" && next)
        location.hash = `#/b/${book}/c/${next.file}`;
      else if (e.key === "p" && prev)
        location.hash = `#/b/${book}/c/${prev.file}`;
      else if (e.key === "a") setClean((v) => !v);
      else if (e.key === "s") setSpoilers((v) => !v);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, book]);

  const byAnchor = useMemo(() => {
    const m = new Map<string, Annotation[]>();
    if (!ann) return m;
    for (const a of ann.annotations) {
      const list = m.get(a.anchor) ?? [];
      list.push(a);
      m.set(a.anchor, list);
    }
    return m;
  }, [ann]);

  // inline + page-link spans: DOM post-processing after render
  useEffect(() => {
    const container = bodyRef.current;
    if (!container || !doc) return;
    if (clean || !ann) return;
    for (const a of ann.annotations) {
      if (a.placement !== "inline" && a.placement !== "page") continue;
      const p = container.querySelector<HTMLElement>(
        `[data-pid="${a.anchor}"]`
      );
      if (!p) continue;
      const cls =
        a.placement === "page"
          ? "ann-page-link"
          : a.type === "vocab"
            ? "ann-vocab"
            : "ann-inline";
      wrapQuote(p, a, cls, foreignLabel);
    }
    const onClick = (e: MouseEvent) => {
      const t = (e.target as HTMLElement).closest(
        ".ann-inline, .ann-page-link, .ann-vocab"
      );
      if (!t || window.getSelection()?.toString()) return;
      const id = t.getAttribute("data-aid");
      const a = ann.annotations.find((x) => x.id === id);
      if (!a) return;
      if (a.placement === "page") {
        setOpenPage(a);
      } else {
        if (book === "javid" || book === "asrar") {
          container.querySelectorAll(".persian .open").forEach(other => {
            if (other !== t) other.classList.remove("open");
          });
        }
        t.classList.toggle("open");
        e.stopPropagation();
      }
    };
    container.addEventListener("click", onClick);
    return () => {
      container.removeEventListener("click", onClick);
      for (const paragraph of doc.paragraphs) {
        const element = container.querySelector<HTMLElement>(
          `[data-pid="${paragraph.id}"]`
        );
        if (element) element.innerHTML = paragraph.html;
      }
    };
  }, [doc, ann, clean, foreignLabel, book]);

  useEffect(() => {
    if (!anchor || !doc || !bodyRef.current) return;
    const paragraph = bodyRef.current.querySelector<HTMLElement>(`[data-pid="${CSS.escape(anchor)}"]`);
    if (!paragraph) return;
    const note = ann?.annotations.find(a => a.id === noteId && a.anchor === anchor);
    const mark = note && paragraph.querySelector<HTMLElement>(`[data-aid="${CSS.escape(note.id)}"]`);
    const target = mark || paragraph;
    target.classList.add("search-target");
    if (note?.placement === "page") setOpenPage(note);
    else if (mark) mark.classList.add("open");
    const frame = requestAnimationFrame(() => target.scrollIntoView({ block: "center" }));
    return () => {
      cancelAnimationFrame(frame);
      target.classList.remove("search-target");
    };
  }, [anchor, noteId, doc, ann]);

  if (err)
    return (
      <div className="page-error">
        couldn’t load this chapter — <code>{err}</code>
      </div>
    );
  if (!doc) return <div className="page-loading">…</div>;

  const voices = Object.keys(ann?.commentary ?? {}).filter(
    (v) => (ann?.commentary[v] ?? []).length > 0
  );

  const placementCounts = ann
    ? (["inline", "before", "after", "page"] as const)
        .map((pl) => ({
          pl,
          n: ann.annotations.filter((a) => a.placement === pl).length,
        }))
        .filter((x) => x.n > 0)
    : [];

  const hasHeading = doc.paragraphs[0]?.id === "heading";
  const body = hasHeading ? doc.paragraphs.slice(1) : doc.paragraphs;
  const verse = book === "science" && /^(prelude-|song-|opening-4)/.test(file);
  const vocabN = ann
    ? ann.annotations.filter((a) => a.type === "vocab").length
    : 0;

  const pageHidden =
    openPage &&
    openPage.spoiler &&
    !spoilers &&
    !revealed.has(openPage.id);

  return (
    <>
      <div className="progress-hairline" style={{ width: `${pct * 100}%` }} />
      <div className="reader" data-book={book} data-file={file} ref={bodyRef}>
        <div className="chapter-col">
          <header className="chapter-head">
            {doc.book_title !== doc.title && (
              <div className="book-label">
                {multiPart && (book === "faust"
                  ? `Part ${doc.part === 1 ? "I" : "II"} · `
                  : `Part ${doc.part} · `)}
                {doc.book_roman && doc.book_roman + ". "}
                {doc.book_title}{book === "dante" && " · Canto " + doc.roman}
              </div>
            )}
            <h1 className="chapter-title">
              {book !== "dante" && doc.roman && <span className="chapter-roman">{doc.roman}. </span>}
              {hasHeading ? (
                <span data-pid="heading" dangerouslySetInnerHTML={{ __html: doc.paragraphs[0].html }} />
              ) : doc.title}
            </h1>
            {book === "dante" && <DanteMap flat={flat} order={doc.order} />}
            {(book === "javid" || book === "asrar") && doc.persianTitle && <>
              <div lang="fa" dir="rtl" className="javid-heading">{doc.persianTitle}</div>
              {book === "javid" && <Journey flat={flat} order={doc.order} />}
            </>}
            {ann && (
              <button className="pill reading-mode" onClick={() => setClean((v) => !v)}>
                {clean ? "Show notes" : "Clean reading"}
              </button>
            )}
            {ann && !clean && placementCounts.length > 0 && (
              <div className="notes-count">
                {ann.annotations.length} {ann.annotations.length === 1 ? "note" : "notes"} —{" "}
                {[
                  ...placementCounts.filter(x => x.pl !== "inline" || x.n > vocabN).map((x) =>
                    x.pl === "inline"
                      ? `${x.n - vocabN} inline`
                      : `${x.n} ${x.pl === "page" && x.n === 1 ? "reference page" : PLACEMENT_LABEL[x.pl]}`
                  ),
                  ...(vocabN > 0 ? [`${vocabN} word meaning${vocabN === 1 ? "" : "s"}`] : []),
                ].join(" · ")}
                {ann.annotations.some((a) => a.spoiler) && !spoilers
                  ? " · one reference page hides a spoiler (s to reveal all)"
                  : ""}
              </div>
            )}
          </header>

          {book === "zarathustra" && (
            <Narration file={file} paragraphs={doc.paragraphs} reader={bodyRef} clean={clean} />
          )}
          <div className={"chapter-body" + (clean ? " clean" : "") + (verse ? " verse" : "")}>
            {(book === "javid" || book === "asrar") && doc.urduPages ? <JavidText book={book} doc={doc} /> : book === "dante" ? <DanteVerse lines={body} /> : book === "faust" ? <FaustText paragraphs={body} /> : body.map((p, i) => {
              const notes = byAnchor.get(p.id) ?? [];
              const before = notes.filter((a) => a.placement === "before");
              const after = notes.filter((a) => a.placement === "after");
              return (
                <div key={p.id} className="para-wrap">
                  {!clean &&
                    before.map((a) => (
                      <NoteBlock
                        key={a.id}
                        a={a}
                        kind="before"
                        foreignLabel={foreignLabel}
                      />
                    ))}
                  {p.speaker && <span className="speaker-label">{p.speaker}</span>}
                  <p
                    className={p.speaker ? "reply" : p.epigraph ? "opening-quote" : i === 0 || body[i - 1]?.epigraph ? "first" : undefined}
                    data-pid={p.id}
                    data-line={book === "paradise" ? i * 8 + 1 : undefined}
                    dangerouslySetInnerHTML={{ __html: p.html }}
                  />
                  {!clean &&
                    after.map((a) => (
                      <NoteBlock
                        key={a.id}
                        a={a}
                        kind="after"
                        foreignLabel={foreignLabel}
                      />
                    ))}
                </div>
              );
            })}
          </div>

          {ann && !clean && voices.length > 0 && (
            <section className="commentary">
              <div className="commentary-rule" />
              <div className="commentary-head">
                <span className="overline">Commentary</span>
                {voices.length > 1 && (
                  <div className="voice-pills">
                    {voices.map((v) => (
                      <button
                        key={v}
                        className={"pill" + (voice === v ? " on" : "")}
                        onClick={() => setVoice(v)}
                      >
                        {VOICE_LABEL[v] ?? v}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {(ann.commentary[voice] ?? ann.commentary[voices[0]] ?? []).map(
                (para, i) => (
                  <p key={i}>{para}</p>
                )
              )}
            </section>
          )}

          {ann?.reflection && !clean && (
            <section className="reflection">
              <span className="overline">Pause and think</span>
              <h2>{ann.reflection.question}</h2>
              <div className="reflection-options">
                {ann.reflection.options.map((option, i) => (
                  <button
                    key={i}
                    className={"reflection-option" + (reflectionChoice === i ? " selected" : "")}
                    aria-pressed={reflectionChoice === i}
                    onClick={() => setReflectionChoice(i)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              {reflectionChoice !== null && (
                <p className="reflection-feedback" aria-live="polite">
                  {ann.reflection.options[reflectionChoice].feedback}
                </p>
              )}
            </section>
          )}
          {ann?.sources && !clean && (
            <details className="section-sources">
              <summary>Sources &amp; further reading</summary>
              <ul>
                {ann.sources.map((source) => (
                  <li key={source.url}>
                    <a href={source.url} target="_blank" rel="noreferrer">{source.label}</a>
                  </li>
                ))}
              </ul>
            </details>
          )}

          <nav className="chapter-nav">
            {prev ? (
              <a className="nav-link prev" href={`#/b/${book}/c/${prev.file}`}>
                <span className="nav-dir">← p</span>
                <span className="nav-title">{prev.title}</span>
              </a>
            ) : (
              <span />
            )}
            {next ? (
              <a className="nav-link next" href={`#/b/${book}/c/${next.file}`}>
                <span className="nav-dir">n →</span>
                <span className="nav-title">{next.title}</span>
              </a>
            ) : (
              <span />
            )}
          </nav>
        </div>
      </div>

      {openPage && (
        <div className="overlay" onClick={() => setOpenPage(null)}>
          <div className="page-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="page-head">
              <span className="overline">
                {typeLabel(openPage.type, foreignLabel)} · reference page
              </span>
              <button className="icon-btn" onClick={() => setOpenPage(null)}>
                ✕
              </button>
            </div>
            <h2 className="page-title">{openPage.title ?? openPage.label}</h2>
            <div className="page-meta">
              <span className="confidence" title="confidence">
                {CONFIDENCE_GLYPH[openPage.confidence]}{" "}
                {openPage.confidence}
              </span>
            </div>
            <blockquote className="note-quote">“{openPage.quote}”</blockquote>
            {openPage.type === "foreign" && openPage.original && (
              <div className="foreign-block">
                <div className="foreign-original">{openPage.original}</div>
                {openPage.render && (
                  <div className="foreign-render">“{openPage.render}”</div>
                )}
              </div>
            )}
            <div className={"page-body" + (pageHidden ? " hidden" : "")}>
              {openPage.note.split("\n\n").map((t, i) => (
                <p key={i}>{t}</p>
              ))}
            </div>
            {pageHidden && (
              <button
                className="reveal-btn"
                onClick={() =>
                  setRevealed((s) => new Set(s).add(openPage.id))
                }
              >
                reveal spoiler
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function NoteBlock({
  a,
  kind,
  foreignLabel,
}: {
  a: Annotation;
  kind: "before" | "after";
  foreignLabel?: string;
}) {
  return (
    <div className={"note-block " + kind}>
      <div className="note-block-head">
        <span className="nb-kind">
          {kind === "before" ? "before you read" : "after you read"}
        </span>
        <span className={"chip t-" + a.type}>
          {typeLabel(a.type, foreignLabel)}
        </span>
        <span className="confidence" title={"confidence: " + a.confidence}>
          {CONFIDENCE_GLYPH[a.confidence]}
        </span>
      </div>
      {a.label && <div className="note-block-label">{a.label}</div>}
      <div className="note-block-body">{a.note}</div>
    </div>
  );
}
