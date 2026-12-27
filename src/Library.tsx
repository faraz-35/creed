import type { Catalog } from "./types";

export default function Library({ catalog }: { catalog: Catalog }) {
  return (
    <div className="home library">
      <div className="home-inner">
        <div className="library-heading">
          <div className="overline">reading editions</div>
          <a href="#/search">Search all books <span className="kbd">/</span></a>
        </div>

        <div className="library-list">
          {catalog.books.map((b) => (
            <a key={b.id} className="library-book" href={`#/b/${b.id}`}>
              <div className="library-book-title">{b.title}</div>
              <div className="library-book-author">
                {b.author}
                {b.translator ? ` · ${b.translator}` : ""}
              </div>
              <div className="library-book-meta">
                {b.annotated ? `${b.annotated} of ` : ""}{b.chapters} {b.unit ?? "chapters"}{b.annotated ? " annotated" : " · Text edition"}
              </div>
            </a>
          ))}
        </div>

        <section className="library-list" aria-label="To read">
          <h2 className="overline">To read</h2>
          <div>The Master and Margarita <em className="library-book-author">· Mikhail Bulgakov</em></div>
          <div>Ficciones <em className="library-book-author">· Jorge Luis Borges</em></div>
        </section>

        <div className="home-keys" style={{ marginTop: 36 }}>
          <span className="kbd">t</span> contents ·{" "}
          <span className="kbd">m</span> theme ·{" "}
          <span className="kbd">?</span> all shortcuts
        </div>
      </div>
    </div>
  );
}
