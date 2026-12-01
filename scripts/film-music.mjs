// Composes the music and the soft sound cues for the showcase film.
//
// Every sound is built from scratch out of sine waves, so there is nothing to
// download and nothing to license. The music follows the film: it reads the
// same timeline the picture uses, starts a bar exactly where scene 1 begins,
// grows through the three habits and lands on its home chord under the end
// title.
//
// The piece: F major, 100 beats per minute, one chord a bar (F, D minor,
// B flat, C). Soft piano, a warm pad, a gentle bass, a felt pulse and a
// marimba answering off the beat. No drums.
//
// Prefer your own music? Save it as public/audio/film/my-music.mp3 and the
// film plays that in place of this. See docs/sound.md.
//
// Run: npm run film:music
// Out: public/audio/film/music.wav and sfx.wav

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildTimeline, soundCues } from "../src/film/timeline.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public", "audio", "film");
const script = JSON.parse(readFileSync(path.join(ROOT, "src", "film", "script.json"), "utf8"));
const readJson = (name) => {
  try {
    return JSON.parse(readFileSync(path.join(OUT, name), "utf8"));
  } catch {
    return {};
  }
};
const tl = buildTimeline(script, readJson("durations.json"), readJson("marks.json"));
const cues = soundCues(tl);
const FILM = tl.total / tl.fps; // length of the film in seconds
const S = Object.fromEntries(tl.order.map((s) => [s.id, s.from / tl.fps])); // when each scene starts

// ---- Levels you can change ----
const CUE_LEVEL = 0.4; // how loud the sound cues are (1 = as composed, 0 = none)
const MUSIC_PEAK = 0.5; // loudest moment of the music, as a share of full scale

const SR = 44100;
const TOTAL = FILM + 0.6;
const N = Math.ceil(TOTAL * SR);
const TAU = Math.PI * 2;
const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
let seed = 7;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
/** One-pole filter coefficient for a cut-off frequency in Hz. */
const coef = (fc) => 1 - Math.exp((-TAU * fc) / SR);

const bus = () => ({ L: new Float32Array(N), R: new Float32Array(N) });
const low = bus(); // bass, pad and pulse
const wet = bus(); // piano, marimba, melody: sent through the reverb
const fx = bus(); // the sound cues that follow the picture

/** Add a decaying note built from sine partials: [frequency ratio, level, decay time]. */
function note(b, t0, midi, { amp = 0.2, pan = 0, partials = [[1, 1, 1.1]], attack = 0.006, len = 3 } = {}) {
  const f0 = hz(midi);
  const i0 = Math.max(0, Math.round(t0 * SR));
  const n = Math.min(N - i0, Math.round(len * SR));
  const gl = amp * Math.cos(((pan + 1) * Math.PI) / 4);
  const gr = amp * Math.sin(((pan + 1) * Math.PI) / 4);
  for (const [ratio, level, tau] of partials) {
    if (f0 * ratio > 16000) continue;
    const w = (TAU * f0 * ratio) / SR;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const env = Math.min(1, t / attack) * Math.exp(-t / tau);
      const s = Math.sin(w * i) * env * level;
      b.L[i0 + i] += s * gl;
      b.R[i0 + i] += s * gr;
    }
  }
}

// Timbres: each is a list of [frequency ratio, level, decay time in seconds].
const PIANO = [[1, 1, 1.2], [2, 0.32, 0.7], [3, 0.1, 0.4], [4, 0.04, 0.25]];
const MALLET = [[1, 1, 0.45], [4, 0.22, 0.12], [9.2, 0.05, 0.05]];
const SOFT_BELL = [[1, 1, 2.2], [2.0, 0.3, 1.5], [3.01, 0.1, 0.9]];

// ---------------------------------------------------------------------------
// Harmony and form
// ---------------------------------------------------------------------------
const BEAT = 60 / 100;
const BAR = BEAT * 4;
const EIGHTH = BEAT / 2;
const CHORDS = [
  { bass: 41, pad: [53, 57, 60, 65], hand: [53, 57, 60, 65, 69] }, // F
  { bass: 38, pad: [50, 57, 62, 65], hand: [50, 57, 62, 65, 69] }, // D minor
  { bass: 46, pad: [53, 58, 62, 65], hand: [46, 58, 62, 65, 70] }, // B flat
  { bass: 36, pad: [52, 55, 60, 64], hand: [48, 55, 60, 64, 67] }, // C
];
// The bar lines are placed so that a downbeat falls exactly where scene 1 begins.
const OFFSET = S.s1 - BAR * Math.floor(S.s1 / BAR);
const barTime = (b) => OFFSET + b * BAR;
const FIRST = Math.round((S.s1 - OFFSET) / BAR); // the bar the piano figure starts on
// The last bar is one held home chord. It begins on the bar line nearest the end title.
const home = cues.find((c) => c.kind === "home")?.t ?? FILM - 4;
const LAST = Math.round((home - OFFSET) / BAR);
const turn = (b) => (((b - FIRST) % 4) + 4) % 4;
const chordOf = (b) => {
  if (b >= LAST) return CHORDS[0];
  if (b === LAST - 1) return CHORDS[3]; // C leads home to F
  return CHORDS[turn(b)];
};

// How busy each layer is, scene by scene (0 = silent, 1 = full).
const section = (t) => {
  if (t < S.s1) return { pad: 0.9, piano: 0.3, bass: 0, pulse: 0, mallet: 0, lead: 0 };
  if (t < S.s2) return { pad: 0.8, piano: 0.55, bass: 0.5, pulse: 0, mallet: 0, lead: 0 };
  if (t < S.s3) return { pad: 0.7, piano: 0.8, bass: 0.8, pulse: 0.6, mallet: 0.4, lead: 0 };
  if (t < S.s4) return { pad: 0.7, piano: 0.75, bass: 0.75, pulse: 0.7, mallet: 0.35, lead: 0 };
  if (t < S.s5) return { pad: 0.75, piano: 0.85, bass: 0.85, pulse: 0.8, mallet: 0.6, lead: 0.4 };
  if (t < S.s6) return { pad: 0.75, piano: 0.9, bass: 0.9, pulse: 0.9, mallet: 0.8, lead: 0.5 };
  return { pad: 0.85, piano: 1, bass: 1, pulse: 1, mallet: 0.9, lead: 1 };
};

/** A very soft, low thump: felt more than heard. */
function pulse(t0, amp) {
  const i0 = Math.round(t0 * SR);
  let ph = 0;
  for (let i = 0; i < 0.3 * SR && i0 + i < N; i++) {
    const tt = i / SR;
    ph += (TAU * (62 + 46 * Math.exp(-tt / 0.03))) / SR;
    const s = Math.sin(ph) * Math.exp(-tt / 0.11) * Math.min(1, tt / 0.003) * amp;
    low.L[i0 + i] += s;
    low.R[i0 + i] += s;
  }
}

// The piano figure: which note of the chord falls on each eighth note of the bar.
const FIGURE = [0, 2, 3, 2, 4, 2, 3, 2];
// The melody: four bars, one phrase per chord. [beat, note]
const THEME = [
  [[0, 65], [1.5, 69], [3, 72]],
  [[0, 74], [1.5, 69], [3, 65]],
  [[0, 70], [1.5, 74], [3, 72]],
  [[0, 72], [1.5, 67], [3, 64]],
];

for (let b = -1; b <= LAST; b++) {
  const t0 = barTime(b);
  const ch = chordOf(b);
  const sec = section(t0 + 0.05);
  const hold = b === LAST ? FILM - t0 : BAR;

  // Pad: a soft sustained chord under everything, overlapping the next bar so there is no seam.
  {
    const i0 = Math.max(0, Math.round((t0 - 0.5) * SR));
    const i1 = Math.min(N, Math.round((t0 + hold + 0.9) * SR));
    ch.pad.forEach((m, v) => {
      const wa = (TAU * hz(m) * 1.0017) / SR;
      const wb = (TAU * hz(m) * 0.9983) / SR;
      const wo = (TAU * hz(m + 12)) / SR;
      const pan = (v / (ch.pad.length - 1)) * 0.8 - 0.4;
      for (let i = i0; i < i1; i++) {
        const t = i / SR;
        const env = smooth(t0 - 0.5, t0 + 0.5, t) * (1 - smooth(t0 + hold - 0.3, t0 + hold + 0.9, t));
        const s = (Math.sin(wa * i) + Math.sin(wb * i) + 0.22 * Math.sin(wo * i)) * env * 0.026 * sec.pad;
        low.L[i] += s * (0.5 - pan * 0.5);
        low.R[i] += s * (0.5 + pan * 0.5);
      }
    });
  }

  if (b === LAST) {
    // The landing: one rolled home chord and a low note.
    pulse(t0, 0.08);
    note(low, t0, ch.bass, { amp: 0.09, partials: [[1, 1, 1.8], [2, 0.3, 1.2]], attack: 0.02, len: 4.2 });
    [53, 60, 65, 69, 72, 77].forEach((m, k) => note(wet, t0 + k * 0.035, m, { amp: 0.07, pan: k * 0.24 - 0.6, partials: PIANO.map(([r, l, tau]) => [r, l, tau * 1.8]), len: 4.6 }));
    continue;
  }
  if (b < FIRST) {
    // Before the first words: the pad and a few slow piano notes.
    for (const k of [0, 4]) if (t0 + k * EIGHTH > 0.3) note(wet, t0 + k * EIGHTH, ch.hand[k === 0 ? 3 : 4] + 12, { amp: 0.05, pan: k ? 0.3 : -0.3, partials: PIANO, len: 3 });
    continue;
  }

  // Piano: a steady broken chord, leaning on beats one and three.
  if (sec.piano > 0)
    for (let k = 0; k < 8; k++) {
      const strong = k === 0 || k === 4;
      const m = ch.hand[FIGURE[k]] + (k === 0 ? 0 : 12);
      note(wet, t0 + k * EIGHTH + (rnd() - 0.5) * 0.01, m, { amp: (strong ? 0.075 : 0.05 + rnd() * 0.012) * sec.piano, pan: FIGURE[k] * 0.28 - 0.56, partials: PIANO, len: 2.6 });
    }
  // Bass: one long soft note a bar, with a short one leading into beat three.
  if (sec.bass > 0) {
    note(low, t0, ch.bass, { amp: 0.085 * sec.bass, partials: [[1, 1, 0.9], [2, 0.35, 0.6], [3, 0.1, 0.4]], attack: 0.012, len: 2.2 });
    note(low, t0 + 3 * EIGHTH, ch.bass, { amp: 0.055 * sec.bass, partials: [[1, 1, 0.5], [2, 0.35, 0.35]], attack: 0.012, len: 1.2 });
    note(low, t0 + 4 * EIGHTH, ch.bass + 7, { amp: 0.06 * sec.bass, partials: [[1, 1, 0.7], [2, 0.3, 0.5]], attack: 0.012, len: 1.6 });
  }
  // Pulse: every beat when the scene is busy, beats one and three when it is not.
  if (sec.pulse > 0) for (const beat of sec.pulse >= 0.65 ? [0, 1, 2, 3] : [0, 2]) pulse(t0 + beat * BEAT, (beat % 2 ? 0.05 : 0.075) * (0.6 + 0.4 * sec.pulse));
  // Marimba: two notes of the chord, answering off the beat.
  if (sec.mallet > 0)
    for (const k of sec.mallet >= 0.55 ? [1, 3, 5, 7] : [3, 7]) {
      note(wet, t0 + k * EIGHTH, ch.hand[2] + 12, { amp: 0.05 * sec.mallet, pan: 0.45, partials: MALLET, len: 1.2 });
      note(wet, t0 + k * EIGHTH + 0.006, ch.hand[3] + 12, { amp: 0.042 * sec.mallet, pan: 0.6, partials: MALLET, len: 1.2 });
    }
  // Melody: a soft, rounded tone in the middle of the keyboard.
  if (sec.lead > 0) for (const [beat, midi] of THEME[turn(b)]) note(wet, t0 + beat * BEAT, midi + 12, { amp: 0.055 * sec.lead, pan: 0.15, partials: SOFT_BELL, attack: 0.012, len: 3.2 });
}

// ---------------------------------------------------------------------------
// Sound cues that follow the picture. All of them are soft, rounded and low:
// nothing bright, nothing with a sharp start.
// ---------------------------------------------------------------------------
const STEP_NOTES = [65, 69, 72]; // F, A, C: one note of the home chord per habit
for (const c of cues) {
  if (c.kind === "step") {
    note(fx, c.t, STEP_NOTES[c.n], { amp: 0.3 * CUE_LEVEL, pan: (c.n - 1) * 0.35, partials: SOFT_BELL, attack: 0.015, len: 3 });
    note(fx, c.t + 0.02, STEP_NOTES[c.n] - 12, { amp: 0.14 * CUE_LEVEL, pan: (c.n - 1) * 0.35, partials: PIANO, attack: 0.015, len: 2 });
  } else if (c.kind === "glow") {
    note(fx, c.t, 60, { amp: 0.22 * CUE_LEVEL, pan: 0, partials: [[1, 1, 1.6], [1.5, 0.4, 1.2]], attack: 0.12, len: 3 });
  } else if (c.kind === "flip") {
    note(fx, c.t, 72, { amp: 0.24 * CUE_LEVEL, pan: 0, partials: MALLET, attack: 0.008, len: 1.2 });
    note(fx, c.t + 0.11, 77, { amp: 0.2 * CUE_LEVEL, pan: 0.1, partials: MALLET, attack: 0.008, len: 1.2 });
  } else if (c.kind === "home") {
    [65, 69, 72].forEach((m, k) => note(fx, c.t + k * 0.09, m, { amp: 0.16 * CUE_LEVEL, pan: k * 0.3 - 0.3, partials: SOFT_BELL, attack: 0.02, len: 4 }));
  }
}

// ---------------------------------------------------------------------------
// Reverb (four combs and two all-passes per side), tone, level
// ---------------------------------------------------------------------------
function reverb(x, combs, allpasses, fb = 0.8) {
  const out = new Float32Array(N);
  for (const d of combs) {
    const buf = new Float32Array(d);
    let p = 0;
    let lp = 0;
    for (let i = 0; i < N; i++) {
      const y = buf[p];
      lp = y * 0.72 + lp * 0.28; // damp the tail
      buf[p] = x[i] + lp * fb;
      p = (p + 1) % d;
      out[i] += y;
    }
  }
  for (const d of allpasses) {
    const buf = new Float32Array(d);
    let p = 0;
    for (let i = 0; i < N; i++) {
      const bb = buf[p];
      const y = -out[i] * 0.5 + bb;
      buf[p] = out[i] + bb * 0.5;
      out[i] = y;
      p = (p + 1) % d;
    }
  }
  return out;
}
const room = (b, amount, fb) => ({
  L: reverb(b.L, [1557, 1617, 1491, 1422], [225, 556], fb).map((v) => v * amount),
  R: reverb(b.R, [1580, 1640, 1513, 1445], [241, 579], fb).map((v) => v * amount),
});

/** Mix tracks, roll off the very top end, fade the two ends, and set the level. */
function finish(tracks, peakTarget, { fadeIn = 0.3, fadeOut = true, tone = 11000, fixedGain = 0 } = {}) {
  const L = new Float32Array(N);
  const R = new Float32Array(N);
  for (const t of tracks) {
    for (let i = 0; i < N; i++) {
      L[i] += t.L[i];
      R[i] += t.R[i];
    }
  }
  const k = coef(tone);
  let a = 0;
  let b = 0;
  let peak = 0;
  for (let i = 0; i < N; i++) {
    a += k * (L[i] - a);
    b += k * (R[i] - b);
    const t = i / SR;
    const g = smooth(0, fadeIn, t) * (fadeOut ? 1 - smooth(FILM - 1.6, FILM + 0.3, t) : 1);
    L[i] = a * g;
    R[i] = b * g;
    peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  }
  // With fixedGain the level is simply multiplied, so making one cue softer never makes the others louder.
  const gain = fixedGain || peakTarget / peak;
  let sq = 0;
  for (let i = 0; i < N; i++) {
    L[i] *= gain;
    R[i] *= gain;
    sq += L[i] * L[i] + R[i] * R[i];
  }
  return { L, R, gain, rmsDb: 10 * Math.log10(sq / (2 * N) + 1e-12) };
}

function writeWav(file, { L, R }) {
  const buf = Buffer.alloc(44 + N * 4);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + N * 4, 4);
  buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) {
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i])) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i])) * 32767), 46 + i * 4);
  }
  writeFileSync(path.join(OUT, file), buf);
}

mkdirSync(OUT, { recursive: true });
const music = finish([low, wet, room(wet, 0.3), room(low, 0.06)], MUSIC_PEAK, { fadeIn: 1.0, tone: 5000 });
const sfx = finish([fx, room(fx, 0.3)], 0.6, { fadeIn: 0.2, fadeOut: false, tone: 3800, fixedGain: 0.9 });
writeWav("music.wav", music);
writeWav("sfx.wav", sfx);
console.log(`music.wav  ${FILM.toFixed(1)} s  ${Math.round(60 / BEAT)} bpm  bars ${FIRST} to ${LAST}  average level ${music.rmsDb.toFixed(1)} dBFS`);
console.log(`sfx.wav    ${cues.length} sound cues  average level ${sfx.rmsDb.toFixed(1)} dBFS`);
