import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import "./font";
import { Finish, LowerThird, WhyCard } from "./kit";
import { C, rgba, smooth } from "./look";
import { Beats, ColdOpen, Curve, Ending, Habits, Mix, Recall, Space } from "./scenes";
import scriptJson from "./script.json";
import { Durations, Marks, SceneT, ScriptDef, buildTimeline, speechWindows } from "./timeline";

// ---------------------------------------------------------------------------
// "Learning that lasts" -- the showcase film.
//
// Every line lives in script.json. The length of every recorded line lives in
// public/audio/film/durations.json. Picture, voice, music, sound cues and
// captions are all laid out from those two files, so they cannot drift apart:
// change a line, re-run `npm run film`, and everything re-times itself.
// ---------------------------------------------------------------------------

export const FILM_SCRIPT = scriptJson as unknown as ScriptDef;
export const FILM_FPS = FILM_SCRIPT.fps;
const AUDIO = "audio/film";

export const filmSchema = z.object({
  durations: z.record(z.string(), z.number()),
  marks: z.record(z.string(), z.array(z.number())),
  music: z.string(),
});

const COMPOSED_MUSIC = "music.wav";

/** Reads the measured voice timings that `npm run film:voice` wrote, and finds which music to play. */
export async function loadFilmTimings(): Promise<{ durations: Durations; marks: Marks; music: string }> {
  const read = async (name: string) => {
    try {
      const res = await fetch(staticFile(`${AUDIO}/${name}`));
      return res.ok ? await res.json() : {};
    } catch {
      return {};
    }
  };
  // soundtrack.json is written by scripts/setup-check.mjs: it names your own
  // music file (my-music.mp3) if you have added one, otherwise the composed music.
  const soundtrack = await read("soundtrack.json");
  return { durations: await read("durations.json"), marks: await read("marks.json"), music: soundtrack.music ?? COMPOSED_MUSIC };
}

/** Frames by which each scene overlaps the next: scenes dissolve through a bloom of light. */
const XF = 12;

// ---- The sound mix. 1 = full level. ----
const VOICE = 0.85;
/** The music sits low under the voice and lifts a little in the spaces between lines. */
const MUSIC_UNDER_VOICE = 0.2;
const MUSIC_BETWEEN = 0.55;
const SFX = 0.32;

/** On-screen wording for each "why it works" line: the narrator's reason in a few words. */
const WHY: Record<string, string> = {
  "s3-why": "Each time you come back, the memory fades more slowly.",
  "s4-why": "Recalling a memory strengthens it more than re-reading.",
  "s5-why": "Mixing feels harder. That effort is what makes it stick.",
};

/** Where each speaker's lines appear, and in which colour. */
const SPEAKERS: Record<string, { align: "left" | "right"; colour: string }> = {
  learner: { align: "left", colour: C.mint },
  coach: { align: "right", colour: C.amber },
};

const FOOTER = "Script · voice · music · captions · animation — all generated from one text file";

const picture = (id: string, t: number, b: Beats) => {
  switch (id) {
    case "cold":
      return <ColdOpen t={t} />;
    case "s1":
      return <Curve t={t} b={b} />;
    case "s2":
      return <Habits t={t} b={b} />;
    case "s3":
      return <Space t={t} b={b} />;
    case "s4":
      return <Recall t={t} b={b} />;
    case "s5":
      return <Mix t={t} b={b} />;
    case "s6":
      return <Ending t={t} b={b} footer={FOOTER} />;
    default:
      return null;
  }
};

const SceneShell: React.FC<{ id: string; scene: SceneT | null; frames: number; first: boolean }> = ({ id, scene, frames, first }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const b = useMemo(() => {
    const out: Beats = {};
    for (const beat of scene?.order ?? []) out[beat.id] = { s: beat.start / fps, e: beat.end / fps, marks: beat.marks };
    return out;
  }, [scene, fps]);
  // a very slow push in on every scene, so the picture is never perfectly still
  const push = 1 + 0.03 * Math.min(1, frame / frames);
  const bloom = first ? 0 : smooth(0, 5, frame) * (1 - smooth(6, 22, frame)) * 0.75;

  return (
    <AbsoluteFill style={{ opacity: first ? 1 : smooth(0, XF, frame) }}>
      <AbsoluteFill style={{ scale: String(push) }}>{picture(id, t, b)}</AbsoluteFill>
      {scene?.order
        .filter((beat) => SPEAKERS[beat.speaker])
        .map((beat) => {
          const show = smooth(beat.start - 3, beat.start + 5, frame) * (1 - smooth(beat.end + 4, beat.end + 11, frame));
          if (show <= 0) return null;
          const who = FILM_SCRIPT.cast[beat.speaker]?.label ?? beat.speaker;
          const { align, colour } = SPEAKERS[beat.speaker];
          return <LowerThird key={beat.id} who={who} text={`“${beat.text.replace(/'/g, "’")}”`} show={show} align={align} colour={colour} />;
        })}
      {scene?.order
        .filter((beat) => WHY[beat.id])
        .map((beat) => {
          const show = smooth(beat.start - 2, beat.start + 7, frame) * (1 - smooth(beat.end + 6, beat.end + 14, frame));
          return show > 0 ? <WhyCard key={beat.id} text={WHY[beat.id]} show={show} /> : null;
        })}
      <Finish t={t} frame={frame} />
      <AbsoluteFill
        style={{
          opacity: bloom,
          mixBlendMode: "screen",
          background: `radial-gradient(circle at 50% 46%, ${rgba(C.cream, 0.95)} 0%, ${rgba(C.amber, 0.55)} 24%, ${rgba(C.violet, 0.25)} 52%, transparent 78%)`,
        }}
      />
    </AbsoluteFill>
  );
};

export const Film: React.FC<z.infer<typeof filmSchema>> = ({ durations, marks, music }) => {
  const tl = useMemo(() => buildTimeline(FILM_SCRIPT, durations, marks), [durations, marks]);
  const fps = tl.fps;
  const speech = useMemo(() => speechWindows(tl), [tl]);

  // Music level for every frame: down under each line, up a little between them, eased so it never pumps.
  const level = useMemo(() => {
    const out = new Array<number>(tl.total + 1);
    let v = MUSIC_BETWEEN;
    for (let f = 0; f <= tl.total; f++) {
      const t = f / fps;
      const speaking = speech.some((s) => t > s.start - 0.3 && t < s.end + 0.15);
      const target = speaking ? MUSIC_UNDER_VOICE : MUSIC_BETWEEN;
      v += (target - v) * (target < v ? 0.2 : 0.06);
      out[f] = v;
    }
    return out;
  }, [tl, speech, fps]);

  const shots = [{ id: "cold", scene: null as SceneT | null, from: 0, frames: tl.titleFrames }, ...tl.order.map((s) => ({ id: s.id, scene: s as SceneT | null, from: s.from, frames: s.duration }))];
  const hasVoice = Object.keys(durations).length > 0;

  return (
    <AbsoluteFill style={{ backgroundColor: C.night }}>
      {shots.map((s, i) => (
        <Sequence key={s.id} name={s.scene ? `${s.id} · ${s.scene.title}` : "Opening"} from={s.from} durationInFrames={s.frames + (i === shots.length - 1 ? 0 : XF)}>
          <SceneShell id={s.id} scene={s.scene} frames={s.frames} first={i === 0} />
        </Sequence>
      ))}

      {hasVoice && (
        <>
          <Audio src={staticFile(`${AUDIO}/${music}`)} volume={(f) => level[Math.max(0, Math.min(level.length - 1, f))]} />
          <Audio src={staticFile(`${AUDIO}/sfx.wav`)} volume={SFX} />
          {tl.order.flatMap((scene) =>
            scene.order
              .filter((beat) => beat.speaker !== "action" && durations[beat.id] !== undefined)
              .map((beat) => (
                <Sequence key={beat.id} name={beat.id} from={scene.from + beat.start} durationInFrames={beat.dur + 15} layout="none">
                  <Audio src={staticFile(`${AUDIO}/${beat.id}.wav`)} volume={VOICE} />
                </Sequence>
              )),
          )}
        </>
      )}
    </AbsoluteFill>
  );
};
