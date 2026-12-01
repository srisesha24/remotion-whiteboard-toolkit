// Writes caption files (SRT and WebVTT) for the showcase film.
//
// The captions are worked out from the same script and the same measured
// voice timings as the film itself, so they always match what is spoken.
// Long lines are split into caption-sized pieces; a speaker's name is shown
// in capitals the first time they speak a line.
//
// Run: npm run film:captions
// Out: out/learning-that-lasts.srt and out/learning-that-lasts.vtt

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildTimeline } from "../src/film/timeline.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NAME = "learning-that-lasts";
const script = JSON.parse(readFileSync(path.join(ROOT, "src", "film", "script.json"), "utf8"));
const readJson = (name) => {
  try {
    return JSON.parse(readFileSync(path.join(ROOT, "public", "audio", "film", name), "utf8"));
  } catch {
    return {};
  }
};
const tl = buildTimeline(script, readJson("durations.json"), readJson("marks.json"));

const MAX = 84; // the most characters in one caption: two lines of about 42
const LINE = 42; // the most characters on one line

/** Break a line into caption-sized pieces at sentence, then clause, then word boundaries. */
function chunk(text) {
  const out = [];
  const push = (s) => s.trim() && out.push(s.trim());
  for (const sentence of text.match(/[^.!?]+[.!?]*\s*/g) ?? [text]) {
    if (sentence.trim().length <= MAX) {
      const last = out[out.length - 1];
      if (last && (last + " " + sentence.trim()).length <= MAX) out[out.length - 1] = last + " " + sentence.trim();
      else push(sentence);
      continue;
    }
    // Too long for one caption: split into evenly sized pieces, breaking after a comma when one is near.
    const words = sentence.trim().split(/\s+/);
    const target = sentence.trim().length / Math.ceil(sentence.trim().length / MAX);
    let cur = "";
    for (const word of words) {
      const next = (cur + " " + word).trim();
      const atComma = cur.endsWith(",") && cur.length >= target * 0.7;
      if (cur && (next.length > MAX || cur.length >= target || atComma)) {
        push(cur);
        cur = word;
      } else cur = next;
    }
    push(cur);
  }
  return out;
}

/** Wrap one caption onto at most two balanced lines. */
function wrap(s) {
  if (s.length <= LINE) return s;
  const mid = s.length / 2;
  let best = -1;
  for (let i = 0; i < s.length; i++) if (s[i] === " " && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
  return best < 0 ? s : s.slice(0, best) + "\n" + s.slice(best + 1);
}

const cues = [];
for (const scene of tl.order) {
  for (const b of scene.order) {
    if (b.speaker === "action") continue;
    const label = script.cast[b.speaker]?.label;
    const prefix = label ? `${label.toUpperCase()}: ` : "";
    const parts = chunk(b.text);
    const total = parts.reduce((n, p) => n + p.length, 0);
    const start = (scene.from + b.start) / tl.fps;
    const len = b.dur / tl.fps;
    let acc = 0;
    parts.forEach((p, i) => {
      const from = start + (len * acc) / total;
      acc += p.length;
      const to = start + (len * acc) / total + (i === parts.length - 1 ? 0.35 : 0);
      cues.push({ from, to, text: wrap((i === 0 ? prefix : "") + p.replace(/'/g, "’")) });
    });
  }
}

// A caption never runs into the one after it.
cues.forEach((c, i) => {
  if (cues[i + 1]) c.to = Math.min(c.to, cues[i + 1].from - 0.04);
});

const stamp = (t, sep) => {
  const ms = Math.round(t * 1000);
  const p = (n, w = 2) => String(n).padStart(w, "0");
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)}${sep}${p(ms % 1000, 3)}`;
};

const outDir = path.join(ROOT, "out");
mkdirSync(outDir, { recursive: true });
writeFileSync(path.join(outDir, `${NAME}.srt`), cues.map((c, i) => `${i + 1}\n${stamp(c.from, ",")} --> ${stamp(c.to, ",")}\n${c.text}\n`).join("\n"));
writeFileSync(path.join(outDir, `${NAME}.vtt`), "WEBVTT\n\n" + cues.map((c) => `${stamp(c.from, ".")} --> ${stamp(c.to, ".")}\n${c.text}\n`).join("\n"));
console.log(`Wrote ${cues.length} captions for a ${(tl.total / tl.fps).toFixed(1)} s film: out/${NAME}.srt and out/${NAME}.vtt`);
