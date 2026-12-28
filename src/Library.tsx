import { useEffect, useState } from "react";
import { loadProgress } from "./App";
import type { Catalog } from "./types";

export default function Library({ catalog }: { catalog: Catalog }) {
  const [offline,setOffline] = useState<string[]>([]);
  useEffect(() => {
    window.scrollTo(0,0);
    if (!("caches" in window)) return;
    async function refresh(){
      const ids = await Promise.all(catalog.books.map(async b =>
        await caches.match("books/"+b.id+"/offline.json", {cacheName:"creed-book-"+b.id}) ? b.id : ""
      ));
      setOffline(ids.filter(Boolean));
    }
    const update = () => { refresh().catch(()=>{}); };
    update();
    window.addEventListener("download-complete", update);
    return () => window.removeEventListener("download-complete", update);
  },[catalog]);
  const recent = catalog.books.filter(b=>loadProgress(b.id)).sort((a,b)=>(loadProgress(b.id)?.updated ?? 0)-(loadProgress(a.id)?.updated ?? 0)).slice(0,3);
  return (
    <div className="home library">
      <div className="home-inner">
        <div className="library-heading">
          <div className="overline">reading editions</div>
          <a href="#/search">Search all books <span className="kbd">/</span></a>
        </div>

        {recent.length>0 && <section className="recent-books">
          <h2 className="overline">Continue reading</h2>
          {recent.map(b=><a key={b.id} href={`#/b/${b.id}/c/${loadProgress(b.id)!.file}`}>{b.title} <span>→</span></a>)}
        </section>}
        <div className="library-list">
          {catalog.books.map((b) => (
            <a key={b.id} className="library-book" href={`#/b/${b.id}`}>
              <div className="library-book-title">{b.title}</div>
              <div className="library-book-author">
                {b.author}
                {b.translator ? ` · ${b.translator}` : ""}
              </div>
              <div className="library-book-meta">
                {offline.includes(b.id) && <span className="offline-tag">✓ Offline · </span>}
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
