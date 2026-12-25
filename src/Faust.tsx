import { memo } from "react";
import type { Manifest, Paragraph } from "./types";
import "./faust.css";

// Keep each verse line intact as a note anchor, even if it wraps on a phone.
export const FaustText = memo(function FaustText({ paragraphs }: { paragraphs: Paragraph[] }) {
  return (
    <div className="faust-script">
      {paragraphs.map(p => (
        <p key={p.id} data-pid={p.id} className={p.kind + (p.gap ? " stanza" : "")}
          style={p.indent ? { marginInlineStart: `min(${p.indent}em, ${3 * p.indent}vw)` } : undefined}
          dangerouslySetInnerHTML={{ __html: p.html }} />
      ))}
      <div className="faust-ornament" aria-hidden="true">✦</div>
    </div>
  );
});

export function FaustActs({ parts }: { parts: Manifest["parts"] }) {
  return (
    <nav className="faust-acts" aria-label="Acts of Faust">
      {parts.map(part => (
        <div key={part.n}>
          <h2>Part {part.roman}</h2>
          {part.books.map(group => (
            <a key={group.title} href={`#/b/faust/c/${group.chapters[0].file}`}>
              {group.title}
            </a>
          ))}
        </div>
      ))}
    </nav>
  );
}
