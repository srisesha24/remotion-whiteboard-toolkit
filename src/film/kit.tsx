import React from "react";
import { AbsoluteFill } from "remotion";
import { FONT } from "./font";
import { C, GROUND, H, HORIZON, STEP_COLOURS, STEP_NAMES, W, clamp01, hash, lerp, mix, pop, rgba, smooth } from "./look";

// ---------------------------------------------------------------------------
// The film kit: every reusable piece of the showcase film.
//
//   Sky         the world: dusk sky, stars, drifting light, hills, fireflies
//   Finish      film grain and soft foreground light, drawn last
//   Flare       a point of light with rays
//   Rise        a headline that arrives word by word
//   StageHead   the heading of a chapter
//   Tracker     "where are we?" -- the three steps, top right
//   LowerThird  a line of dialogue with the speaker's name
//   WhyCard     the "why it works" card
//   Figure      an illustrated person who can pose, blink and talk
//   Plant       the memory plant that grows through the film
//
// Everything is drawn with SVG and CSS from the current time `t` (seconds),
// so any frame can be rendered on its own and always looks the same.
// ---------------------------------------------------------------------------

const full: React.CSSProperties = { position: "absolute", left: 0, top: 0 };

/** A frosted panel. Spread it into a style: `style={{ ...glass, width: 400 }}`. */
export const glass: React.CSSProperties = {
  background: `linear-gradient(160deg, ${rgba(C.white, 0.13)}, ${rgba(C.white, 0.04)}), ${rgba(C.plum, 0.72)}`,
  border: `1.5px solid ${rgba(C.cream, 0.22)}`,
  borderRadius: 28,
  boxShadow: `0 30px 80px ${rgba(C.ink, 0.5)}, inset 0 1px 0 ${rgba(C.white, 0.2)}`,
};

// ---------------------------------------------------------------------------
// Sky
// ---------------------------------------------------------------------------

const STARS = Array.from({ length: 150 }, (_, i) => ({
  x: hash(i, 1) * W,
  y: hash(i, 2) * (HORIZON - 60),
  r: 0.7 + hash(i, 3) * 1.9,
  ph: hash(i, 4) * 6.28,
  sp: 0.6 + hash(i, 5) * 1.8,
}));

const RIBBONS = [
  { c: C.mint, w: 130, o: 0.34, y: 150, ph: 0 },
  { c: C.violet, w: 200, o: 0.5, y: 300, ph: 1.9 },
  { c: C.sky, w: 90, o: 0.26, y: 430, ph: 3.4 },
];

const TREES = [
  { x: 120, s: 1.1, layer: 1 },
  { x: 250, s: 0.8, layer: 1 },
  { x: 1700, s: 1.0, layer: 1 },
  { x: 1830, s: 1.25, layer: 1 },
  { x: 470, s: 0.5, layer: 0 },
  { x: 1380, s: 0.55, layer: 0 },
  { x: 1500, s: 0.42, layer: 0 },
];

/** The top edge of a hill at x: two slow waves added together. */
const hillY = (layer: number, x: number, drift: number) => {
  const base = [HORIZON, HORIZON + 66, HORIZON + 138][layer];
  const amp = [44, 30, 13][layer];
  const f = [0.0021, 0.0034, 0.0052][layer];
  return base + amp * (0.62 * Math.sin(x * f + layer * 2.1 + drift) + 0.38 * Math.sin(x * f * 2.3 + layer * 5.3 - drift * 0.6));
};

const hillPath = (layer: number, drift: number) => {
  let d = `M -20 ${H + 20} L -20 ${hillY(layer, -20, drift).toFixed(1)}`;
  for (let x = 20; x <= W + 20; x += 40) d += ` L ${x} ${hillY(layer, x, drift).toFixed(1)}`;
  return d + ` L ${W + 20} ${H + 20} Z`;
};

const hillEdge = (layer: number, drift: number) => {
  let d = `M -20 ${hillY(layer, -20, drift).toFixed(1)}`;
  for (let x = 20; x <= W + 20; x += 40) d += ` L ${x} ${hillY(layer, x, drift).toFixed(1)}`;
  return d;
};

export type Pool = { x: number; strength: number; colour?: string; radius?: number };

export const Sky: React.FC<{
  t: number;
  /** 0..1 how strong the glow on the horizon is. */
  warmth?: number;
  /** Where along the horizon the glow sits. */
  glowX?: number;
  /** Pools of light on the ground, under whatever is glowing. */
  pools?: Pool[];
  /** 0..1 how many fireflies are out. */
  life?: number;
}> = ({ t, warmth = 0.6, glowX = W / 2, pools = [], life = 0.6 }) => {
  const drift = t * 0.012;
  const fireflies: React.ReactNode[] = [];
  for (let i = 0; i < 90; i++) {
    if (hash(i, 19) > life) continue;
    const span = H * 0.72;
    const x = hash(i, 11) * W + Math.sin(t * 0.5 + i * 1.3) * 34;
    const y = H - ((hash(i, 12) * span + t * (9 + hash(i, 13) * 22)) % span) - 20;
    const r = 1.6 + hash(i, 14) * 2.6;
    const tw = 0.25 + 0.75 * Math.sin(t * (0.9 + hash(i, 15) * 1.9) + i) ** 2;
    const c = [C.amber, C.mint, C.amber, C.cream, C.rose][i % 5];
    fireflies.push(
      <g key={i} opacity={tw}>
        <circle cx={x} cy={y} r={r * 4.2} fill={c} opacity={0.13} />
        <circle cx={x} cy={y} r={r} fill={mix(c, C.white, 0.45)} />
      </g>,
    );
  }

  return (
    <AbsoluteFill>
      {/* the sky itself, darkest overhead */}
      <AbsoluteFill
        style={{
          background: `linear-gradient(to bottom, ${C.night} 0%, ${C.plum} 30%, ${C.dusk} 56%, ${mix(C.dusk, C.magenta, 0.75)} ${((HORIZON - 40) / H) * 100}%, ${C.plum} 100%)`,
        }}
      />
      {/* dusk glow on the horizon */}
      <AbsoluteFill
        style={{
          opacity: warmth,
          background: `radial-gradient(ellipse 62% 44% at ${glowX}px ${HORIZON + 30}px, ${rgba(C.amber, 0.95)} 0%, ${rgba(C.coral, 0.62)} 20%, ${rgba(C.magenta, 0.42)} 46%, transparent 74%)`,
        }}
      />
      {/* slow ribbons of light high in the sky */}
      <AbsoluteFill style={{ filter: "blur(58px)", mixBlendMode: "screen", opacity: 0.85 }}>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
          {RIBBONS.map((a, i) => {
            const s = (k: number) => Math.sin(t * 0.3 + a.ph + k) * 44;
            return (
              <path
                key={i}
                d={`M -240 ${a.y + s(0)} C 300 ${a.y - 120 + s(1)}, 760 ${a.y + 140 + s(2)}, 1180 ${a.y - 30 + s(3)} S 1900 ${a.y + 100 + s(4)}, 2200 ${a.y - 60 + s(5)}`}
                fill="none"
                stroke={a.c}
                strokeWidth={a.w}
                strokeLinecap="round"
                opacity={a.o}
              />
            );
          })}
        </svg>
      </AbsoluteFill>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={full}>
        <defs>
          <linearGradient id="hill0" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={mix(C.magenta, C.dusk, 0.45)} />
            <stop offset="100%" stopColor={C.dusk} />
          </linearGradient>
          <linearGradient id="hill1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={mix(C.dusk, C.plum, 0.4)} />
            <stop offset="100%" stopColor={C.plum} />
          </linearGradient>
          <linearGradient id="hill2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={mix(C.plum, C.dusk, 0.3)} />
            <stop offset="45%" stopColor={mix(C.plum, C.night, 0.55)} />
            <stop offset="100%" stopColor={C.ink} />
          </linearGradient>
          {pools.map((p, i) => (
            <radialGradient key={i} id={`pool${i}`}>
              <stop offset="0%" stopColor={C.cream} stopOpacity={0.5 * p.strength} />
              <stop offset="28%" stopColor={p.colour ?? C.amber} stopOpacity={0.3 * p.strength} />
              <stop offset="100%" stopColor={p.colour ?? C.amber} stopOpacity={0} />
            </radialGradient>
          ))}
        </defs>
        {STARS.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill={C.cream} opacity={(0.25 + 0.75 * Math.sin(t * s.sp + s.ph) ** 2) * (1 - (s.y / HORIZON) * 0.8)} />
        ))}
        {[0, 1, 2].map((layer) => (
          <g key={layer}>
            {TREES.filter((tr) => tr.layer === layer).map((tr, i) => {
              const y = hillY(layer, tr.x, drift * (layer + 1)) + 6;
              const fill = layer === 0 ? mix(C.magenta, C.dusk, 0.55) : mix(C.dusk, C.plum, 0.55);
              return (
                <g key={i} transform={`translate(${tr.x} ${y}) scale(${tr.s})`}>
                  <rect x={-5} y={-70} width={10} height={74} rx={4} fill={fill} />
                  <ellipse cx={0} cy={-128} rx={46} ry={78} fill={fill} />
                  <ellipse cx={-30} cy={-84} rx={30} ry={44} fill={fill} />
                  <ellipse cx={32} cy={-90} rx={28} ry={40} fill={fill} />
                </g>
              );
            })}
            <path d={hillPath(layer, drift * (layer + 1))} fill={`url(#hill${layer})`} />
            {/* the last light catching the top of each hill */}
            <path d={hillEdge(layer, drift * (layer + 1))} fill="none" stroke={C.amber} strokeWidth={layer === 2 ? 2 : 3} opacity={warmth * [0.42, 0.26, 0.16][layer]} />
          </g>
        ))}
        {pools.map((p, i) => (
          <ellipse key={i} cx={p.x} cy={GROUND + 6} rx={p.radius ?? 420} ry={(p.radius ?? 420) * 0.17} fill={`url(#pool${i})`} style={{ mixBlendMode: "screen" }} />
        ))}
        {fireflies}
      </svg>
      {/* darker corners keep the eye in the middle */}
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 82% 82% at 50% 48%, transparent 52%, ${rgba(C.ink, 0.78)} 100%)` }} />
    </AbsoluteFill>
  );
};

const ORBS = [
  { x: -80, y: 960, r: 230, c: C.violet, o: 0.22 },
  { x: 2000, y: 220, r: 250, c: C.mint, o: 0.1 },
  { x: 1830, y: 1130, r: 210, c: C.amber, o: 0.1 },
  { x: 940, y: -170, r: 240, c: C.violet, o: 0.2 },
];

/** Soft foreground light and film grain: the last layers of every frame. */
export const Finish: React.FC<{ t: number; frame: number }> = ({ t, frame }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <AbsoluteFill style={{ filter: "blur(64px)", mixBlendMode: "screen" }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        {ORBS.map((o, i) => (
          <circle key={i} cx={o.x + Math.sin(t * 0.3 + i * 2) * 40} cy={o.y + Math.cos(t * 0.24 + i) * 30} r={o.r} fill={o.c} opacity={o.o} />
        ))}
      </svg>
    </AbsoluteFill>
    <svg width={W} height={H} style={{ ...full, mixBlendMode: "overlay", opacity: 0.16 }}>
      <filter id="grain">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={frame % 12} />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width={W} height={H} filter="url(#grain)" />
    </svg>
  </AbsoluteFill>
);

// ---------------------------------------------------------------------------
// Light
// ---------------------------------------------------------------------------

/** A point of light: soft glow, a horizontal streak and slowly turning rays. `k` is its brightness, 0..1. */
export const Flare: React.FC<{ x: number; y: number; k: number; size?: number; colour?: string; t?: number; rays?: number }> = ({ x, y, k, size = 1, colour = C.amber, t = 0, rays = 8 }) => {
  const id = React.useId().replace(/:/g, "");
  if (k <= 0.002) return null;
  const R = 150 * size;
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ ...full, mixBlendMode: "screen", overflow: "visible" }}>
      <defs>
        <radialGradient id={`f${id}`}>
          <stop offset="0%" stopColor={C.white} stopOpacity={0.95} />
          <stop offset="10%" stopColor={C.cream} stopOpacity={0.8} />
          <stop offset="34%" stopColor={colour} stopOpacity={0.34} />
          <stop offset="100%" stopColor={colour} stopOpacity={0} />
        </radialGradient>
        <radialGradient id={`s${id}`}>
          <stop offset="0%" stopColor={C.cream} stopOpacity={0.9} />
          <stop offset="100%" stopColor={colour} stopOpacity={0} />
        </radialGradient>
      </defs>
      <g opacity={clamp01(k)}>
        <circle cx={x} cy={y} r={R} fill={`url(#f${id})`} />
        <ellipse cx={x} cy={y} rx={R * 2.6} ry={Math.max(1.5, 3 * size)} fill={`url(#s${id})`} />
        {Array.from({ length: rays }, (_, i) => {
          const a = (i / rays) * Math.PI * 2 + t * 0.12;
          const len = R * (i % 2 ? 0.62 : 1.02) * (0.9 + 0.1 * Math.sin(t * 2 + i));
          return <line key={i} x1={x} y1={y} x2={x + Math.cos(a) * len} y2={y + Math.sin(a) * len} stroke={C.cream} strokeWidth={1.6 * size} strokeLinecap="round" opacity={0.34} />;
        })}
        <circle cx={x} cy={y} r={6.5 * size} fill={C.white} />
      </g>
    </svg>
  );
};

// ---------------------------------------------------------------------------
// Type
// ---------------------------------------------------------------------------

export const Label: React.FC<{ children: React.ReactNode; colour?: string; style?: React.CSSProperties }> = ({ children, colour = C.sky, style }) => (
  <div style={{ fontFamily: FONT, fontWeight: 600, fontSize: 25, letterSpacing: "0.24em", textTransform: "uppercase", color: colour, ...style }}>{children}</div>
);

/** A headline that arrives one word at a time. Words listed in `accent` take the accent colour. Use "\n" for a new line. */
export const Rise: React.FC<{
  text: string;
  t: number;
  start?: number;
  gap?: number;
  accent?: string[];
  colour?: string;
  accentColour?: string;
  size?: number;
  weight?: number;
  style?: React.CSSProperties;
}> = ({ text, t, start = 0, gap = 0.085, accent = [], colour = C.cream, accentColour = C.amber, size = 96, weight = 800, style }) => {
  let n = 0;
  return (
    <div style={{ fontFamily: FONT, fontWeight: weight, fontSize: size, lineHeight: 1.08, letterSpacing: "-0.015em", color: colour, textShadow: `0 6px 34px ${rgba(C.ink, 0.55)}`, ...style }}>
      {text.split("\n").map((line, li) => (
        <div key={li}>
          {line.split(" ").map((word, wi) => {
            const k = smooth(start + n * gap, start + n * gap + 0.42, t);
            n++;
            const hot = accent.includes(word.replace(/[.,!?]/g, "")) || accent.includes(word);
            return (
              <span key={wi} style={{ display: "inline-block", marginRight: "0.26em", opacity: k, transform: `translateY(${(1 - k) * 34}px)`, color: hot ? accentColour : undefined }}>
                {word}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

/** The heading of one of the three chapters: a numbered badge, the habit's name, and a line under it. */
export const StageHead: React.FC<{ n: 0 | 1 | 2; words: string; t: number; show?: number }> = ({ n, words, t, show = 1 }) => {
  const colour = STEP_COLOURS[n];
  const badge = pop(smooth(0.1, 0.55, t));
  return (
    <div style={{ position: "absolute", left: 110, top: 78, opacity: show }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18, opacity: smooth(0.05, 0.5, t) }}>
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: 26,
            background: colour,
            color: C.night,
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: 30,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transform: `scale(${badge})`,
            boxShadow: `0 0 34px ${rgba(colour, 0.6)}`,
          }}
        >
          {n + 1}
        </div>
        <Label colour={colour}>Habit {n + 1} of 3</Label>
      </div>
      <Rise text={STEP_NAMES[n]} t={t} start={0.25} size={104} style={{ marginTop: 14 }} />
      <div style={{ fontFamily: FONT, fontWeight: 500, fontSize: 40, color: rgba(C.cream, 0.86), marginTop: 12, opacity: smooth(0.75, 1.3, t), transform: `translateY(${(1 - smooth(0.75, 1.3, t)) * 14}px)` }}>{words}</div>
    </div>
  );
};

/** "Where are we?": the three habits in a row at the top right, the current one lit. */
export const Tracker: React.FC<{ at: 0 | 1 | 2; t: number; show?: number }> = ({ at, t, show = 1 }) => (
  <div style={{ position: "absolute", right: 96, top: 84, opacity: show * smooth(0.2, 0.8, t), display: "flex", alignItems: "center", gap: 14, padding: "14px 26px", ...glass, borderRadius: 40 }}>
    {STEP_NAMES.map((name, i) => {
      const on = i === at;
      const done = i < at;
      const colour = STEP_COLOURS[i];
      const pulse = on ? 1 + 0.06 * Math.sin(t * 2.4) : 1;
      return (
        <React.Fragment key={i}>
          {i > 0 && <div style={{ width: 34, height: 2, background: rgba(C.cream, done || on ? 0.55 : 0.2) }} />}
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: on ? 22 : 16,
                height: on ? 22 : 16,
                borderRadius: 12,
                background: on || done ? colour : "transparent",
                border: on || done ? "none" : `2px solid ${rgba(C.cream, 0.45)}`,
                boxShadow: on ? `0 0 22px ${colour}` : "none",
                transform: `scale(${pulse})`,
                opacity: done ? 0.75 : 1,
              }}
            />
            <div style={{ fontFamily: FONT, fontWeight: on ? 700 : 500, fontSize: on ? 29 : 25, color: on ? C.cream : rgba(C.cream, done ? 0.7 : 0.45), whiteSpace: "nowrap" }}>{name}</div>
          </div>
        </React.Fragment>
      );
    })}
  </div>
);

/** A line of dialogue: the speaker's name over what they say, bottom left or bottom right. */
export const LowerThird: React.FC<{ who: string; text: string; show: number; align?: "left" | "right"; colour?: string }> = ({ who, text, show, align = "left", colour = C.mint }) => (
  <div
    style={{
      position: "absolute",
      bottom: 64,
      [align]: 100,
      maxWidth: 800,
      opacity: show,
      transform: `translateY(${(1 - show) * 22}px)`,
      padding: "22px 34px 26px",
      ...glass,
      borderRadius: 26,
      textAlign: align,
    }}
  >
    <div style={{ display: "flex", alignItems: "center", gap: 14, justifyContent: align === "left" ? "flex-start" : "flex-end" }}>
      {align === "left" && <div style={{ width: 44, height: 3, borderRadius: 2, background: colour }} />}
      <Label colour={colour} style={{ fontSize: 22 }}>
        {who}
      </Label>
      {align === "right" && <div style={{ width: 44, height: 3, borderRadius: 2, background: colour }} />}
    </div>
    <div style={{ fontFamily: FONT, fontWeight: 600, fontSize: 44, lineHeight: 1.18, color: C.cream, marginTop: 8 }}>{text}</div>
  </div>
);

/** The narrator's reason, in a few words, on a card at the bottom of the frame. */
export const WhyCard: React.FC<{ text: string; show: number }> = ({ text, show }) => (
  <div style={{ position: "absolute", left: 0, right: 0, bottom: 62, display: "flex", justifyContent: "center", opacity: show, transform: `translateY(${(1 - show) * 24}px)` }}>
    <div style={{ display: "flex", alignItems: "stretch", gap: 26, padding: "24px 40px 28px 28px", maxWidth: 1240, ...glass }}>
      <div style={{ width: 6, borderRadius: 3, background: C.amber, boxShadow: `0 0 18px ${C.amber}` }} />
      <div>
        <Label colour={C.amber} style={{ fontSize: 22 }}>
          Why it works
        </Label>
        <div style={{ fontFamily: FONT, fontWeight: 600, fontSize: 42, lineHeight: 1.2, color: C.cream, marginTop: 6 }}>{text}</div>
      </div>
    </div>
  </div>
);

// ---------------------------------------------------------------------------
// People
// ---------------------------------------------------------------------------

export type FigureLook = {
  skin: string;
  hair: string;
  top: string;
  legs: string;
  shoes: string;
  hairStyle: "curls" | "bob";
  glasses?: boolean;
  hood?: boolean;
};

export const LEARNER: FigureLook = { skin: "#F2C6A2", hair: "#2B1B45", top: "#4FCFAE", legs: "#5661C9", shoes: "#F3EBDD", hairStyle: "curls", hood: true };
export const COACH: FigureLook = { skin: "#A06E4C", hair: "#EFE7DC", top: "#F0AC4A", legs: "#7A5BC4", shoes: "#F3EBDD", hairStyle: "bob", glasses: true };

/** Arm angles in degrees from hanging straight down; positive swings forward and up. [upper arm, bend at the elbow] */
export type Pose = { front: [number, number]; back: [number, number]; lean?: number; head?: number };

export const POSES = {
  idle: { front: [6, 12], back: [-8, 10], lean: 0, head: 0 },
  talk: { front: [34, 78], back: [-6, 14], lean: 2, head: -2 },
  offer: { front: [62, 34], back: [-4, 12], lean: 4, head: 0 },
  think: { front: [18, 142], back: [-4, 30], lean: -1, head: 5 },
  cheer: { front: [138, 14], back: [128, 18], lean: -2, head: -6 },
  shrug: { front: [24, 96], back: [20, 92], lean: -2, head: 4 },
} satisfies Record<string, Pose>;

/** Blend two poses: k = 0 gives `a`, k = 1 gives `b`. */
export const blendPose = (a: Pose, b: Pose, k: number): Pose => ({
  front: [lerp(a.front[0], b.front[0], k), lerp(a.front[1], b.front[1], k)],
  back: [lerp(a.back[0], b.back[0], k), lerp(a.back[1], b.back[1], k)],
  lean: lerp(a.lean ?? 0, b.lean ?? 0, k),
  head: lerp(a.head ?? 0, b.head ?? 0, k),
});

const rad = (deg: number) => (deg * Math.PI) / 180;

const Arm: React.FC<{ sx: number; sy: number; a1: number; a2: number; sleeve: string; skin: string }> = ({ sx, sy, a1, a2, sleeve, skin }) => {
  const ex = sx + Math.sin(rad(a1)) * 76;
  const ey = sy + Math.cos(rad(a1)) * 76;
  const hx = ex + Math.sin(rad(a1 + a2)) * 70;
  const hy = ey + Math.cos(rad(a1 + a2)) * 70;
  return (
    <g>
      <path d={`M ${sx} ${sy} L ${ex} ${ey} L ${hx} ${hy}`} fill="none" stroke={sleeve} strokeWidth={30} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={hx + Math.sin(rad(a1 + a2)) * 10} cy={hy + Math.cos(rad(a1 + a2)) * 10} r={15} fill={skin} />
    </g>
  );
};

/**
 * An illustrated person, about 430 px tall at scale 1, standing with their
 * feet at (x, ground). `dir` is which way they face: 1 = right, -1 = left.
 * `talk` (0..1) moves the mouth and hands; `smile` (0..1) widens the smile.
 */
export const Figure: React.FC<{
  x: number;
  ground?: number;
  scale?: number;
  dir?: 1 | -1;
  look: FigureLook;
  pose?: Pose;
  t: number;
  talk?: number;
  smile?: number;
  /** 0..1 how strongly they are lit from the front. */
  rim?: number;
  rimColour?: string;
  seed?: number;
}> = ({ x, ground = GROUND, scale = 1, dir = 1, look, pose = POSES.idle, t, talk = 0, smile = 0.5, rim = 0.5, rimColour = C.amber, seed = 0 }) => {
  const id = React.useId().replace(/:/g, "");
  const breath = Math.sin(t * 1.5 + seed) * 1.6;
  const gesture = Math.sin(t * 5.2 + seed * 3) * 7 * talk;
  const lean = (pose.lean ?? 0) + Math.sin(t * 0.7 + seed) * 0.6;
  const headTilt = (pose.head ?? 0) + Math.sin(t * 2.6 + seed) * 1.8 * talk;
  const blinkAt = (t + seed * 1.37) % 3.9;
  const blink = blinkAt < 0.16 ? Math.abs(1 - blinkAt / 0.08) : 1;
  const mouth = talk * (0.3 + 0.7 * Math.abs(Math.sin(t * 9.3 + seed)));
  const hx = 8;
  const hy = -392 + breath;
  const backSleeve = mix(look.top, C.ink, 0.32);
  const line = mix(look.skin, C.ink, 0.62);

  return (
    <g transform={`translate(${x} ${ground}) scale(${scale * dir} ${scale})`}>
      <defs>
        <linearGradient id={`top${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={mix(look.top, C.ink, 0.3)} />
          <stop offset="62%" stopColor={look.top} />
          <stop offset="100%" stopColor={mix(look.top, rimColour, 0.35 * rim)} />
        </linearGradient>
        <radialGradient id={`skin${id}`} cx="0.68" cy="0.36" r="0.75">
          <stop offset="0%" stopColor={mix(look.skin, C.white, 0.14)} />
          <stop offset="70%" stopColor={look.skin} />
          <stop offset="100%" stopColor={mix(look.skin, C.ink, 0.22)} />
        </radialGradient>
        <linearGradient id={`leg${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={look.legs} />
          <stop offset="100%" stopColor={mix(look.legs, C.ink, 0.28)} />
        </linearGradient>
      </defs>
      <ellipse cx={4} cy={6} rx={96} ry={13} fill={C.ink} opacity={0.5} />
      {/* legs and shoes */}
      <path d="M -12 -196 L -20 -12" stroke={mix(look.legs, C.ink, 0.38)} strokeWidth={36} strokeLinecap="round" fill="none" />
      <path d="M 14 -196 L 18 -12" stroke={`url(#leg${id})`} strokeWidth={36} strokeLinecap="round" fill="none" />
      <ellipse cx={-8} cy={-6} rx={28} ry={12} fill={mix(look.shoes, C.ink, 0.3)} />
      <ellipse cx={32} cy={-6} rx={30} ry={12} fill={look.shoes} />
      <g transform={`rotate(${lean} 0 -190)`}>
        <g transform={`translate(0 ${breath})`}>
          <Arm sx={-22} sy={-318} a1={pose.back[0]} a2={pose.back[1] + gesture * 0.4} sleeve={backSleeve} skin={mix(look.skin, C.ink, 0.2)} />
          {look.hood && <ellipse cx={-16} cy={-338} rx={36} ry={22} fill={mix(look.top, C.ink, 0.22)} />}
          {/* neck, then body */}
          <path d="M 3 -330 L 6 -356" stroke={mix(look.skin, C.ink, 0.2)} strokeWidth={24} strokeLinecap="round" />
          <path d="M -48 -322 Q -56 -250 -42 -172 Q 0 -160 44 -172 Q 54 -250 46 -322 Q 2 -350 -48 -322 Z" fill={`url(#top${id})`} />
          <path d="M 44 -176 Q 53 -250 46 -320" fill="none" stroke={rimColour} strokeWidth={4} strokeLinecap="round" opacity={0.55 * rim} />
          {!look.hood && <path d="M 6 -338 L 2 -176" stroke={mix(look.top, C.ink, 0.3)} strokeWidth={3} opacity={0.7} />}
        </g>
        {/* head */}
        <g transform={`rotate(${headTilt} ${hx} ${hy + 40})`}>
          {look.hairStyle === "bob" && <circle cx={hx - 36} cy={hy - 44} r={19} fill={mix(look.hair, C.ink, 0.08)} />}
          {look.hairStyle === "bob" && <path d={`M ${hx - 46} ${hy + 34} Q ${hx - 58} ${hy - 40} ${hx - 6} ${hy - 52} Q ${hx + 44} ${hy - 54} ${hx + 46} ${hy - 12} L ${hx - 18} ${hy - 10} Q ${hx - 16} ${hy + 20} ${hx - 22} ${hy + 40} Z`} fill={look.hair} />}
          {look.hairStyle === "curls" &&
            [
              [-34, -6, 19],
              [-38, -24, 18],
            ].map(([dx, dy, r], i) => <circle key={i} cx={hx + dx} cy={hy + dy} r={r} fill={look.hair} />)}
          <circle cx={hx - 8} cy={hy + 4} r={9} fill={mix(look.skin, C.ink, 0.24)} />
          <circle cx={hx} cy={hy} r={43} fill={`url(#skin${id})`} />
          <circle cx={hx + 42} cy={hy + 6} r={5.5} fill={look.skin} />
          {look.hairStyle === "curls" &&
            [
              [-28, -30, 21],
              [-8, -42, 22],
              [14, -44, 21],
              [33, -34, 17],
              [-40, -12, 15],
            ].map(([dx, dy, r], i) => <circle key={i} cx={hx + dx} cy={hy + dy} r={r} fill={look.hair} />)}
          {look.hairStyle === "bob" && <path d={`M ${hx - 44} ${hy + 4} Q ${hx - 50} ${hy - 44} ${hx - 4} ${hy - 50} Q ${hx + 42} ${hy - 50} ${hx + 45} ${hy - 12} Q ${hx + 14} ${hy - 30} ${hx - 14} ${hy - 20} Q ${hx - 30} ${hy - 12} ${hx - 44} ${hy + 4} Z`} fill={look.hair} />}
          <path d={`M ${hx + 22} ${hy - 40} Q ${hx + 44} ${hy - 26} ${hx + 42} ${hy + 4}`} fill="none" stroke={rimColour} strokeWidth={3.5} strokeLinecap="round" opacity={0.6 * rim} />
          {/* face */}
          <ellipse cx={hx + 9} cy={hy - 3} rx={4.4} ry={5.6 * blink} fill={C.ink} />
          <ellipse cx={hx + 29} cy={hy - 3} rx={4.2} ry={5.6 * blink} fill={C.ink} />
          <path d={`M ${hx + 2} ${hy - 17} Q ${hx + 9} ${hy - 21 - smile * 2} ${hx + 16} ${hy - 17}`} fill="none" stroke={line} strokeWidth={3} strokeLinecap="round" />
          <path d={`M ${hx + 23} ${hy - 17} Q ${hx + 30} ${hy - 21 - smile * 2} ${hx + 36} ${hy - 16}`} fill="none" stroke={line} strokeWidth={3} strokeLinecap="round" />
          <circle cx={hx + 31} cy={hy + 11} r={8} fill={C.rose} opacity={0.3} />
          {mouth > 0.05 ? (
            <ellipse cx={hx + 20} cy={hy + 19} rx={7 + smile * 2} ry={2 + mouth * 7} fill={mix(C.ink, C.coral, 0.25)} />
          ) : (
            <path d={`M ${hx + 9} ${hy + 16} Q ${hx + 20} ${hy + 19 + smile * 9} ${hx + 31} ${hy + 15}`} fill="none" stroke={line} strokeWidth={3.4} strokeLinecap="round" />
          )}
          {look.glasses && (
            <g fill="none" stroke={C.cream} strokeWidth={2.6} opacity={0.92}>
              <circle cx={hx + 8} cy={hy - 3} r={11.5} />
              <circle cx={hx + 31} cy={hy - 3} r={11} />
              <path d={`M ${hx + 19.5} ${hy - 4} L ${hx + 20} ${hy - 4} M ${hx - 3.5} ${hy - 4} L ${hx - 30} ${hy - 8}`} />
            </g>
          )}
        </g>
        <g transform={`translate(0 ${breath})`}>
          <Arm sx={24} sy={-316} a1={pose.front[0] + gesture * 0.35} a2={pose.front[1] + gesture} sleeve={mix(look.top, C.white, 0.06)} skin={look.skin} />
        </g>
      </g>
    </g>
  );
};

/** Where a figure's front hand is, in frame coordinates: for placing something in it. */
export const handPoint = (x: number, dir: 1 | -1, pose: Pose, scale = 1, ground = GROUND) => {
  const [a1, a2] = pose.front;
  const ex = 24 + Math.sin(rad(a1)) * 76;
  const ey = -316 + Math.cos(rad(a1)) * 76;
  const hx = ex + Math.sin(rad(a1 + a2)) * 82;
  const hy = ey + Math.cos(rad(a1 + a2)) * 82;
  return { x: x + hx * scale * dir, y: ground + hy * scale };
};

// ---------------------------------------------------------------------------
// The memory plant
// ---------------------------------------------------------------------------

/**
 * The film's running image: a plant made of light. `grow` (0..1) is how tall
 * it is, `glow` (0..1) how brightly its bud shines, `bloom` (0..1) opens the
 * flower at the end.
 */
export const Plant: React.FC<{ x: number; t: number; grow: number; glow?: number; bloom?: number; ground?: number }> = ({ x, t, grow, glow = 0.6, bloom = 0, ground = GROUND }) => {
  const g = clamp01(grow);
  if (g <= 0.001) return null;
  const h = 40 + 190 * g;
  const sway = Math.sin(t * 1.1) * 7 * g;
  const tipX = x + sway;
  const tipY = ground - h;
  const stem = `M ${x} ${ground} Q ${x - 22 * g} ${ground - h * 0.5} ${tipX} ${tipY}`;
  // a point part-way up the stem
  const at = (k: number) => {
    const cx = x - 22 * g;
    const cy = ground - h * 0.5;
    return { x: (1 - k) ** 2 * x + 2 * (1 - k) * k * cx + k * k * tipX, y: (1 - k) ** 2 * ground + 2 * (1 - k) * k * cy + k * k * tipY };
  };
  const leaves = [
    { k: 0.3, side: -1, from: 0.12 },
    { k: 0.5, side: 1, from: 0.3 },
    { k: 0.7, side: -1, from: 0.52 },
    { k: 0.86, side: 1, from: 0.72 },
  ];
  return (
    <>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ ...full, overflow: "visible" }}>
        <path d={stem} fill="none" stroke={C.mint} strokeWidth={20} strokeLinecap="round" opacity={0.16} />
        <path d={stem} fill="none" stroke={mix(C.mint, C.white, 0.25)} strokeWidth={6} strokeLinecap="round" />
        {leaves.map((l, i) => {
          const k = pop(smooth(l.from, l.from + 0.14, g));
          if (k <= 0) return null;
          const p = at(l.k);
          const size = (30 + 22 * g) * k;
          const a = l.side * (38 + Math.sin(t * 1.3 + i) * 5);
          return (
            <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${a})`}>
              <path d={`M 0 0 Q ${l.side * size * 0.9} ${-size * 0.5} ${l.side * size * 1.5} 0 Q ${l.side * size * 0.9} ${size * 0.5} 0 0 Z`} fill={mix(C.mint, C.night, 0.2)} stroke={mix(C.mint, C.white, 0.3)} strokeWidth={2.5} />
            </g>
          );
        })}
        {bloom > 0 &&
          Array.from({ length: 6 }, (_, i) => {
            const a = (i / 6) * 360 + t * 6;
            const k = pop(smooth(i * 0.06, 0.5 + i * 0.06, bloom));
            return <ellipse key={i} cx={tipX} cy={tipY - 30 * k} rx={13 * k} ry={30 * k} fill={i % 2 ? C.amber : C.rose} opacity={0.92} transform={`rotate(${a} ${tipX} ${tipY})`} />;
          })}
        <circle cx={tipX} cy={tipY} r={9 + 5 * glow} fill={C.cream} />
      </svg>
      <Flare x={tipX} y={tipY} k={0.35 + 0.65 * glow} size={0.45 + 0.75 * glow + 0.3 * bloom} colour={bloom > 0.3 ? C.amber : C.mint} t={t} />
    </>
  );
};
