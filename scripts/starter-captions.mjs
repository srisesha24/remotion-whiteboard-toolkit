// Writes caption files (SRT and WebVTT) for the starter video from the same
// beats.json the video is built from, so the captions always match the screen.
//
// Each beat lasts `beatFrames` frames. A long line is split into caption-sized
// pieces spread across its beat; a short line becomes one caption. Captions
// never overlap.
//
// Run: npm run starter:captions
// Out: out/starter.srt and out/starter.vtt

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const { fps, beatFrames, beats } = JSON.parse(readFileSync(path.join(ROOT, "src", "starter", "beats.json"), "utf8"));

const MAX = 84; // two lines of ~42 characters
const LINE = 42; // wrap target for a single caption line

/** Break a line into caption-sized chunks at sentence, then clause, then word boundaries. */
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
    // Too long for one caption: split into evenly sized pieces, breaking after
    // a comma when one falls close to the target length.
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
  for (let i = 0; i < s.length; i++)
    if (s[i] === " " && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
  return best < 0 ? s : s.slice(0, best) + "\n" + s.slice(best + 1);
}

const cues = [];
beats.forEach((beat, i) => {
  const start = (i * beatFrames) / fps;
  const len = beatFrames / fps;
  const parts = chunk(beat.caption);
  const total = parts.reduce((n, p) => n + p.length, 0) || 1;
  let acc = 0;
  parts.forEach((p, j) => {
    const from = start + (len * acc) / total;
    acc += p.length;
    const to = start + (len * acc) / total + (j === parts.length - 1 ? 0.35 : 0);
    cues.push({ from, to, text: wrap(p.replace(/'/g, "’")) });
  });
});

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
writeFileSync(
  path.join(outDir, "starter.srt"),
  cues.map((c, i) => `${i + 1}\n${stamp(c.from, ",")} --> ${stamp(c.to, ",")}\n${c.text}\n`).join("\n")
);
writeFileSync(
  path.join(outDir, "starter.vtt"),
  "WEBVTT\n\n" + cues.map((c) => `${stamp(c.from, ".")} --> ${stamp(c.to, ".")}\n${c.text}\n`).join("\n")
);
const runtime = ((beats.length * beatFrames) / fps).toFixed(1);
console.log(`Wrote ${cues.length} captions (${runtime}s runtime) to out/starter.srt and out/starter.vtt`);
