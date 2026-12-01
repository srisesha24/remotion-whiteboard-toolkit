import React from "react";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig, Sequence } from "remotion";
import { z } from "zod";
import { DrawnPath, DrawnUnderline } from "../lib/draw";
import { BEATS, BEAT_FRAMES, STARTER_FRAMES, type Beat } from "./beats";

/**
 * The starter video: three short lines in the whiteboard style.
 *
 * What reads as "whiteboard" is the stroke that draws itself (an SVG path
 * revealed with strokeDashoffset and pathLength=1 -- no picture of a hand or a
 * marker is needed). Each beat draws an icon, reveals a caption, and plays a
 * narration clip recorded by scripts/starter-voice.mjs.
 *
 * The words live in beats.json. Change them there, then run: npm run starter
 */

export const starterSchema = z.object({});

const INK = "#222222";
const PAPER = "#FDFBF3";

const CANVAS_W = 1280;
const CANVAS_H = 720;

export { STARTER_FRAMES };

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

type IconProps = { cx: number; cy: number; r: number; progress: number };

// Lightbulb: circle "glass" + filament base + rays (rays only once the glass
// has finished drawing, so the reveal reads as one thing at a time).
const IdeaIcon: React.FC<IconProps> = ({ cx, cy, r, progress }) => {
  const bulbR = r * 0.5;
  const bulbCy = cy - r * 0.18;
  const bulbProgress = clamp01(interpolate(progress, [0, 0.55], [0, 1]));
  const rayProgress = clamp01(interpolate(progress, [0.55, 1], [0, 1]));
  const rayAngles = [-60, -30, 0, 30, 60];
  return (
    <>
      <circle
        cx={cx}
        cy={bulbCy}
        r={bulbR}
        fill="none"
        stroke={INK}
        strokeWidth={4}
        pathLength={1}
        strokeDasharray="1 1"
        strokeDashoffset={1 - bulbProgress}
      />
      <DrawnPath
        d={`M ${cx - bulbR * 0.35} ${bulbCy + bulbR} L ${cx - bulbR * 0.35} ${bulbCy + bulbR * 1.5} L ${cx + bulbR * 0.35} ${bulbCy + bulbR * 1.5} L ${cx + bulbR * 0.35} ${bulbCy + bulbR} Z`}
        progress={bulbProgress}
        color={INK}
        strokeWidth={3}
      />
      {rayAngles.map((deg, i) => {
        const rad = (deg * Math.PI) / 180;
        const x0 = cx + Math.sin(rad) * bulbR * 1.35;
        const y0 = bulbCy - Math.cos(rad) * bulbR * 1.35;
        const x1 = cx + Math.sin(rad) * bulbR * 1.75;
        const y1 = bulbCy - Math.cos(rad) * bulbR * 1.75;
        return (
          <DrawnPath key={i} d={`M ${x0} ${y0} L ${x1} ${y1}`} progress={rayProgress} color={INK} strokeWidth={3} />
        );
      })}
    </>
  );
};

// Pencil drawing a squiggle -- the pencil body, then the line it "drew".
const SketchIcon: React.FC<IconProps> = ({ cx, cy, r, progress }) => {
  const pencilProgress = clamp01(interpolate(progress, [0, 0.4], [0, 1]));
  const lineProgress = clamp01(interpolate(progress, [0.4, 1], [0, 1]));
  const tipX = cx - r * 0.5;
  const tipY = cy + r * 0.5;
  const tailX = cx + r * 0.5;
  const tailY = cy - r * 0.5;
  const body = `M ${tailX} ${tailY} L ${tipX + r * 0.18} ${tipY - r * 0.18}`;
  const tip = `M ${tipX + r * 0.18} ${tipY - r * 0.18} L ${tipX} ${tipY}`;
  const squiggle = `M ${cx - r * 0.7} ${cy + r * 0.75} Q ${cx - r * 0.2} ${cy + r * 0.55}, ${cx} ${cy + r * 0.75} T ${cx + r * 0.7} ${cy + r * 0.75}`;
  return (
    <>
      <DrawnPath d={squiggle} progress={lineProgress} color={INK} strokeWidth={2.5} />
      <DrawnPath d={body} progress={pencilProgress} color={INK} strokeWidth={5} />
      <DrawnPath d={tip} progress={pencilProgress} color={INK} strokeWidth={5} />
    </>
  );
};

// Badge: circle, then a checkmark drawn inside once the circle is done.
const BuildIcon: React.FC<IconProps> = ({ cx, cy, r, progress }) => {
  const circleProgress = clamp01(interpolate(progress, [0, 0.5], [0, 1]));
  const checkProgress = clamp01(interpolate(progress, [0.5, 1], [0, 1]));
  const size = r * 0.5;
  const check = `M ${cx - size} ${cy} L ${cx - size * 0.2} ${cy + size * 0.75} L ${cx + size} ${cy - size * 0.75}`;
  return (
    <>
      <circle
        cx={cx}
        cy={cy}
        r={r * 0.85}
        fill="none"
        stroke={INK}
        strokeWidth={4}
        pathLength={1}
        strokeDasharray="1 1"
        strokeDashoffset={1 - circleProgress}
      />
      <DrawnPath d={check} progress={checkProgress} color={INK} strokeWidth={5} />
    </>
  );
};

const ICONS: Record<string, React.FC<IconProps>> = {
  idea: IdeaIcon,
  sketch: SketchIcon,
  build: BuildIcon,
};

const BeatView: React.FC<{ data: Beat }> = ({ data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const drawDurFrames = 1.6 * fps;
  const drawProgress = clamp01(
    interpolate(frame, [0, drawDurFrames], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
  );

  const capStart = drawDurFrames * 0.2;
  const capDurFrames = Math.min(drawDurFrames * 0.7, 24);
  const capProgress = clamp01(
    interpolate(frame, [capStart, capStart + capDurFrames], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );
  const capY = interpolate(capProgress, [0, 1], [16, 0]);

  const Icon = ICONS[data.icon];
  const iconR = 130;
  const iconCy = CANVAS_H * 0.4;

  return (
    <>
      <Audio src={staticFile(`audio/starter/${data.id}.mp3`)} />

      <svg
        width={CANVAS_W}
        height={iconR * 3}
        style={{ position: "absolute", top: iconCy - iconR * 1.5, left: 0, overflow: "visible" }}
      >
        <Icon cx={CANVAS_W / 2} cy={iconR * 1.5} r={iconR} progress={drawProgress} />
      </svg>

      <div
        style={{
          position: "absolute",
          top: CANVAS_H * 0.68,
          left: 0,
          width: CANVAS_W,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          opacity: capProgress,
          transform: `translateY(${capY}px)`,
        }}
      >
        <div style={{ fontFamily: "Arial, sans-serif", fontWeight: 700, fontSize: 48, color: INK }}>{data.caption}</div>
        <div style={{ marginTop: 8 }}>
          <DrawnUnderline width={data.caption.length * 24} startFrame={Math.round(capStart)} color={INK} strokeWidth={3} />
        </div>
      </div>
    </>
  );
};

export const Starter: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: PAPER }}>
      {BEATS.map((beat, i) => (
        <Sequence key={i} from={i * BEAT_FRAMES} durationInFrames={BEAT_FRAMES}>
          <BeatView data={beat} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
