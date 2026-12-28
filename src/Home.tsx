import { useEffect } from "react";
import Offline from "./Offline";
import { DanteMap } from "./Dante";
import { Journey } from "./Javid";
import { hasGuide } from "./Guide";
import { FaustActs } from "./Faust";
import type { ChapterMeta, Manifest } from "./types";
import { loadProgress } from "./App";

export default function Home({
  book,
  flat,
  manifest,
  annIndex,
}: {
  book: string;
  flat: ChapterMeta[];
  manifest: Manifest;
  annIndex: Set<string>;
}) {
  useEffect(() => { window.scrollTo(0, 0); }, [book]);
  const saved = loadProgress(book);
  const resume = saved ? flat.find((c) => c.file === saved.file) : null;
  const begin = book === "asrar" ? flat[1] : flat[0];
  const b = manifest.book;
  const groups = manifest.parts.flatMap((part) => part.books);
  const hasSections = groups.some((group) => group.roman === "Preface" || !group.roman);
  const unit = book === "paradise" ? "book" : book === "dante" ? "canto" : hasSections ? "section" : "chapter";

  return (
    <div className="home" data-book={book}>
      <div className="home-inner">
        {b.edition_label && <div className="overline">{b.edition_label}</div>}
        <h1 className="home-title">{b.title}</h1>
        <div className="home-author">{b.author}</div>

        {b.epigraph && (
          <blockquote className="epigraph">
            “{b.epigraph.text}”
            <footer>— {b.epigraph.ref}</footer>
          </blockquote>
        )}

        <Offline key={book} book={book} />
        <div className="home-actions">
          {resume && (
            <a
              className="btn primary"
              href={`#/b/${book}/c/${resume.file}`}
            >
              Continue — {book === "dante" ? resume.roman + ". " : resume.roman && (hasSections ? "§" : "ch. ") + resume.roman + ". "}{resume.title}
            </a>
          )}
          {begin && (
            <a
              className={"btn" + (resume ? "" : " primary")}
              href={`#/b/${book}/c/${begin.file}`}
            >
              {book === "asrar" ? "Begin poem" : "Begin reading"}
            </a>
          )}
          {hasGuide(book) && (
            <a className="btn" href={`#/b/${book}/guide`}>How to read</a>
          )}
          {book !== "faust" && book !== "dante" && book !== "javid" && hasSections && groups.slice(1).map((group) => (
            <a key={group.title} className="btn" href={`#/b/${book}/c/${group.chapters[0].file}`}>
              {group.roman || group.title}
            </a>
          ))}
        </div>

        {book === "dante" && <DanteMap flat={flat} order={resume?.order} cover />}
        {book === "javid" && <Journey flat={flat} order={resume?.order ?? 1} cover />}
        {book === "faust" && <FaustActs parts={manifest.parts} />}
        <div className="home-meta">
          {[flat.length + " " + unit + "s", b.translator, b.source].filter(Boolean).join(" · ")}
          {annIndex.size > 0 && <><br />{annIndex.size} {unit}{annIndex.size === 1 ? "" : "s"} annotated</>}
        </div>

        <div className="home-keys">
          <span className="kbd">j</span>/<span className="kbd">k</span> scroll ·{" "}
          <span className="kbd">n</span>/<span className="kbd">p</span> {unit} ·{" "}
          <span className="kbd">t</span> contents ·{" "}
          <span className="kbd">a</span> clean mode ·{" "}
          <span className="kbd">?</span> all shortcuts
        </div>
      </div>
    </div>
  );
}
