import { useEffect, useMemo, useState } from "react";
import type { Catalog, CatalogEntry } from "./types";
import "./search.css";

type Chapter = {
  file: string;
  title: string;
  roman: string;
  group: string;
  paragraphs: { id: string; text: string }[];
  notes: { id: string; anchor: string; quote: string; text: string; spoiler: boolean }[];
};

type Passage = {
  key: string;
  book: CatalogEntry;
  location: string;
  url: string;
  text: string;
  note?: string;
  quote?: string;
  spoiler?: boolean;
  terms: string;
};

const normalize = (s: string) => s.toLowerCase().normalize("NFD")
  .replace(/\p{M}/gu, "").replace(/[’‘]/g, "'").replace(/\s+/g, " ");

async function loadBook(book: CatalogEntry): Promise<Passage[]> {
  const response = await fetch(`search/${book.id}.json`);
  if (!response.ok) throw new Error(book.title);
  const chapters: Chapter[] = await response.json();
  return chapters.flatMap(chapter => {
    const { file, title, group, roman, paragraphs, notes } = chapter;
    const location = [group !== title && group, [roman, title].filter(Boolean).join(". ")]
      .filter(Boolean).join(" · ");
    const base = `#/b/${book.id}/c/${file}`;
    const passages: Passage[] = [];
    for (const [i, p] of paragraphs.entries()) {
      const text = p.text.trim();
      if (!text) continue;
      const id = `${book.id}/${file}/${p.id}`;
      const url = `${base}?at=${encodeURIComponent(p.id)}`;
      const context = book.id === "dante"
        ? paragraphs.slice(Math.floor(i / 3) * 3, Math.floor(i / 3) * 3 + 3).map(line => line.text).join("\n")
        : text;
      if (book.id !== "dante" || i % 3 === 0) {
        const title = i === 0 ? location : "";
        passages.push({
          key: id, book, location, url, text: context,
          terms: normalize(`${title} ${context}`),
        });
      }
      for (const note of notes.filter(n => n.anchor === p.id)) {
        passages.push({
          key: `${id}/${note.id}`, book, location, text: context,
          url: `${url}&note=${encodeURIComponent(note.id)}`,
          note: note.text, quote: note.quote, spoiler: note.spoiler,
          terms: normalize(`${note.quote} ${note.text}`),
        });
      }
    }
    return passages;
  });
}

// A search session keeps the downloaded books available when returning from a passage.
const indexes = new Map<string, Promise<Passage[]>>();
function getIndex(book: CatalogEntry) {
  if (!indexes.has(book.id)) {
    indexes.set(book.id, loadBook(book).catch(error => {
      indexes.delete(book.id);
      throw error;
    }));
  }
  return indexes.get(book.id)!;
}

function Excerpt({ text, query, full }: { text: string; query: string; full?: boolean }) {
  const start = query ? normalize(text).indexOf(query) : -1;
  const end = start + query.length;
  const from = full ? 0 : Math.max(0, start - 105);
  const to = full ? text.length : Math.min(text.length, Math.max(end, 0) + 175);
  return <>{from > 0 && "…"}{start < 0 ? text.slice(from, to) : <>
    {text.slice(from, start)}<mark>{text.slice(start, end)}</mark>{text.slice(end, to)}
  </>}{to < text.length && "…"}</>;
}

function Result({ passage, query, selected, onSelect, replacing }: {
  passage: Passage;
  query: string;
  selected: boolean;
  replacing: boolean;
  onSelect: () => void;
}) {
  const { book, location, url, text, quote, note } = passage;
  return <article className="search-result">
    <div className="result-meta">
      <a href={url}>{book.title}</a>
      <span>{location}{note && " · Note"}</span>
    </div>
    <p>{note ? <><strong>{quote}</strong> · <Excerpt text={note} query={query} /></>
      : <Excerpt text={text} query={query} />}</p>
    <div className="result-actions">
      <a href={url}>Read in book</a>
      <button type="button" aria-pressed={selected} onClick={onSelect}>
        {selected ? "Remove" : replacing ? "Replace first passage" : "Compare"}
      </button>
    </div>
  </article>;
}

function Comparison({ passage, query, remove }: {
  passage: Passage;
  query: string;
  remove: () => void;
}) {
  const [full, setFull] = useState(false);
  const focus = passage.quote ? normalize(passage.quote) : query;
  const long = passage.text.length > 420;
  return <article className="search-result">
    <div className="result-meta">
      <a href={passage.url}>{passage.book.title}</a>
      <span>{passage.location}</span>
    </div>
    <p className="passage-text"><Excerpt text={passage.text} query={focus} full={full || !long} /></p>
    {long && <button className="passage-toggle" onClick={() => setFull(!full)}>
      {full ? "Shorten passage" : "Show full paragraph"}
    </button>}
    {passage.note && <aside><strong>{passage.quote}</strong>
      <p><Excerpt text={passage.note} query={query} full /></p>
    </aside>}
    <div className="result-actions">
      <a href={passage.url}>Read in book</a>
      <button type="button" onClick={remove}>Remove</button>
    </div>
  </article>;
}

export default function Search({ catalog, route }: { catalog: Catalog; route: string }) {
  const params = new URLSearchParams(route.split("?")[1]);
  const [input, setInput] = useState(params.get("q") ?? "");
  const query = normalize(input.trim());
  const [passages, setPassages] = useState<Passage[]>([]);
  const [failed, setFailed] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [limit, setLimit] = useState(30);
  const [showSpoilers, setShowSpoilers] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const book = params.get("book") ?? "";
  const scope = params.get("scope") ?? "";
  const pins = params.getAll("pin").slice(0, 2);

  useEffect(() => {
    document.title = "Search — creed";
    window.scrollTo(0, 0);
    let active = true;
    Promise.allSettled(catalog.books.map(getIndex)).then(results => {
      if (!active) return;
      setPassages(results.flatMap(r => r.status === "fulfilled" ? r.value : []));
      setFailed(catalog.books.filter((_, i) => results[i].status === "rejected").map(b => b.title));
      setLoading(false);
    });
    return () => { active = false; };
  }, [catalog]);

  useEffect(() => {
    setInput(new URLSearchParams(route.split("?")[1]).get("q") ?? "");
  }, [route]);

  function search(value: string) {
    setInput(value);
    const next = new URLSearchParams(location.hash.split("?")[1]);
    if (value.trim()) next.set("q", value.trim());
    else next.delete("q");
    history.replaceState(null, "", `#/search?${next}`);
  }

  useEffect(() => { setLimit(30); }, [query, scope, book, showSpoilers]);

  const results = useMemo(() => {
    if (!query) return [];
    const exact: Passage[] = [];
    const partial: Passage[] = [];
    for (const p of passages) {
      if (book && p.book.id !== book) continue;
      if (p.spoiler && !showSpoilers) continue;
      if ((scope === "text" && p.note) || (scope === "notes" && !p.note)) continue;
      const i = p.terms.indexOf(query);
      if (i < 0) continue;
      const insideWord = /\p{L}/u.test(p.terms[i - 1] ?? "") || /\p{L}/u.test(p.terms[i + query.length] ?? "");
      (insideWord ? partial : exact).push(p);
    }
    return exact.concat(partial);
  }, [passages, book, scope, query, showSpoilers]);

  const selected = pins.map(key => passages.find(p => p.key === key))
    .filter((p): p is Passage => !!p && (!p.spoiler || showSpoilers));

  function update(name: string, value: string) {
    const next = new URLSearchParams(location.hash.split("?")[1]);
    if (value) next.set(name, value);
    else next.delete(name);
    location.hash = `#/search?${next}`;
  }

  function toggle(key: string) {
    const next = new URLSearchParams(location.hash.split("?")[1]);
    next.delete("pin");
    const keys = pins.includes(key) ? pins.filter(pin => pin !== key) : [...pins.slice(-1), key];
    keys.forEach(pin => next.append("pin", pin));
    setExpanded(true);
    location.hash = `#/search?${next}`;
    if (keys.length === 2) window.scrollTo(0, 0);
  }

  return <main className="search-page">
    <h1>Search the library</h1>
    <div className="search-controls">
      <input type="search" autoFocus aria-label="Search text and notes" placeholder="Search a word, name or phrase"
        value={input} onChange={e => search(e.target.value)} />
      <select aria-label="Book" value={book} onChange={e => update("book", e.target.value)}>
        <option value="">All books</option>
        {catalog.books.map(b => <option key={b.id} value={b.id}>{b.title}</option>)}
      </select>
      <select aria-label="Search in" value={scope} onChange={e => update("scope", e.target.value)}>
        <option value="">Text and notes</option>
        <option value="text">Book text</option>
        <option value="notes">Notes</option>
      </select>
      <label><input type="checkbox" checked={showSpoilers} onChange={e => setShowSpoilers(e.target.checked)} /> Include spoilers</label>
    </div>
    {failed.length > 0 && <p role="alert">Couldn’t load {failed.join(", ")}. <button onClick={() => location.reload()}>Retry</button></p>}
    {selected.length > 0 && <section className="comparison" aria-label="Comparison">
      <div className="comparison-title">
        <h2>{selected.length === 2 ? "Comparison" : "Choose a second passage to compare"}</h2>
        <button aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? "Collapse" : "Expand"}</button>
      </div>
      {expanded && <div className="comparison-columns">
        {selected.map(p => <Comparison key={p.key} passage={p} query={query} remove={() => toggle(p.key)} />)}
      </div>}
    </section>}
    <div className="search-status" role="status">
      {loading ? "Loading books…" : !query ? "Search the original text and annotations together." :
        results.length ? `${results.length.toLocaleString()} matches` : "No matches. Try a shorter phrase or another book."}
    </div>
    <div className="search-results">
      {results.slice(0, limit).map(p => <Result key={p.key} passage={p} query={query}
        selected={pins.includes(p.key)} replacing={pins.length === 2} onSelect={() => toggle(p.key)} />)}
    </div>
    {results.length > limit && <button className="btn" onClick={() => setLimit(limit + 30)}>Show more</button>}
  </main>;
}
