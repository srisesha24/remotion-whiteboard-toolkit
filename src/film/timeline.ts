// Turns script.json + the measured length of every voice clip into a
// frame-accurate timeline.
//
// This file is deliberately "plain": no JSX and only type syntax that Node can
// strip, so BOTH the Remotion film and the Node scripts in scripts/ (captions,
// music, audio check) import the very same code. One timeline, no drift.

/** Who speaks a beat. "action" is a silent beat with a fixed length. */
export type Speaker = string;

export type BeatDef = {
  id: string;
  speaker: Speaker;
  text: string;
  /** Spelling handed to the voice engine when the on-screen text is misread. */
  tts?: string;
  /** Fixed length for silent "action" beats. */
  seconds?: number;
  /** Pause after this beat, overriding the default. */
  gap?: number;
};

export type SceneDef = {
  id: string;
  title: string;
  lead?: number;
  tail?: number;
  beats: BeatDef[];
};

export type CastMember = { voice: string; speed: number; label?: string };

export type ScriptDef = {
  title: string;
  fps: number;
  titleCardSeconds: number;
  defaults: { lead: number; gap: number; tail: number };
  cast: Record<string, CastMember>;
  scenes: SceneDef[];
};

export type BeatT = {
  id: string;
  speaker: Speaker;
  text: string;
  /** Scene-local frames. */
  start: number;
  end: number;
  dur: number;
  /** Scene-local seconds at which each sentence of the line begins. */
  marks: number[];
};

export type SceneT = {
  id: string;
  title: string;
  /** Global frame the scene starts on. */
  from: number;
  duration: number;
  beats: Record<string, BeatT>;
  order: BeatT[];
};

export type Timeline = {
  fps: number;
  total: number;
  titleFrames: number;
  scenes: Record<string, SceneT>;
  order: SceneT[];
};

export type Durations = Record<string, number>;
export type Marks = Record<string, number[]>;

/** Rough spoken length, used only until real audio has been generated. */
const estimate = (text: string) => Math.max(1, text.split(/\s+/).length / 2.4);

const beatSeconds = (b: BeatDef, durations: Durations) =>
  b.speaker === "action" ? (b.seconds ?? 1) : (durations[b.id] ?? estimate(b.text));

export function buildTimeline(script: ScriptDef, durations: Durations, marks: Marks = {}): Timeline {
  const { fps, defaults } = script;
  const titleFrames = Math.round(script.titleCardSeconds * fps);
  const scenes: Record<string, SceneT> = {};
  const order: SceneT[] = [];
  let cursor = titleFrames;

  for (const s of script.scenes) {
    const beats: Record<string, BeatT> = {};
    const beatOrder: BeatT[] = [];
    let t = s.lead ?? defaults.lead;
    s.beats.forEach((b, i) => {
      const len = beatSeconds(b, durations);
      const start = Math.round(t * fps);
      const end = Math.round((t + len) * fps);
      const beat: BeatT = {
        id: b.id,
        speaker: b.speaker,
        text: b.text,
        start,
        end,
        dur: end - start,
        marks: (marks[b.id] ?? [0]).map((m) => t + m),
      };
      beats[b.id] = beat;
      beatOrder.push(beat);
      t += len;
      if (i < s.beats.length - 1) t += b.gap ?? defaults.gap;
    });
    t += s.tail ?? defaults.tail;
    const duration = Math.round(t * fps);
    const scene: SceneT = { id: s.id, title: s.title, from: cursor, duration, beats, order: beatOrder };
    scenes[s.id] = scene;
    order.push(scene);
    cursor += duration;
  }

  return { fps, total: cursor, titleFrames, scenes, order };
}

/** Every spoken line as absolute seconds: used for music ducking, captions and checks. */
export function speechWindows(tl: Timeline): { id: string; speaker: Speaker; start: number; end: number }[] {
  return tl.order.flatMap((s) =>
    s.order
      .filter((b) => b.speaker !== "action")
      .map((b) => ({ id: b.id, speaker: b.speaker, start: (s.from + b.start) / tl.fps, end: (s.from + b.end) / tl.fps })),
  );
}

/** Soft sound cues that follow the picture, as absolute seconds. The music script reads these. */
export function soundCues(tl: Timeline): { t: number; kind: "glow" | "step" | "flip" | "home"; n: number }[] {
  const fps = tl.fps;
  const abs = (scene: string, beat: string, mark = 0) => {
    const s = tl.scenes[scene];
    const b = s?.beats[beat];
    return s && b ? s.from / fps + (b.marks[mark] ?? b.start / fps) : -1;
  };
  const cues: { t: number; kind: "glow" | "step" | "flip" | "home"; n: number }[] = [
    { t: 1.3, kind: "glow", n: 0 }, // the seed lands in the opening
    { t: abs("s2", "s2-vo1", 0), kind: "step", n: 0 },
    { t: abs("s2", "s2-vo1", 1), kind: "step", n: 1 },
    { t: abs("s2", "s2-vo1", 2), kind: "step", n: 2 },
    { t: abs("s4", "s4-lrn1", 0) + 0.15, kind: "flip", n: 0 },
    { t: abs("s6", "s6-vo1", 0), kind: "step", n: 0 },
    { t: abs("s6", "s6-vo1", 1), kind: "step", n: 1 },
    { t: abs("s6", "s6-vo1", 2), kind: "step", n: 2 },
    { t: abs("s6", "s6-vo2", 0) + 0.2, kind: "home", n: 0 },
  ];
  return cues.filter((c) => c.t >= 0);
}
