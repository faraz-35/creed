import { memo, useEffect, useState } from "react";
import type { ChapterDoc, ChapterMeta } from "./types";
import "./javid.css";

const stops = [
  [1, "Earth", "The prayer and Rumi’s arrival"],
  [7, "Moon", "The sage’s cave and the valley of the four tablets"],
  [17, "Mercury", "Afghani and Said Halim debate power and faith"],
  [27, "Venus", "The old gods and the drowned rulers"],
  [32, "Mars", "An astronomer shows the travellers Marghadin"],
  [37, "Jupiter", "Three poets and the voice of Iblis"],
  [44, "Saturn", "India and the sea of blood"],
  [49, "Beyond", "Nietzsche at the frontier of creation"],
  [50, "Paradise", "Gardens, poets and the palaces of kings"],
  [60, "Presence", "A conversation with the divine"],
  [61, "Javid", "The poet addresses his son"],
] as const;

export function Journey({ flat, order, cover = false }: {
  flat: ChapterMeta[]; order: number; cover?: boolean;
}) {
  const here = stops.filter(([start]) => start <= order).length - 1;
  const [selected, select] = useState(here);
  const [start, label, caption] = stops[selected];
  const end = stops[selected + 1]?.[0] ?? flat.length + 1;
  return (
    <details className="journey" open={cover}>
      <summary>Map of the ascent · {stops[here][1]}</summary>
      <div className="journey-grid">
        <div className="orbits" role="group" aria-label="Stages of the journey">
          {stops.map(([first, name], index) => (
            <button key={first} aria-pressed={index === selected}
              aria-current={index === here ? "step" : undefined}
              onClick={() => select(index)}>
              <span className="orb" />{name}
            </button>
          ))}
        </div>
        <nav aria-label={label + " readings"}>
          <strong>{label}</strong>
          <p>{caption}</p>
          {flat.slice(start - 1, end - 1).map(c => (
            <a key={c.file} href={"#/b/javid/c/" + c.file}
              aria-current={!cover && c.order === order ? "page" : undefined}>{c.title}</a>
          ))}
        </nav>
      </div>
    </details>
  );
}

const modes = ["Persian + Urdu", "Persian + English", "Urdu", "English"];
const Couplet = memo(function Couplet({ html, id }: { html: string; id: string }) {
  return <div className="persian" lang="fa" dir="rtl" data-pid={id}
    dangerouslySetInnerHTML={{ __html: html }} />;
});

export function JavidText({ doc, book }: { doc: ChapterDoc; book: "javid" | "asrar" }) {
  const [first, last] = doc.urduPages!;
  const pageKey = "creed." + book + ".urdu." + doc.file;
  const [page, setPage] = useState(() => {
    const saved = Number(localStorage.getItem(pageKey));
    return saved >= first && saved <= last ? saved : first;
  });
  function turnPage(next: number) {
    setPage(next);
    localStorage.setItem(pageKey, String(next));
  }
  const [mode, setMode] = useState(() => {
    const saved = localStorage.getItem("creed." + book + ".mode");
    if (location.hash.includes("at=")) return location.hash.includes("note=") ? 0 : 1;
    return Math.max(0, modes.indexOf(saved ?? ""));
  });
  useEffect(() => {
    function reveal() {
      const at = new URLSearchParams(location.hash.split("?")[1]).get("at");
      if (!at) return;
      setMode(current => current === 2 || current === 3 || at.startsWith("en-") ? 1 : current);
      requestAnimationFrame(()=>document.querySelector('[data-pid="'+CSS.escape(at)+'"]')?.scrollIntoView({block:"center"}));
    }
    window.addEventListener("hashchange",reveal);
    return ()=>window.removeEventListener("hashchange",reveal);
  },[]);
  return (
    <div className="javid" data-mode={mode}>
      <div className="languages" role="group" aria-label="Reading languages">
        {modes.map((name, i) => (
          <button key={name} aria-pressed={i === mode} onClick={() => {
            setMode(i);
            localStorage.setItem("creed." + book + ".mode", name);
          }}>{name}</button>
        ))}
      </div>
      <div className="parallel-text">
        <div className="couplets" hidden={mode === 2}>
          {doc.paragraphs.map((p, i) => (
            <div key={p.id} className="couplet">
              <Couplet id={p.id} html={p.html} />
              {(mode === 1 || mode === 3) && <div className="javid-english" data-pid={"en-" + p.id}>
                {doc.english![i].split(" | ").map((line, j) => <div key={j}>{line}</div>)}
              </div>}
            </div>
          ))}
        </div>
        {(mode === 0 || mode === 2) && (
          <aside className="urdu-folio" aria-label="Urdu translation">
            <div className="folio-controls">
              <button disabled={page === first} onClick={() => turnPage(page - 1)} aria-label="Previous Urdu page">←</button>
              <span aria-live="polite">Urdu · {page} / {last}</span>
              <button disabled={page === last} onClick={() => turnPage(page + 1)} aria-label="Next Urdu page">→</button>
            </div>
            <a key={page} href={"books/" + book + "/urdu/" + page + ".jpg"} target="_blank" rel="noreferrer">
              <img src={"books/" + book + "/urdu/" + page + ".jpg"}
                alt={(book === "javid" ? "Abdul Aleem Siddiqui" : "Syed Hamid Hussain") + "’s Urdu translation, page " + page + ". Open full size."} />
            </a>
          </aside>
        )}
      </div>
    </div>
  );
}
