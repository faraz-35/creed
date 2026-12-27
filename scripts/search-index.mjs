import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const read = path => JSON.parse(readFileSync(path, "utf8"));
const books = "public/books";

// Build from the same files as the reader, including unannotated chapters.
function indexBook(id) {
  const dir = join(books, id);
  const manifest = read(join(dir, "manifest.json"));
  const chapters = manifest.parts.flatMap(part => part.books.flatMap(group => group.chapters));
  return JSON.stringify(chapters.map(({ file }) => {
    const chapter = read(join(dir, "chapters", file));
    const path = join(dir, "annotations", file);
    const notes = existsSync(path) ? read(path).annotations : [];
    const paragraphs = chapter.paragraphs.map((p, i) => ({
      id: p.id,
      text: [p.html.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, ""), chapter.english?.[i]].filter(Boolean).join("\n"),
    }));
    const { title, roman, book_title } = chapter;
    return {
      file, title, roman, group: book_title, paragraphs,
      notes: notes.map(({ id, anchor, quote, note, title, label, original, render, spoiler }) => ({
        id, anchor, quote, spoiler,
        text: [title, label, original, render, note].filter(Boolean).join("\n"),
      })),
    };
  }));
}

export function searchIndex() {
  return {
    name: "creed-search-index",
    configureServer(server) {
      server.middlewares.use("/search", (req, res, next) => {
        const id = req.url.split("?")[0].match(/^\/([\w-]+)\.json$/)?.[1];
        if (!id || !existsSync(join(books, id, "manifest.json"))) return next();
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(indexBook(id));
      });
    },
    generateBundle() {
      for (const { id } of read("public/books.json").books) {
        this.emitFile({ type: "asset", fileName: `search/${id}.json`, source: indexBook(id) });
      }
    },
  };
}
