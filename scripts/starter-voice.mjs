// Records the narration for the starter video.
//
// The voice is Kokoro, an open (Apache-2.0) text-to-speech model that runs on
// this computer: no account, no key, nothing sent to the internet after the
// one-time model download (about 90 MB, on the first run only).
//
// For each beat in src/starter/beats.json it writes
// public/audio/starter/<id>.mp3, plus durations.json with each clip's length.
//
// Run: npm run starter:voice
// To use another voice, set KOKORO_VOICE to a voice name such as am_michael
// (the list of voices is in docs/voiceover.md).

import { KokoroTTS } from "kokoro-js";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { findFfmpeg } from "./lib/ffmpeg.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = path.join(ROOT, "public", "audio", "starter");

// The words come from the same file the video reads.
const { beats } = JSON.parse(readFileSync(path.join(ROOT, "src", "starter", "beats.json"), "utf8"));
const VOICE = process.env.KOKORO_VOICE || "af_heart";

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });

  console.log("Loading the voice model (the first run downloads about 90 MB; later runs are offline)...");
  const tts = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "q8", device: "cpu" });

  const ffmpeg = findFfmpeg();
  const durations = {};

  for (const beat of beats) {
    console.log(`Recording ${beat.id}: "${beat.caption}"`);
    const audio = await tts.generate(beat.caption, { voice: VOICE });

    const wavPath = path.join(OUT_DIR, `${beat.id}.wav`);
    const mp3Path = path.join(OUT_DIR, `${beat.id}.mp3`);
    await audio.save(wavPath);
    execFileSync(ffmpeg, ["-y", "-loglevel", "error", "-i", wavPath, "-codec:a", "libmp3lame", "-qscale:a", "2", mp3Path]);
    rmSync(wavPath);

    durations[beat.id] = audio.audio.length / audio.sampling_rate;
  }

  writeFileSync(path.join(OUT_DIR, "durations.json"), JSON.stringify(durations, null, 2) + "\n");
  console.log(`Done. Recorded ${beats.length} clips in public/audio/starter.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
