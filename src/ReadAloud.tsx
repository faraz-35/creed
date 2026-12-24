import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { Paragraph } from "./types";
import { follow } from "./Narration";

const effects: Record<string, { id: string; clip: string }> = {
  "prologue-03.json": { id: "p1", clip: "crowd" },
  "prologue-05.json": { id: "p30", clip: "crowd" },
  "discourse-46.json": { id: "p42", clip: "howl" },
  "discourse-79.json": { id: "p12", clip: "bell" },
};

function sentences(paragraphs: Paragraph[]) {
  return paragraphs.flatMap(paragraph => {
    const text = paragraph.html.replace(/<br>/g, "\n").replace(/<[^>]+>/g, "");
    if (/^\d+\.$/.test(text)) return [];
    const lines = text.matchAll(/[^.!?\n]+(?:[.!?]+[”’"]*|$|(?=\n))/g);
    return Array.from(lines, match => ({
      paragraph,
      text: match[0].trim(),
      offset: match.index + match[0].length - match[0].trimStart().length,
    })).filter(line => line.text);
  });
}

function englishVoices() {
  const voices = window.speechSynthesis.getVoices().filter(v => /^en\b/i.test(v.lang));
  const rank = (v: SpeechSynthesisVoice) =>
    Number(v.localService) + Number(v.lang === "en-GB") +
    4 * Number(/Daniel|Oliver|Arthur|Alex|Fred|George|Tom|David|James|Brian|Gordon|Male/i.test(v.name));
  return voices.sort((a, b) => rank(b) - rank(a));
}

export default function ReadAloud({ file, paragraphs, reader, clean }: {
  file: string;
  paragraphs: Paragraph[];
  reader: RefObject<HTMLDivElement>;
  clean: boolean;
}) {
  const lines = useMemo(() => sentences(paragraphs), [paragraphs]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voice, setVoice] = useState(() => localStorage.getItem("creed.narrator") ?? "");
  const [error, setError] = useState("");
  const [enabled, setEnabled] = useState(true);
  const current = useRef<SpeechSynthesisUtterance | null>(null);
  const ambience = useRef<HTMLAudioElement>(null);
  const effect = effects[file];
  const line = lines[index];

  useEffect(() => {
    const engine = window.speechSynthesis;
    if (!engine) return;
    const update = () => setVoices(englishVoices());
    update();
    engine.addEventListener("voiceschanged", update);
    return () => {
      engine.removeEventListener("voiceschanged", update);
      if (current.current) {
        current.current = null;
        engine.cancel();
      }
    };
  }, []);

  useEffect(() => {
    const container = reader.current;
    if (!container || !line || (!playing && index === 0)) return;
    follow(container, line.paragraph, line.offset, line.text.length);
    return () => {
      CSS.highlights?.delete("spoken");
      container.querySelector(".spoken")?.classList.remove("spoken");
    };
  }, [reader, line, clean, playing, index]);

  function stop() {
    current.current = null;
    window.speechSynthesis.cancel();
    ambience.current?.pause();
    setPlaying(false);
  }

  function speak(at: number) {
    const item = lines[at];
    if (!item) {
      stop();
      setIndex(0);
      return;
    }
    setIndex(at);
    setError("");
    const utterance = new SpeechSynthesisUtterance(item.text);
    const selected = voices.find(v => v.voiceURI === voice) ?? voices[0];
    if (selected) utterance.voice = selected;
    utterance.lang = selected?.lang ?? "en-GB";
    utterance.rate = 0.89;
    utterance.pitch = 0.83;
    current.current = utterance;
    utterance.onend = () => {
      if (current.current === utterance) speak(at + 1);
    };
    utterance.onerror = () => {
      if (current.current !== utterance) return;
      stop();
      setError("This voice couldn’t play. Try another English voice or browser.");
    };
    if (enabled && effect?.id === item.paragraph.id && ambience.current &&
        lines[at - 1]?.paragraph.id !== effect.id) {
      ambience.current.currentTime = 0;
      void ambience.current.play().catch(() => setEnabled(false));
    }
    setPlaying(true);
    window.speechSynthesis.speak(utterance);
  }

  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
    return <p className="narration">Read aloud needs a browser with speech support.</p>;
  }

  return (
    <div className="narration" role="group" aria-label="Voice over">
      <button type="button" className="pill on" onClick={() => playing ? stop() : speak(index)}>
        {playing ? "Pause" : index ? "Resume" : "Read aloud"}
      </button>
      <input type="range" min={0} max={lines.length - 1} value={index}
        aria-label="Reading position" aria-valuetext={`Sentence ${index + 1} of ${lines.length}`}
        onChange={event => {
          const target = Number(event.target.value);
          if (playing) {
            stop();
            speak(target);
          } else setIndex(target);
        }}
      />
      <span>{index + 1} / {lines.length}</span>
      <select aria-label="Narrator voice" value={voices.find(v => v.voiceURI === voice)?.voiceURI ?? voices[0]?.voiceURI ?? ""}
        onChange={event => {
          if (playing) stop();
          setVoice(event.target.value);
          localStorage.setItem("creed.narrator", event.target.value);
        }}>
        {!voices.length && <option value="">Browser voice</option>}
        {voices.map(v => <option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>)}
      </select>
      {effect && <>
        <audio ref={ambience} preload="none" src={`books/zarathustra/audio/${effect.clip}.mp3`} />
        <button type="button" className={"pill" + (enabled ? " on" : "")} aria-pressed={enabled}
          onClick={() => {
            if (enabled) ambience.current?.pause();
            setEnabled(!enabled);
          }}>Effects</button>
      </>}
      {error && <span role="alert">{error}</span>}
    </div>
  );
}
