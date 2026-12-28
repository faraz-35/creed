import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Catalog } from "./types";

type Piece = { pid:string; start:number; text:string };
type Entry = {
  id:string; book:string; file:string; title:string; parts:Piece[];
  kind:"Highlight"|"Bookmark"|"Passage"; note:string;
};
const storage = "creed.saved.v1";
function read():Entry[] {
  try { return JSON.parse(localStorage.getItem(storage) || "[]"); } catch { return []; }
}
function nodes(p:Element) {
  const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
  const result:Text[] = [];
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    if (!node.parentElement?.closest(".ann-pop,.vw-pop")) result.push(node);
  }
  return result;
}
function selectionParts(range:Range) {
  const parts:Piece[] = [];
  for (const p of document.querySelectorAll<HTMLElement>(".chapter-body [data-pid]")) {
    if (!range.intersectsNode(p) || !p.getClientRects().length) continue;
    let offset = 0, start = -1, text = "";
    for (const node of nodes(p)) {
      if (range.intersectsNode(node)) {
        const a = node === range.startContainer ? range.startOffset : 0;
        const b = node === range.endContainer ? range.endOffset : node.length;
        if (start < 0) start = offset + a;
        text += node.data.slice(a,b);
      }
      offset += node.length;
    }
    if (text.trim()) parts.push({pid:p.dataset.pid!, start, text});
  }
  return parts;
}
function paint(entries:Entry[]) {
  if (!CSS.highlights) return;
  const ranges:Range[] = [];
  for (const item of entries) {
    if (item.kind !== "Highlight") continue;
    for (const part of item.parts) {
      const p = document.querySelector('[data-pid="'+CSS.escape(part.pid)+'"]');
      if (!p) continue;
      const texts = nodes(p);
      const end = part.start + part.text.length;
      if (texts.map(n=>n.data).join("").slice(part.start,end)!==part.text) continue;
      let offset = 0;
      for (const node of texts) {
        const a = Math.max(0,part.start-offset), b = Math.min(node.length,end-offset);
        if (b>a) {
          const r = new Range();
          r.setStart(node,a);r.setEnd(node,b);ranges.push(r);
        }
        offset += node.length;
      }
    }
  }
  CSS.highlights.set("saved",new Highlight(...ranges));
}
const quote = (e:Entry)=>e.parts.map(p=>p.text).join("\n");
export default function Saved({book,file,catalog}:{book:string|null;file:string|null;catalog:Catalog|null}) {
  const [entries,setEntries] = useState(read);
  const [selection,setSelection] = useState<Piece[]>([]);
  const [editing,setEditing] = useState<Entry>();
  const [filter,setFilter] = useState("");
  const [toast,setToast] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const here = entries.filter(e=>e.book===book && e.file===file);
  const name = (id:string)=>catalog?.books.find(b=>b.id===id)?.title || id;
  useEffect(()=>{
    const sync = ()=>setEntries(read());
    window.addEventListener("storage",sync);
    return ()=>window.removeEventListener("storage",sync);
  },[]);
  useEffect(()=>{
    if (!file) return;
    function changed() {
      const s = getSelection();
      if (dialog.current?.open) return;
      setSelection(s?.rangeCount && !s.isCollapsed ? selectionParts(s.getRangeAt(0)) : []);
    }
    document.addEventListener("selectionchange",changed);
    return ()=>document.removeEventListener("selectionchange",changed);
  },[file]);
  useEffect(()=>{
    if (!file || !here.length) return;
    const update = ()=>paint(here);
    const observer = new MutationObserver(update);
    observer.observe(document.getElementById("root")!,{childList:true,subtree:true});
    update();
    return ()=>{observer.disconnect();CSS.highlights?.delete("saved")};
  },[entries,file,book]);
  useEffect(()=>{
    const timer = setTimeout(()=>setToast(""),2300);
    return ()=>clearTimeout(timer);
  },[toast]);
  function save(item:Entry, remove=false) {
    const next = read().filter(e=>e.id!==item.id);
    if (!remove) next.unshift(item);
    try { localStorage.setItem(storage,JSON.stringify(next)); }
    catch { alert("Couldn’t save. Check browser storage.");return; }
    setEntries(next); setEditing(undefined); setSelection([]);getSelection()?.removeAllRanges();
    if (!remove) { dialog.current?.close();setToast(item.kind==="Bookmark"?"Bookmarked":"Saved"); }
  }
  function make(kind:Entry["kind"], parts:Piece[]):Entry {
    return {id:crypto.randomUUID(),book:book!,file:file!,title:document.querySelector(".chapter-title")?.textContent || file!,parts,kind,note:""};
  }
  function bookmark() {
    const points = Array.from(document.querySelectorAll<HTMLElement>(".chapter-body [data-pid]")).filter(p=>p.getClientRects().length);
    const p = points.find(el=>el.getBoundingClientRect().bottom>80) || points.at(-1);
    if (!p) {setToast("Switch to a text view to bookmark");return;}
    const pid=p.dataset.pid!;
    const existing = here.find(e=>e.kind==="Bookmark" && e.parts[0].pid===pid);
    if (existing) {setToast("Already bookmarked");return;}
    save(make("Bookmark",[{pid,start:0,text:nodes(p).map(n=>n.data).join("").slice(0,180)}]));
  }
  function open(item?:Entry) {
    setEditing(item);setFilter("");dialog.current?.showModal();
  }
  const shown = entries.filter(e=>[name(e.book),e.title,quote(e),e.note,e.kind].join(" ").toLowerCase().includes(filter.toLowerCase()));
  return <>
    {file && <button className="icon-btn" onClick={bookmark} aria-label="Bookmark this place" title="Bookmark this place">
      <svg width="18" height="18" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="1.5" fill={here.some(e=>e.kind==="Bookmark")?"var(--accent)":"none"}><path d="M4 2h12v16l-6-4-6 4Z"/></svg>
    </button>}
    <button className="icon-btn saved-open" onClick={()=>open()}>Saved{entries.length?" · "+entries.length:""}</button>
    {createPortal(<>
      {selection.length>0 && <div className="save-bar" onMouseDown={e=>e.preventDefault()}>
        <button onClick={()=>save(make("Highlight",selection))}>Highlight</button>
        <button onClick={()=>open(make("Highlight",selection))}>Add note</button>
        <button onClick={()=>save(make("Passage",selection))}>Save</button>
        <button aria-label="Dismiss" onClick={()=>getSelection()?.removeAllRanges()}>×</button>
      </div>}
      {toast && <div className="save-bar" role="status">{toast}</div>}
      <dialog className="notebook" ref={dialog} onClose={()=>{setEditing(undefined);setSelection([])}}>
        <div className="saved-head"><h2>{editing?"Your note":"Saved"}</h2><button aria-label="Close saved" onClick={()=>dialog.current?.close()}>×</button></div>
        {editing ? <>
          <blockquote dir="auto">{quote(editing)}</blockquote>
          <textarea autoFocus rows={5} placeholder="What do you want to remember?" value={editing.note} onChange={e=>setEditing({...editing,note:e.target.value})}/>
          <button className="btn primary" onClick={()=>save(editing)}>Save note</button>
        </> : <>
          <p>Stored in this browser. Select text to highlight, save a passage or add a note. Use the ribbon to bookmark your place.</p>
          {entries.length>0 && <>
            <input type="search" value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Find a book, passage or note"/>
            <a download="creed-notes.md" href={"data:text/markdown;charset=utf-8,"+encodeURIComponent(entries.map(e=>"## "+name(e.book)+" · "+e.title+"\n\n> "+quote(e).replaceAll("\n","\n> ")+"\n\n"+e.note).join("\n\n"))}>Export all as Markdown ↓</a>
          </>}
          {shown.map(e=><article key={e.id}>
            <small>{e.kind} · {name(e.book)} · {e.title}</small>
            <blockquote dir="auto">{quote(e)}</blockquote>
            {e.note && <p dir="auto">{e.note}</p>}
            <a href={"#/b/"+e.book+"/c/"+e.file+"?at="+encodeURIComponent(e.parts[0].pid)} onClick={()=>dialog.current?.close()}>Read</a>
            <button onClick={()=>setEditing(e)}>{e.note?"Edit note":"Add note"}</button>
            <button onClick={()=>{if(confirm("Delete this saved item and its note?"))save(e,true)}}>Delete</button>
          </article>)}
        </>}
      </dialog>
    </>,document.body)}
  </>;
}
