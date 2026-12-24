import { useEffect, useRef, useState, type RefObject } from "react";
import type { Paragraph } from "./types";

type Cue = [milliseconds: number, paragraph: number, offset: number, length: number];
const scenes: Record<string, { id: string; clip: string }> = {
  "prologue-01.json": { id: "p1", clip: "mountain" },
  "prologue-03.json": { id: "p1", clip: "crowd" },
  "prologue-05.json": { id: "p30", clip: "crowd" },
  "discourse-46.json": { id: "p42", clip: "howl" },
  "discourse-79.json": { id: "p12", clip: "bell" },
};

const folder = "books/zarathustra/audio/";

function follow(container: HTMLDivElement, paragraph: Paragraph, from: number, length: number) {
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

export default function Narration({ file, paragraphs, reader, clean }: {
  file: string;
  paragraphs: Paragraph[];
  reader: RefObject<HTMLDivElement>;
  clean: boolean;
}) {
  const speech = useRef<HTMLAudioElement>(null);
  const wind = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [effects, setEffects] = useState(() => localStorage.getItem("zarathustraEffects") !== "off");
  const [speed, setSpeed] = useState(() => Number(localStorage.getItem("zarathustraSpeed")) || 1);
  const [error, setError] = useState("");
  const [cues, setCues] = useState<Cue[]>([]);
  const base = folder + file.replace(/\.json$/, "");
  const scene = scenes[file];
  const start = scene && cues.find(c => paragraphs[c[1]].id === scene.id)?.[0];
  const cue = position || playing ? cues.find((_, i) => !cues[i+1] || cues[i+1][0] > position * 1000) : undefined;

  useEffect(() => {
    const controller = new AbortController();
    fetch(base + ".timing.json", { signal: controller.signal })
      .then(response => response.json())
      .then(data => setCues(data.cues))
      .catch(() => {
        if (!controller.signal.aborted) setError("Sentence highlighting is unavailable.");
      });
    return () => controller.abort();
  }, [base]);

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
    if (!container || !cue) return;
    const [, index, offset, length] = cue;
    // Wait for the reader to wrap inline notes when changing reading modes.
    const frame = requestAnimationFrame(() => follow(container, paragraphs[index], offset, length));
    return () => {
      cancelAnimationFrame(frame);
      CSS.highlights?.delete("spoken");
      container.querySelector(".spoken")?.classList.remove("spoken");
    };
  }, [reader, paragraphs, cue, clean]);

  useEffect(() => {
    const ambience = wind.current;
    if (!ambience) return;
    const elapsed = (position - (start ?? Infinity) / 1000) / speed;
    if (!playing || !effects || elapsed < 0 || elapsed >= ambience.duration || !Number.isFinite(ambience.duration)) {
      ambience.pause();
      return;
    }
    if (Math.abs(ambience.currentTime - elapsed) > .35) ambience.currentTime = elapsed;
    if (ambience.paused) void ambience.play().catch(e => {
      if (e.name !== "AbortError") setEffects(false);
    });
  }, [position, playing, effects, start, speed]);

  function toggle() {
    const track = speech.current;
    if (!track) return;
    if (!track.paused) {
      track.pause();
      return;
    }
    setError("");
    track.playbackRate = speed;
    void track.play().catch(() => setError("Unable to play the recording. Select Play to try again."));
  }

  return (
    <div className="narration" role="group" aria-label="Voice over">
      <audio ref={speech} preload="metadata" src={base + ".mp3"}
        onLoadedMetadata={event => setDuration(event.currentTarget.duration)}
        onPlaying={() => setPlaying(true)}
        onPause={() => { setPlaying(false); wind.current?.pause(); }}
        onTimeUpdate={event => setPosition(event.currentTarget.currentTime)}
        onWaiting={() => wind.current?.pause()}
        onEnded={event => { event.currentTarget.currentTime = 0; setPosition(0); }}
      />
      {scene && <audio ref={wind} preload="metadata" src={folder + scene.clip + ".mp3"} muted={!effects} />}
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
      <select aria-label="Narration speed" value={speed} onChange={event => {
        const rate = Number(event.target.value);
        setSpeed(rate);
        if (speech.current) speech.current.playbackRate = rate;
        localStorage.setItem("zarathustraSpeed", String(rate));
      }}>
        {[0.75, 0.85, 0.95, 1, 1.1, 1.25, 1.5].map(rate => <option key={rate} value={rate}>{rate}×</option>)}
      </select>
      {scene && <button type="button" className={"pill" + (effects ? " on" : "")} aria-pressed={effects}
        onClick={() => {
          setEffects(!effects);
          localStorage.setItem("zarathustraEffects", effects ? "off" : "on");
        }}>Effects</button>}
      {error && <span role="alert">{error}</span>}
    </div>
  );
}
