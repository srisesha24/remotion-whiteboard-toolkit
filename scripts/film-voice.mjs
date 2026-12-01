// Records the voice track for the showcase film.
//
// The voices come from Kokoro, an open (Apache-2.0) text-to-speech model that
// runs on this computer. No account, no key, nothing sent to the internet
// after the one-time model download (about 90 MB, on the first run only).
//
// What it does, for every spoken line in src/film/script.json:
//   1. records the line one sentence at a time, in that speaker's voice
//   2. trims the silence off both ends of each sentence
//   3. joins the sentences with a set pause, so the pace is calm and even
//   4. saves public/audio/film/<line id>.wav
// and finally writes two small timing files the film is laid out from:
//   durations.json   how long each line is, in seconds
//   marks.json       when each sentence inside a line begins
//
// Run:             npm run film:voice
// Only some lines: node scripts/film-voice.mjs s3-lrn1 s4-coa1

import { KokoroTTS } from "kokoro-js";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = path.join(ROOT, "public", "audio", "film");
const DURATIONS = path.join(OUT_DIR, "durations.json");
const MARKS = path.join(OUT_DIR, "marks.json");

const script = JSON.parse(readFileSync(path.join(ROOT, "src", "film", "script.json"), "utf8"));
const only = process.argv.slice(2);
const beats = script.scenes
  .flatMap((s) => s.beats)
  .filter((b) => b.speaker !== "action")
  .filter((b) => only.length === 0 || only.includes(b.id));

// ---- Pauses, in seconds. These set the pace of the narration. ----
const STOP = 0.6; // after a full stop, question mark or exclamation mark
const COLON = 0.4; // after a colon or semicolon
const COMMA = 0.26; // the shortest any pause inside a sentence is allowed to be
const MIN_PAUSE = 0.12; // a silence shorter than this is part of a word, not a pause
const PAD = 0.04; // air kept before and after the speech
const FLOOR = 0.012; // anything quieter than this share of the loudest moment counts as silence

/** Split a line into its sentences (and at colons), keeping the punctuation.
 * One-word pieces such as "Oh!" stay attached to what follows. */
function split(text) {
  const raw = text.split(/(?<=[.?!:;])\s+/).filter(Boolean);
  const words = (s) => s.trim().split(/\s+/).length;
  const parts = [];
  for (let i = 0; i < raw.length; i++) {
    let piece = raw[i];
    while (words(piece) < 2 && i + 1 < raw.length) piece += " " + raw[++i];
    parts.push(piece);
  }
  if (parts.length > 1 && words(parts[parts.length - 1]) < 2) {
    const last = parts.pop();
    parts[parts.length - 1] += " " + last;
  }
  return parts;
}

/** Cut the silence off both ends of a clip, keeping a little air. */
function trim(samples, rate) {
  let peak = 0;
  for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
  const thr = FLOOR * peak;
  let a = 0;
  let b = samples.length - 1;
  while (a < b && Math.abs(samples[a]) < thr) a++;
  while (b > a && Math.abs(samples[b]) < thr) b--;
  a = Math.max(0, a - Math.round(PAD * rate));
  b = Math.min(samples.length - 1, b + Math.round(PAD * rate));
  return samples.slice(a, b + 1);
}

/** The voice already pauses briefly at commas. Any such pause shorter than
 * COMMA is widened to COMMA by adding silence in its middle. */
function widen(samples, rate) {
  let peak = 0;
  for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
  const thr = FLOOR * peak;
  const STEP = 0.005;
  const block = Math.round(STEP * rate);
  const quiet = [];
  for (let i = 0; i + block <= samples.length; i += block) {
    let m = 0;
    for (let k = 0; k < block; k++) m = Math.max(m, Math.abs(samples[i + k]));
    quiet.push(m < thr);
  }
  const edge = Math.ceil((PAD + 0.02) / STEP); // leave the air at the two ends alone
  const adds = []; // [sample index, samples of silence to add]
  let run = 0;
  for (let j = edge; j <= quiet.length - edge; j++) {
    if (j < quiet.length - edge && quiet[j]) run++;
    else {
      const len = run * STEP;
      if (len >= MIN_PAUSE && len < COMMA) adds.push([Math.round((j - run / 2) * block), Math.round((COMMA - len) * rate)]);
      run = 0;
    }
  }
  if (adds.length === 0) return samples;
  const out = new Float32Array(samples.length + adds.reduce((a, [, n]) => a + n, 0));
  let from = 0;
  let to = 0;
  for (const [at, n] of adds) {
    out.set(samples.subarray(from, at), to);
    to += at - from + n;
    from = at;
  }
  out.set(samples.subarray(from), to);
  return out;
}

/** Join the sentences with their pauses, fade the two ends, and bring the clip to a standard level.
 * Returns the samples and the second at which each sentence starts. */
function assemble(pieces, rate) {
  const gaps = pieces.map((p, i) => (i === pieces.length - 1 ? 0 : Math.max(0, Math.round(((/[:;]$/.test(p.text.trim()) ? COLON : STOP) - 2 * PAD) * rate))));
  const out = new Float32Array(pieces.reduce((a, p, i) => a + p.samples.length + gaps[i], 0));
  const starts = [];
  let to = 0;
  pieces.forEach((p, i) => {
    starts.push(Number((to / rate).toFixed(3)));
    out.set(p.samples, to);
    to += p.samples.length + gaps[i];
  });
  let peak = 0;
  for (let i = 0; i < out.length; i++) peak = Math.max(peak, Math.abs(out[i]));
  const gain = peak > 0 ? 0.89 / peak : 1;
  const fade = Math.round(0.012 * rate);
  for (let i = 0; i < out.length; i++) out[i] *= gain * Math.min(1, i / fade, (out.length - 1 - i) / fade);
  return { out, starts };
}

function wav(samples, rate) {
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + samples.length * 2, 4);
  buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), 44 + i * 2);
  return buf;
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const durations = existsSync(DURATIONS) ? JSON.parse(readFileSync(DURATIONS, "utf8")) : {};
  const marks = existsSync(MARKS) ? JSON.parse(readFileSync(MARKS, "utf8")) : {};

  console.log("Loading the voice model (the first run downloads about 90 MB; later runs are offline)...");
  const tts = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "q8", device: "cpu" });

  for (const b of beats) {
    const member = script.cast[b.speaker];
    if (!member) throw new Error(`Line "${b.id}" is spoken by "${b.speaker}", who is not in the "cast" list at the top of script.json.`);
    const text = b.tts ?? b.text;
    const pieces = [];
    let rate = 24000;
    for (const part of split(text)) {
      const audio = await tts.generate(part, { voice: member.voice, speed: member.speed });
      rate = audio.sampling_rate;
      pieces.push({ text: part, samples: widen(trim(audio.audio, rate), rate) });
    }
    const { out, starts } = assemble(pieces, rate);
    writeFileSync(path.join(OUT_DIR, `${b.id}.wav`), wav(out, rate));
    durations[b.id] = Number((out.length / rate).toFixed(3));
    marks[b.id] = starts;
    console.log(`${b.id.padEnd(8)} ${member.voice.padEnd(11)} ${String(durations[b.id]).padStart(6)}s  "${text.slice(0, 52)}${text.length > 52 ? "..." : ""}"`);
  }

  // Forget lines that are no longer in the script.
  const live = new Set(script.scenes.flatMap((s) => s.beats).map((b) => b.id));
  for (const id of Object.keys(durations)) if (!live.has(id)) delete durations[id];
  for (const id of Object.keys(marks)) if (!live.has(id)) delete marks[id];

  writeFileSync(DURATIONS, JSON.stringify(durations, null, 2) + "\n");
  writeFileSync(MARKS, JSON.stringify(marks, null, 2) + "\n");
  const total = Object.values(durations).reduce((a, d) => a + d, 0);
  console.log(`Done. ${beats.length} lines recorded; ${total.toFixed(1)} s of speech in the film.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
