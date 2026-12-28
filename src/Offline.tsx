import { useEffect, useState } from "react";

type Package = { files: string[]; bytes: number };
const key = (book:string) => "creed-book-" + book;
const url = (book:string) => "books/" + book + "/offline.json";
const active = new Map<string, string>();
function status(book:string, text:string) {
  active.set(book, text);
  window.dispatchEvent(new Event("download-change"));
}

async function download(book:string, pack:Package) {
  if (active.has(book)) return;
  status(book, "Preparing…");
  const controller = new AbortController();
  try {
    await navigator.serviceWorker.register("./sw.js");
    await navigator.serviceWorker.ready;
    const cache = await caches.open(key(book));
    let done = 0;
    const queue = [...pack.files];
    const workers = Array.from({length:6}, async () => {
      while (queue.length) {
        const file = queue.pop()!;
        const response = await fetch(file,{signal:controller.signal});
        if (!response.ok || response.headers.get("content-type")?.includes("text/html")) throw Error(file);
        await cache.put(file,response);
        status(book, "Downloading · " + Math.floor(++done / pack.files.length * 100) + "%");
      }
    });
    await Promise.all(workers);
    await cache.put(url(book), Response.json(pack));
  } catch {
    controller.abort();
    await caches.delete(key(book));
    status(book, "Download failed. Check your connection and available storage.");
    return;
  }
  active.delete(book);
  window.dispatchEvent(new Event("download-complete"));
  window.dispatchEvent(new Event("download-change"));
}

export default function Offline({book}:{book:string}) {
  const [pack,setPack] = useState<Package>();
  const [ready,setReady] = useState(false);
  const [message,setMessage] = useState("");
  useEffect(()=>{
    if (!("serviceWorker" in navigator && "caches" in window)) return;
    let live = true;
    async function refresh() {
      const state = active.get(book);
      setMessage(state || "");
      if (state) return;
      try {
        const cached = await caches.match(url(book),{cacheName:key(book)});
        const data = await (cached || await fetch(url(book))).json();
        if (live) { setReady(!!cached); setPack(data); }
      } catch { if (live) setMessage("Downloads unavailable"); }
    }
    refresh();
    window.addEventListener("download-change",refresh);
    return ()=>{live=false;window.removeEventListener("download-change",refresh)};
  },[book]);
  if (!pack) return null;
  const failed = message.startsWith("Download failed");
  return <div className="download" aria-live="polite">
    {ready ? <>✓ Available offline <button onClick={async ()=>{
      if (!confirm("Remove this offline copy? Your personal notes and bookmarks will stay.")) return;
      await caches.delete(key(book));setReady(false);
    }}>Remove</button></> : message && !failed ? message :
      <button onClick={()=>{active.delete(book);download(book,pack)}}>↓ Download for offline {book==="zarathustra"?"reading & audio":"reading"} · {(pack.bytes/1e6).toFixed(1)} MB</button>}
    {failed && <div>{message}</div>}
  </div>
}
