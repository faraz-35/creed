export interface ChapterMeta {
  file: string;
  n: number;
  roman: string;
  title: string;
  order: number;
}

export interface BookGroup {
  roman: string;
  title: string;
  chapters: ChapterMeta[];
}

export interface Part {
  n: number;
  roman: string;
  books: BookGroup[];
}

export interface Manifest {
  book: {
    title: string;
    author: string;
    translator: string;
    source: string;
    edition_label?: string;
    epigraph?: { text: string; ref: string };
    foreign_label?: string;
  };
  parts: Part[];
}

/** One row of public/books.json — the catalog of every book on the shelf. */
export interface CatalogEntry {
  id: string;
  title: string;
  author: string;
  translator: string;
  chapters: number;
  annotated: number;
  unit?: string;
}

export interface Catalog {
  books: CatalogEntry[];
}

export interface Paragraph {
  speaker?: string;
  kind?: "line" | "stage" | "aside" | "speaker" | "prose";
  indent?: number;
  gap?: boolean;
  id: string;
  html: string;
  epigraph?: boolean;
}

export interface ChapterDoc {
  persianTitle?: string;
  english?: string[];
  urduPages?: [number, number];
  file: string;
  order: number;
  part: number;
  book_roman: string;
  book_title: string;
  n: number;
  roman: string;
  title: string;
  paragraphs: Paragraph[];
}

export type NoteType =
  | "foreign"
  | "allusion"
  | "context"
  | "translation"
  | "term"
  | "idea"
  | "vocab";

export type Placement = "inline" | "before" | "after" | "page";

export type Confidence = "certain" | "likely" | "uncertain";

export interface Annotation {
  id: string;
  anchor: string;
  placement: Placement;
  type: NoteType;
  quote: string;
  title?: string;
  original?: string;
  render?: string;
  label?: string;
  note: string;
  confidence: Confidence;
  spoiler: boolean;
}

export interface AnnotationsDoc {
  chapter: string;
  annotations: Annotation[];
  commentary: Record<string, string[]>;
  reflection?: {
    question: string;
    options: { label: string; feedback: string }[];
  };
  sources?: { label: string; url: string }[];
}

const TYPE_LABEL: Record<NoteType, string> = {
  foreign: "Foreign",
  allusion: "Allusion",
  context: "Context",
  translation: "Translation",
  term: "Wordplay",
  idea: "Idea",
  vocab: "Word",
};

/** Label for a note type; the foreign-language label comes from the book. */
export function typeLabel(t: NoteType, foreignLabel?: string): string {
  return t === "foreign" && foreignLabel ? foreignLabel : TYPE_LABEL[t];
}

export const VOICE_LABEL: Record<string, string> = {
  correader: "Co-reader",
  scholarly: "Scholarly",
};
