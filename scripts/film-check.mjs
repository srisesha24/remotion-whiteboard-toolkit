// Checks the sound of the rendered film by measurement, so problems are caught
// before anyone has to sit through the video:
//   - is anything clipping (too loud)?
//   - is there dead air (a silent stretch)?
//   - how far does the voice sit above the music?
//
// It reads the soundtrack out of out/learning-that-lasts.mp4 with the FFmpeg
// that ships inside Remotion, and compares it with the film's own timeline.
//
// Run: npm run film:check

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildTimeline, speechWindows } from "../src/film/timeline.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const VIDEO = process.argv[2] ?? path.join(ROOT, "out", "learning-that-lasts.mp4");
if (!existsSync(VIDEO)) {
  console.error(`Cannot find ${path.relative(ROOT, VIDEO)}. Render the film first: npm run film`);
  process.exit(1);
}

function findFfmpeg() {
  const pkg = {
    win32: "compositor-win32-x64-msvc/ffmpeg.exe",
    darwin: process.arch === "arm64" ? "compositor-darwin-arm64/ffmpeg" : "compositor-darwin-x64/ffmpeg",
    linux: process.arch === "arm64" ? "compositor-linux-arm64-gnu/ffmpeg" : "compositor-linux-x64-gnu/ffmpeg",
  }[process.platform];
  const bundled = path.join(ROOT, "node_modules", "@remotion", pkg ?? "");
  return pkg && existsSync(bundled) ? bundled : "ffmpeg";
}

const script = JSON.parse(readFileSync(path.join(ROOT, "src", "film", "script.json"), "utf8"));
const readJson = (name) => JSON.parse(readFileSync(path.join(ROOT, "public", "audio", "film", name), "utf8"));
const tl = buildTimeline(script, readJson("durations.json"), readJson("marks.json"));
const speech = speechWindows(tl);
const FILM = tl.total / tl.fps;

const tmp = path.join(ROOT, "out", "_soundtrack.wav");
execFileSync(findFfmpeg(), ["-y", "-loglevel", "error", "-i", VIDEO, "-vn", "-c:a", "pcm_s16le", tmp]);
const buf = readFileSync(tmp);
rmSync(tmp);

let p = 12;
let fmt = null;
let data = null;
while (p < buf.length - 8) {
  const id = buf.toString("ascii", p, p + 4);
  const size = buf.readUInt32LE(p + 4);
  if (id === "fmt ") fmt = { ch: buf.readUInt16LE(p + 10), sr: buf.readUInt32LE(p + 12) };
  if (id === "data") {
    data = { start: p + 8, size: Math.min(size, buf.length - p - 8) };
    break;
  }
  p += 8 + size + (size % 2);
}
const { ch, sr } = fmt;
const frames = Math.floor(data.size / (2 * ch));
const seconds = frames / sr;

const WIN = Math.round(sr * 0.05); // measure in 50 ms windows
const levels = [];
let peak = 0;
let clipped = 0;
for (let w = 0; w * WIN < frames; w++) {
  let sq = 0;
  let n = 0;
  for (let i = w * WIN; i < Math.min(frames, (w + 1) * WIN); i++) {
    for (let c = 0; c < ch; c++) {
      const v = buf.readInt16LE(data.start + (i * ch + c) * 2) / 32768;
      sq += v * v;
      n++;
      const a = Math.abs(v);
      if (a > peak) peak = a;
      if (a >= 0.999) clipped++;
    }
  }
  levels.push(sq > 0 ? 10 * Math.log10(sq / n) : -120);
}
const mean = (a, b) => {
  const xs = levels.slice(Math.round(a / 0.05), Math.max(Math.round(a / 0.05) + 1, Math.round(b / 0.05)));
  return 10 * Math.log10(xs.reduce((s, l) => s + Math.pow(10, l / 10), 0) / xs.length);
};

// Dead air: any stretch quieter than -55 dBFS for a quarter of a second or more.
const quiet = [];
let run = null;
levels.forEach((l, w) => {
  const t = w * 0.05;
  if (t > 0.8 && t < FILM - 0.8 && l < -55) run = run ?? t;
  else if (run !== null) {
    if (t - run >= 0.25) quiet.push(`${run.toFixed(1)}-${t.toFixed(1)} s`);
    run = null;
  }
});

const voice = speech.map((s) => mean(s.start, s.end));
const between = speech
  .slice(1)
  .map((s, i) => ({ len: s.start - speech[i].end, level: mean(speech[i].end + 0.1, s.start - 0.05) }))
  .filter((g) => g.len > 0.3);
const voiceAvg = voice.reduce((a, b) => a + b, 0) / voice.length;
const musicAvg = between.reduce((a, g) => a + g.level, 0) / Math.max(1, between.length);
const peakDb = 20 * Math.log10(peak);

const ok = (pass, text) => console.log(`${pass ? "  ok  " : "  CHECK"} ${text}`);
console.log(`\nSound check: ${path.relative(ROOT, VIDEO)}  (${seconds.toFixed(1)} s, ${sr} Hz, ${ch} channels)\n`);
ok(Math.abs(seconds - FILM) < 0.3, `length matches the timeline (${FILM.toFixed(1)} s)`);
ok(clipped === 0 && peakDb < -0.3, `no clipping: loudest moment is ${peakDb.toFixed(1)} dBFS`);
ok(quiet.length === 0, quiet.length === 0 ? "no dead air anywhere in the film" : `silent stretches at ${quiet.join(", ")}`);
ok(Math.min(...voice) > voiceAvg - 6, `voice is even: average ${voiceAvg.toFixed(1)} dBFS, quietest line ${Math.min(...voice).toFixed(1)} dBFS`);
ok(voiceAvg - musicAvg > 6, `music between lines sits ${(voiceAvg - musicAvg).toFixed(1)} dB under the voice (it drops further while someone is speaking)`);
console.log("");
