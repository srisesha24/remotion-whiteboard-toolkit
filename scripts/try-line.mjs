// Hear how a line will sound before you put it in a script.
//
// Run:  node scripts/try-line.mjs "The line you want to hear." af_heart 0.92
//       (the voice and the speed are optional)
// Out:  out/try-line.wav  -- open it to listen.
//
// Useful when a word is mispronounced: try different spellings here, then put
// the one that sounds right in the line's "tts" field in the script.

import { KokoroTTS } from "kokoro-js";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const [text, voice = "af_heart", speed = "0.92", name = "try-line"] = process.argv.slice(2);
if (!text) {
  console.error('Give the line in quotes, for example:  node scripts/try-line.mjs "Hello there." af_heart');
  process.exit(1);
}

const tts = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "q8", device: "cpu" });
const audio = await tts.generate(text, { voice, speed: Number(speed) });
mkdirSync(path.join(ROOT, "out"), { recursive: true });
const file = path.join(ROOT, "out", `${name}.wav`);
await audio.save(file);
console.log(`Saved out/${name}.wav  (${(audio.audio.length / audio.sampling_rate).toFixed(2)} s, voice ${voice}, speed ${speed})`);
