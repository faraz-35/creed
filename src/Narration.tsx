import { useEffect, useRef, useState, type RefObject } from "react";
import type { Paragraph } from "./types";

// Starts of the three opening sentences, then one cue per paragraph.
const starts = [0.3, 9.7, 16.7, 27.6, 36.1, 51.9, 60.1, 71.8, 83.5, 98, 105.7, 113.9, 126.1, 134.8];
const folder = "books/zarathustra/audio/";

export function follow(container: HTMLDivElement, paragraph: Paragraph, from: number, length: number) {
  const element = container.querySelector<HTMLElement>(`[data-pid="${paragraph.id}"]`);
  if (!element) return;
  let to = from + length;
  const range = new Range();
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode(node) {
      if (node instanceof Element && node.matches(".ann-pop, .vw-pop")) return NodeFilter.FILTER_REJECT;
      return node.nodeType === Node.TEXT_NODE || node instanceof HTMLBRElement
        ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
    },
  });
  let node;
  while ((node = walker.nextNode())) {
    if (node instanceof HTMLBRElement) {
      from--;
      to--;
      continue;
    }
    const length = node.textContent?.length ?? 0;
    if (from >= 0 && from < length) range.setStart(node, from);
    if (to <= length) {
      range.setEnd(node, to);
      break;
    }
    from -= length;
    to -= length;
  }
  if (CSS.highlights && typeof Highlight !== "undefined") {
    CSS.highlights.set("spoken", new Highlight(range));
  } else {
    element.classList.add("spoken");
  }
  const rect = range.getBoundingClientRect();
  if (rect.top < 122 || rect.bottom > window.innerHeight - 32) {
    window.scrollBy({ top: rect.top - window.innerHeight / 3, behavior: "auto" });
  }
}

function timeLabel(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

export default function Narration({ paragraphs, reader, clean }: {
  paragraphs: Paragraph[];
  reader: RefObject<HTMLDivElement>;
  clean: boolean;
}) {
  const speech = useRef<HTMLAudioElement>(null);
  const wind = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(138.7);
  const [effects, setEffects] = useState(true);
  const [error, setError] = useState("");
  const cue = starts.filter(start => start <= position).length - 1;

  useEffect(() => {
    const track = speech.current;
    const ambience = wind.current;
    return () => {
      track?.pause();
      ambience?.pause();
    };
  }, []);

  useEffect(() => {
    const container = reader.current;
    if (!container || cue < 0) return;
    const paragraph = paragraphs[Math.max(0, cue - 2)];
    const sentences = paragraph.html.split(/(?<=\.) /);
    const sentence = cue < 3 ? cue : 0;
    const offset = sentences.slice(0, sentence).join(" ").length + (sentence ? 1 : 0);
    follow(container, paragraph, offset, sentences[sentence].length);
    return () => {
      CSS.highlights?.delete("spoken");
      container.querySelector(".spoken")?.classList.remove("spoken");
    };
  }, [reader, paragraphs, cue, clean]);

  function syncEffects() {
    const track = speech.current;
    const ambience = wind.current;
    if (!track || !ambience) return;
    if (!effects || track.paused || track.currentTime >= 18) {
      ambience.pause();
      return;
    }
    if (Math.abs(ambience.currentTime - track.currentTime) > 0.2) {
      ambience.currentTime = track.currentTime;
    }
    if (ambience.paused) void ambience.play().catch(() => setEffects(false));
  }

  function toggle() {
    const track = speech.current;
    if (!track) return;
    if (!track.paused) {
      track.pause();
      return;
    }
    setError("");
    void track.play().catch(() => setError("Unable to play the recording. Select Play to try again."));
    syncEffects();
  }

  return (
    <div className="narration" role="group" aria-label="Voice over">
      <audio ref={speech} preload="metadata" src={folder + "prologue-01.mp3"}
        onLoadedMetadata={event => setDuration(event.currentTarget.duration)}
        onPlaying={() => { setPlaying(true); syncEffects(); }}
        onPause={() => { setPlaying(false); wind.current?.pause(); }}
        onTimeUpdate={event => setPosition(event.currentTarget.currentTime)}
        onSeeking={syncEffects}
        onEnded={event => { event.currentTarget.currentTime = 0; setPosition(0); }}
      />
      <audio ref={wind} preload="none" src={folder + "mountain.mp3"} muted={!effects} />
      <button type="button" className="pill on" onClick={toggle}>
        {playing ? "Pause" : position ? "Resume" : "Play narration"}
      </button>
      <input type="range" min={0} max={duration} step={0.1} value={position}
        aria-label="Narration position" aria-valuetext={timeLabel(position)}
        onChange={event => {
          if (speech.current) speech.current.currentTime = Number(event.target.value);
          setPosition(Number(event.target.value));
        }}
      />
      <span>{timeLabel(position)} / {timeLabel(duration)}</span>
      <button type="button" className={"pill" + (effects ? " on" : "")} aria-pressed={effects}
        onClick={() => {
          setEffects(!effects);
          if (effects) wind.current?.pause();
          else if (speech.current && !speech.current.paused && speech.current.currentTime < 18 && wind.current) {
            wind.current.currentTime = speech.current.currentTime;
            void wind.current.play().catch(() => setEffects(false));
          }
        }}>Effects</button>
      {error && <span role="alert">{error}</span>}
    </div>
  );
}
