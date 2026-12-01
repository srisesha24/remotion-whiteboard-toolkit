import React from "react";
import { AbsoluteFill } from "remotion";
import { SelfDrawIcon } from "../lib/SelfDrawIcon";
import { FONT } from "./font";
import { COACH, Figure, Flare, Label, LEARNER, Plant, POSES, Rise, Sky, StageHead, Tracker, blendPose, glass } from "./kit";
import { C, GROUND, H, STEP_COLOURS, STEP_NAMES, W, clamp01, easeIn, easeInOut, easeOut, hash, lerp, mix, pop, prog, rgba, smooth } from "./look";

// ---------------------------------------------------------------------------
// The scenes of "Learning that lasts".
//
// Every scene is a function of two things:
//   t  seconds since the scene began
//   b  when each line of the scene is spoken: b["s3-vo1"].s is its start,
//      .e its end, and .marks[n] the moment sentence n begins.
//
// Because pictures are keyed to `b`, re-recording the voice moves the
// pictures with it. Nothing here needs to be re-timed by hand.
// ---------------------------------------------------------------------------

export type Beats = Record<string, { s: number; e: number; marks: number[] }>;
type SceneProps = { t: number; b: Beats };

const full: React.CSSProperties = { position: "absolute", left: 0, top: 0 };
const NONE = { s: 9999, e: 9999, marks: [9999, 9999, 9999] };
const beat = (b: Beats, id: string) => b[id] ?? NONE;
/** 0..1 while a line is being spoken, with soft edges. */
const during = (b: Beats, id: string, t: number) => smooth(beat(b, id).s - 0.12, beat(b, id).s + 0.18, t) * (1 - smooth(beat(b, id).e - 0.05, beat(b, id).e + 0.25, t));

// ---------------------------------------------------------------------------
// Opening: a seed of light falls, lands, and the title arrives.
// ---------------------------------------------------------------------------

export const ColdOpen: React.FC<{ t: number }> = ({ t }) => {
  const LAND = 1.3;
  const fall = easeIn(prog(t, 0.2, LAND - 0.2));
  const seedY = lerp(-80, GROUND - 46, fall);
  const burst = smooth(LAND, LAND + 0.1, t) * (1 - smooth(LAND + 0.2, LAND + 1.3, t));
  const grow = 0.34 * easeOut(prog(t, LAND, 1.5));
  return (
    <AbsoluteFill>
      <Sky t={t} warmth={lerp(0.22, 0.6, smooth(LAND, 3.2, t))} pools={[{ x: W / 2, strength: smooth(LAND, LAND + 0.8, t) * 0.9, colour: C.mint, radius: 360 }]} life={lerp(0.2, 0.55, smooth(LAND, 3, t))} />
      {t < LAND + 0.05 && (
        <svg width={W} height={H} style={full}>
          <defs>
            <linearGradient id="trail" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={C.mint} stopOpacity={0} />
              <stop offset="100%" stopColor={C.cream} stopOpacity={0.85} />
            </linearGradient>
          </defs>
          <rect x={W / 2 - 2} y={seedY - 260 * fall} width={4} height={260 * fall} rx={2} fill="url(#trail)" />
        </svg>
      )}
      <Flare x={W / 2} y={seedY} k={t < LAND ? smooth(0.15, 0.4, t) : 0} size={0.55} colour={C.mint} t={t} />
      <Plant x={W / 2} t={t} grow={grow} glow={0.55} />
      <Flare x={W / 2} y={GROUND - 30} k={burst} size={2.1} colour={C.mint} t={t} rays={12} />
      <div style={{ position: "absolute", left: 0, top: 232, width: W, textAlign: "center" }}>
        <Label colour={C.sky} style={{ opacity: smooth(1.55, 2.1, t) }}>
          How memory works · in about a minute
        </Label>
        <Rise text="Learning that lasts" t={t} start={1.7} gap={0.13} accent={["lasts"]} size={176} style={{ marginTop: 22 }} />
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 1: the forgetting curve.
// ---------------------------------------------------------------------------

const PX0 = 520;
const PX1 = 1500;
const PY0 = 420;
const PY1 = 800;
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const dayX = (d: number) => lerp(PX0, PX1, d / 4);
const keepY = (r: number) => lerp(PY1, PY0, r);
/** Share of a lesson still remembered `d` days later, if you never go back to it. */
const forget = (d: number) => 0.2 + 0.8 * Math.exp(-1.15 * d);
/** The same, when you come back to it three times: each return lifts it, and it then fades more slowly. */
const REVIEWS = [1, 2.1, 3.2];
const keep = (d: number) => {
  const rates = [1.15, 0.55, 0.3, 0.16];
  let level = 1;
  let from = 0;
  let n = 0;
  for (const r of REVIEWS) {
    if (d < r) break;
    from = r;
    n++;
    level = 0.97;
  }
  return 0.2 + (level - 0.2) * Math.exp(-rates[n] * (d - from));
};

const curvePoints = (fn: (d: number) => number, upTo: number) => {
  const pts: [number, number][] = [];
  const N = 160;
  for (let i = 0; i <= N; i++) {
    const d = (4 * i) / N;
    if (d > upTo) break;
    pts.push([dayX(d), keepY(fn(d))]);
  }
  pts.push([dayX(upTo), keepY(fn(upTo))]);
  return pts;
};
const toPath = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? "L" : "M"} ${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");

export const Curve: React.FC<SceneProps> = ({ t, b }) => {
  const v1 = beat(b, "s1-vo1");
  const v2 = beat(b, "s1-vo2");
  const panel = pop(smooth(0.05, 0.6, t));
  // the curve falls while the first line is spoken
  const p = easeInOut(prog(t, v1.s + 0.7, v1.e - v1.s - 0.9));
  const d = 4 * p;
  const fallPts = curvePoints(forget, d);
  const head = fallPts[fallPts.length - 1];
  const named = smooth(v2.marks[1] ?? v2.s, (v2.marks[1] ?? v2.s) + 0.4, t);
  // the better curve arrives with "three small habits can bend it"
  const bendAt = v2.marks[2] ?? v2.e;
  const q = easeInOut(prog(t, bendAt, 2.3));
  const bendPts = curvePoints(keep, 4 * q);
  const bendHead = bendPts[bendPts.length - 1];
  const settle = 1 - smooth(v1.e - 0.3, v1.e + 0.3, t);

  return (
    <AbsoluteFill>
      <Sky t={t + 20} warmth={0.5} glowX={1300} life={0.45} />
      <div style={{ position: "absolute", left: 110, top: 74 }}>
        <Label colour={C.coral} style={{ opacity: smooth(0.1, 0.6, t) }}>
          The problem
        </Label>
        <Rise text={"By Friday, most of it\nhas slipped away."} t={t} start={Math.max(0.3, v1.s + 0.2)} accent={["slipped", "away"]} accentColour={C.coral} size={84} style={{ marginTop: 12 }} />
      </div>

      <div style={{ position: "absolute", left: 360, top: 322, width: 1290, height: 590, ...glass, opacity: clamp01(panel), transform: `scale(${lerp(0.94, 1, panel)})`, transformOrigin: "50% 60%" }} />
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ ...full, opacity: clamp01(panel) }}>
        <defs>
          <linearGradient id="fallFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={C.coral} stopOpacity={0.36} />
            <stop offset="100%" stopColor={C.coral} stopOpacity={0} />
          </linearGradient>
          <linearGradient id="keepFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={C.mint} stopOpacity={0.3} />
            <stop offset="100%" stopColor={C.mint} stopOpacity={0} />
          </linearGradient>
        </defs>
        {/* grid, axis and labels */}
        {[1, 0.5, 0].map((r, i) => (
          <g key={i} opacity={smooth(0.3 + i * 0.1, 0.8 + i * 0.1, t)}>
            <line x1={PX0 - 20} y1={keepY(r)} x2={PX1 + 60} y2={keepY(r)} stroke={C.cream} strokeWidth={r === 0 ? 2.5 : 1.5} opacity={r === 0 ? 0.6 : 0.16} strokeDasharray={r === 0 ? undefined : "4 10"} />
            <text x={PX0 - 42} y={keepY(r) + 10} textAnchor="end" fontFamily={FONT} fontWeight={600} fontSize={28} fill={C.cream} opacity={0.72}>
              {r * 100}%
            </text>
          </g>
        ))}
        {DAYS.map((name, i) => (
          <g key={name} opacity={smooth(0.45 + i * 0.1, 0.9 + i * 0.1, t)}>
            <line x1={dayX(i)} y1={PY1} x2={dayX(i)} y2={PY1 + 12} stroke={C.cream} strokeWidth={2.5} opacity={0.6} />
            <text x={dayX(i)} y={PY1 + 52} textAnchor="middle" fontFamily={FONT} fontWeight={i === 0 || i === 4 ? 700 : 500} fontSize={30} fill={i === 4 && p > 0.97 ? C.coral : C.cream} opacity={i === 0 || i === 4 ? 1 : 0.7}>
              {name}
            </text>
          </g>
        ))}
        <text x={PX0 - 100} y={PY0 - 44} fontFamily={FONT} fontWeight={600} fontSize={24} letterSpacing="0.2em" fill={C.sky} opacity={smooth(0.5, 1, t) * 0.95}>
          HOW MUCH OF THE COURSE YOU REMEMBER
        </text>

        {/* the forgetting curve */}
        {p > 0 && (
          <g opacity={lerp(1, 0.5, smooth(bendAt, bendAt + 0.8, t))}>
            <path d={`${toPath(fallPts)} L ${head[0]} ${PY1} L ${PX0} ${PY1} Z`} fill="url(#fallFill)" />
            <path d={toPath(fallPts)} fill="none" stroke={C.coral} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" opacity={0.22} />
            <path d={toPath(fallPts)} fill="none" stroke={mix(C.coral, C.white, 0.2)} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={head[0]} cy={head[1]} r={10} fill={C.cream} />
          </g>
        )}
        {/* the curve with three habits */}
        {q > 0 && (
          <g>
            <path d={`${toPath(bendPts)} L ${bendHead[0]} ${PY1} L ${PX0} ${PY1} Z`} fill="url(#keepFill)" />
            <path d={toPath(bendPts)} fill="none" stroke={C.mint} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" opacity={0.25} />
            <path d={toPath(bendPts)} fill="none" stroke={mix(C.mint, C.white, 0.25)} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
            {REVIEWS.map((r, i) => {
              const k = pop(smooth(r / 4, r / 4 + 0.06, q));
              return k > 0 ? <circle key={i} cx={dayX(r)} cy={keepY(0.97)} r={11 * k} fill={STEP_COLOURS[i]} stroke={C.night} strokeWidth={3} /> : null;
            })}
            <circle cx={bendHead[0]} cy={bendHead[1]} r={10} fill={C.cream} />
          </g>
        )}
      </svg>
      {p > 0 && p < 1 && <Flare x={head[0]} y={head[1]} k={0.9} size={0.5} colour={C.coral} t={t} />}
      {q > 0 && q < 1 && <Flare x={bendHead[0]} y={bendHead[1]} k={0.9} size={0.5} colour={C.mint} t={t} />}

      {/* the number riding on the curve */}
      {p > 0.01 && (
        <div style={{ position: "absolute", left: head[0] + 26, top: head[1] - 78, fontFamily: FONT, fontWeight: 800, fontSize: 54, color: C.cream, opacity: lerp(1, 0.55, smooth(bendAt, bendAt + 0.8, t)), textShadow: `0 4px 24px ${rgba(C.ink, 0.8)}`, transform: `translateX(${p > 0.86 ? -lerp(0, 150, smooth(0.86, 1, p)) : 0}px)` }}>
          {Math.round(forget(d) * 100)}%
          <span style={{ fontWeight: 500, fontSize: 28, marginLeft: 10, opacity: 1 - settle }}>left</span>
        </div>
      )}
      {/* its name */}
      <div style={{ position: "absolute", left: 930, top: 590, opacity: named * lerp(1, 0.45, smooth(bendAt, bendAt + 0.8, t)), transform: `translateY(${(1 - named) * 16}px)`, padding: "12px 26px", borderRadius: 30, background: rgba(C.coral, 0.16), border: `2px solid ${rgba(C.coral, 0.75)}`, fontFamily: FONT, fontWeight: 700, fontSize: 38, color: C.cream }}>
        The forgetting curve
      </div>
      <div style={{ position: "absolute", left: 1080, top: 352, opacity: smooth(0.75, 1, q), transform: `translateY(${(1 - smooth(0.75, 1, q)) * 16}px)`, padding: "12px 26px", borderRadius: 30, background: rgba(C.mint, 0.16), border: `2px solid ${rgba(C.mint, 0.75)}`, fontFamily: FONT, fontWeight: 700, fontSize: 38, color: C.cream }}>
        With three small habits
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 2 (and the recap): the three habits, lit one by one as they are named.
// ---------------------------------------------------------------------------

const HABIT_ICONS = ["calendar-event", "brain", "arrows-shuffle"];
const HABIT_SUBS = ["Short sessions, spread over days", "Recall it before you re-read it", "Shuffle related topics together"];

/** The row of three lights. `lit[i]` is the second each one lights up. */
export const HabitRow: React.FC<{ t: number; lit: number[]; y: number; r?: number; xs?: number[]; subs?: boolean; show?: number }> = ({ t, lit, y, r = 108, xs = [440, 960, 1480], subs = true, show = 1 }) => {
  const draw = easeInOut(prog(t, 0.15, 1.0));
  const ribbon = `M ${xs[0] - 260} ${y + 40} C ${xs[0] - 120} ${y - 70}, ${xs[0] - 60} ${y + 60}, ${xs[0]} ${y} S ${xs[1] - 150} ${y - 80}, ${xs[1]} ${y} S ${xs[2] - 150} ${y + 80}, ${xs[2]} ${y} S ${xs[2] + 170} ${y - 60}, ${xs[2] + 260} ${y - 30}`;
  return (
    <AbsoluteFill style={{ opacity: show }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={full}>
        <path d={ribbon} fill="none" stroke={C.sky} strokeWidth={18} strokeLinecap="round" opacity={0.14} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} />
        <path d={ribbon} fill="none" stroke={C.cream} strokeWidth={3.5} strokeLinecap="round" opacity={0.75} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} />
      </svg>
      {xs.map((x, i) => {
        const on = smooth(lit[i], lit[i] + 0.35, t);
        const seen = smooth(0.3 + i * 0.12, 0.8 + i * 0.12, t);
        const colour = STEP_COLOURS[i];
        const burst = smooth(lit[i], lit[i] + 0.1, t) * (1 - smooth(lit[i] + 0.15, lit[i] + 1.0, t));
        const scale = lerp(0.86, 1, pop(on)) + 0.015 * Math.sin(t * 1.6 + i * 2) * on;
        return (
          <React.Fragment key={i}>
            <Flare x={x} y={y} k={on * 0.55 + burst} size={(1.25 + burst * 0.9) * (r / 108)} colour={colour} t={t + i * 3} />
            <div
              style={{
                position: "absolute",
                left: x - r,
                top: y - r,
                width: r * 2,
                height: r * 2,
                ...glass,
                borderRadius: r * 0.44,
                border: `3px solid ${on > 0.05 ? colour : rgba(C.cream, 0.3)}`,
                boxShadow: `0 0 ${60 * on}px ${rgba(colour, 0.55 * on)}, 0 26px 70px ${rgba(C.ink, 0.5)}, inset 0 1px 0 ${rgba(C.white, 0.2)}`,
                opacity: seen,
                transform: `scale(${scale})`,
              }}
            />
            <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ ...full, opacity: seen }}>
              <SelfDrawIcon name={HABIT_ICONS[i]} cx={x} cy={y} r={r * 0.5} color={on > 0.05 ? mix(C.cream, colour, on * 0.35) : rgba(C.cream, 0.4)} strokeWidth={5.5 * (r / 108)} progress={on > 0 ? prog(t, lit[i], 0.8) : 0.0001} />
            </svg>
            <div style={{ position: "absolute", left: x - 300, width: 600, top: y + r + 26, textAlign: "center", opacity: on, transform: `translateY(${(1 - on) * 18}px)` }}>
              <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: subs ? 58 : 44, color: C.cream, textShadow: `0 4px 26px ${rgba(C.ink, 0.7)}` }}>{STEP_NAMES[i]}</div>
              {subs && <div style={{ fontFamily: FONT, fontWeight: 500, fontSize: 28, color: rgba(C.cream, 0.82), marginTop: 6, opacity: smooth(lit[i] + 0.3, lit[i] + 0.8, t) }}>{HABIT_SUBS[i]}</div>}
            </div>
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};

export const Habits: React.FC<SceneProps> = ({ t, b }) => {
  const v = beat(b, "s2-vo1");
  const lit = [v.marks[0] ?? v.s, v.marks[1] ?? v.s + 1.6, v.marks[2] ?? v.s + 3.2];
  return (
    <AbsoluteFill>
      <Sky t={t + 40} warmth={0.62} glowX={W / 2} life={0.6} />
      <div style={{ position: "absolute", left: 0, top: 120, width: W, textAlign: "center" }}>
        <Label colour={C.sky} style={{ opacity: smooth(0.1, 0.6, t) }}>
          How to bend the curve
        </Label>
        <Rise text="Three small habits" t={t} start={0.2} accent={["Three"]} size={112} style={{ marginTop: 14 }} />
      </div>
      <HabitRow t={t} lit={lit} y={590} />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// The stage: two people and the memory plant, used by scenes 3, 4 and 6.
// ---------------------------------------------------------------------------

const LEARNER_X = 500;
const COACH_X = 1420;

// ---------------------------------------------------------------------------
// Scene 3: space it out.
// ---------------------------------------------------------------------------

const WEEK = ["M", "T", "W", "T", "F", "S", "S"];

export const Space: React.FC<SceneProps> = ({ t, b }) => {
  const vo = beat(b, "s3-vo1");
  const lrn = beat(b, "s3-lrn1");
  const coa = beat(b, "s3-coa1");
  const why = beat(b, "s3-why");
  const board = pop(smooth((vo.marks[1] ?? vo.s) - 0.1, (vo.marks[1] ?? vo.s) + 0.5, t));
  const cram = pop(smooth(lrn.s + 0.25, lrn.s + 0.8, t));
  const fix = smooth(coa.s + 0.25, coa.s + 0.95, t);
  const second = pop(smooth(lerp(coa.s, coa.e, 0.62), lerp(coa.s, coa.e, 0.62) + 0.45, t));
  const third = pop(smooth(why.s + 0.35, why.s + 0.8, t));
  const grow = 0.34 + 0.08 * fix + 0.09 * clamp01(second) + 0.1 * clamp01(third);
  const pulse = (at: number) => smooth(at, at + 0.12, t) * (1 - smooth(at + 0.2, at + 1.1, t));
  const glow = 0.5 + 0.5 * Math.max(pulse(coa.s + 0.6), pulse(lerp(coa.s, coa.e, 0.62) + 0.2), pulse(why.s + 0.55));

  const lTalk = during(b, "s3-lrn1", t);
  const cTalk = during(b, "s3-coa1", t);
  const learnerPose = blendPose(blendPose(POSES.idle, POSES.shrug, lTalk), POSES.think, cTalk * 0.9);
  const coachPose = blendPose(POSES.idle, POSES.offer, cTalk);

  const BX = 640;
  const BY = 330;
  const BW = 640;
  const BH = 230;
  const col = (i: number) => BX + 62 + i * ((BW - 124) / 6);
  const base = BY + BH - 62;
  const block = (i: number, h: number, colour: string, k: number, label: string) =>
    k > 0.01 ? (
      <g opacity={clamp01(k)}>
        <rect x={col(i) - 30} y={base - h * k} width={60} height={h * k} rx={12} fill={colour} />
        <rect x={col(i) - 30} y={base - h * k} width={60} height={h * k} rx={12} fill="none" stroke={C.white} strokeOpacity={0.35} strokeWidth={2} />
        <text x={col(i)} y={base - h * k - 14} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={24} fill={C.cream}>
          {label}
        </text>
      </g>
    ) : null;
  const cramH = lerp(112, 44, fix);

  return (
    <AbsoluteFill>
      <Sky t={t + 60} warmth={0.6} glowX={W / 2} pools={[{ x: W / 2, strength: 0.5 + 0.4 * glow, colour: C.mint }]} life={0.6} />
      <div style={{ position: "absolute", left: BX, top: BY, width: BW, height: BH, ...glass, opacity: clamp01(board), transform: `translateY(${Math.sin(t * 1.1) * 5}px) scale(${lerp(0.9, 1, board)})` }} />
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ ...full, opacity: clamp01(board), transform: `translateY(${Math.sin(t * 1.1) * 5}px)` }}>
        <text x={BX + BW - 36} y={BY + 44} textAnchor="end" fontFamily={FONT} fontWeight={600} fontSize={22} letterSpacing="0.22em" fill={C.sky}>
          THIS WEEK
        </text>
        <line x1={BX + 30} y1={base + 1} x2={BX + BW - 30} y2={base + 1} stroke={C.cream} strokeOpacity={0.3} strokeWidth={2} />
        {WEEK.map((d, i) => (
          <text key={i} x={col(i)} y={base + 40} textAnchor="middle" fontFamily={FONT} fontWeight={600} fontSize={26} fill={C.cream} opacity={0.75}>
            {d}
          </text>
        ))}
        {block(0, cramH, mix(C.coral, C.mint, fix), cram, fix > 0.5 ? "20 min" : "3 hours")}
        {block(3, 44, C.mint, second, "20 min")}
        {block(6, 44, C.mint, third, "20 min")}
      </svg>
      <Plant x={W / 2} t={t} grow={grow} glow={glow} />
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={full}>
        <Figure x={LEARNER_X} dir={1} look={LEARNER} pose={learnerPose} t={t} talk={lTalk} smile={0.35 + 0.5 * smooth(why.s, why.s + 0.6, t)} rimColour={C.mint} rim={0.4 + 0.4 * glow} seed={1} />
        <Figure x={COACH_X} dir={-1} look={COACH} pose={coachPose} t={t} talk={cTalk} smile={0.7} rimColour={C.mint} rim={0.4 + 0.4 * glow} seed={2} />
      </svg>
      <StageHead n={0} words="Short sessions, spread over days." t={t} />
      <Tracker at={0} t={t} />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 4: pull it back.
// ---------------------------------------------------------------------------

const Check: React.FC<{ x: number; y: number; k: number; colour: string }> = ({ x, y, k, colour }) => (
  <svg width={44} height={44} viewBox="0 0 44 44" style={{ position: "absolute", left: x, top: y }}>
    <circle cx={22} cy={22} r={19} fill={rgba(colour, 0.2 * k)} stroke={colour} strokeWidth={3} opacity={clamp01(k * 2)} />
    <path d="M 12 23 L 19.5 30 L 32 15" fill="none" stroke={C.cream} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - clamp01(k)} />
  </svg>
);

export const Recall: React.FC<SceneProps> = ({ t, b }) => {
  const vo = beat(b, "s4-vo1");
  const coa = beat(b, "s4-coa1");
  const lrn = beat(b, "s4-lrn1");
  const why = beat(b, "s4-why");
  const cardIn = pop(smooth((vo.marks[1] ?? vo.s) - 0.1, (vo.marks[1] ?? vo.s) + 0.5, t));
  const flip = easeInOut(prog(t, lrn.s + 0.15, 0.7));
  const first = prog(t, lrn.s + 0.75, 0.4);
  const second = prog(t, lerp(lrn.s, lrn.e, 0.62), 0.4);
  const recalled = smooth(lrn.s + 0.4, lrn.e + 0.2, t);
  const grow = 0.61 + 0.21 * recalled;
  const flash = smooth(lrn.s + 0.5, lrn.s + 0.62, t) * (1 - smooth(lrn.s + 0.75, lrn.s + 1.8, t));
  const glow = 0.5 + 0.5 * flash + 0.2 * recalled;

  const lTalk = during(b, "s4-lrn1", t);
  const cTalk = during(b, "s4-coa1", t);
  const ponder = smooth(coa.s + 0.3, coa.e, t) * (1 - smooth(lrn.s - 0.1, lrn.s + 0.3, t));
  const cheer = smooth(lerp(lrn.s, lrn.e, 0.6), lrn.e, t) * (1 - smooth(why.s + 0.2, why.s + 1.0, t));
  const learnerPose = blendPose(blendPose(blendPose(POSES.idle, POSES.think, ponder), POSES.talk, lTalk * (1 - cheer)), POSES.cheer, cheer);
  const coachPose = blendPose(POSES.idle, POSES.offer, cTalk);

  const CW = 420;
  const CH = 236;
  const bob = Math.sin(t * 1.2) * 6;
  const face: React.CSSProperties = { position: "absolute", inset: 0, backfaceVisibility: "hidden", ...glass, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" };

  return (
    <AbsoluteFill>
      <Sky t={t + 90} warmth={0.66} glowX={W / 2} pools={[{ x: W / 2, strength: 0.55 + 0.4 * glow, colour: C.amber }]} life={0.7} />
      <Flare x={W / 2} y={438 + bob} k={cardIn * 0.3 + flash * 0.9} size={1.7 + flash} colour={C.amber} t={t} />
      <div style={{ position: "absolute", left: W / 2 - CW / 2, top: 320 + bob, width: CW, height: CH, perspective: 1400, opacity: clamp01(cardIn), transform: `scale(${lerp(0.85, 1, cardIn)})` }}>
        <div style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d", transform: `rotateY(${flip * 180}deg)` }}>
          <div style={face}>
            <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 120, lineHeight: 1, color: C.amber, textShadow: `0 0 40px ${rgba(C.amber, 0.6)}` }}>?</div>
            <div style={{ fontFamily: FONT, fontWeight: 600, fontSize: 30, color: C.cream, marginTop: 8 }}>What were the habits?</div>
          </div>
          <div style={{ ...face, transform: "rotateY(180deg)", alignItems: "flex-start", padding: "0 44px", border: `2px solid ${rgba(C.amber, 0.8)}` }}>
            {[0, 1, 2].map((i) => {
              const k = i === 0 ? first : i === 1 ? second : 0;
              return (
                <div key={i} style={{ position: "relative", height: 62, display: "flex", alignItems: "center", paddingLeft: 62, fontFamily: FONT, fontWeight: 700, fontSize: 36, color: i < 2 ? C.cream : rgba(C.cream, 0.32) }}>
                  {i < 2 ? <Check x={0} y={9} k={k} colour={STEP_COLOURS[i]} /> : <div style={{ position: "absolute", left: 3, top: 12, width: 38, height: 38, borderRadius: 19, border: `3px dashed ${rgba(C.cream, 0.3)}` }} />}
                  {i < 2 ? STEP_NAMES[i] : "…"}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <Plant x={W / 2} t={t} grow={grow} glow={glow} />
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={full}>
        <Figure x={LEARNER_X} dir={1} look={LEARNER} pose={learnerPose} t={t} talk={lTalk} smile={0.4 + 0.6 * recalled} rim={0.45 + 0.4 * glow} seed={1} />
        <Figure x={COACH_X} dir={-1} look={COACH} pose={coachPose} t={t} talk={cTalk} smile={0.7 + 0.3 * recalled} rim={0.45 + 0.4 * glow} seed={2} />
      </svg>
      <StageHead n={1} words="Close the notes. Recall it first." t={t} />
      <Tracker at={1} t={t} />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 5: mix it up.
// ---------------------------------------------------------------------------

const TOPICS = [
  { name: "Topic A", icon: "chart-bar", colour: C.mint },
  { name: "Topic B", icon: "message-circle", colour: C.amber },
  { name: "Topic C", icon: "puzzle", colour: C.rose },
];
// Which place in the row (0..8) each card moves to. Cards 0-2 are topic A, 3-5 topic B, 6-8 topic C.
const MIXED_PLACE = [0, 3, 7, 1, 5, 8, 2, 4, 6];
const CARD_W = 152;
const CARD_H = 200;

export const Mix: React.FC<SceneProps> = ({ t, b }) => {
  const vo = beat(b, "s5-vo1");
  const why = beat(b, "s5-why");
  const go = vo.marks[1] ?? vo.s + 1.5;
  const rowIn = 0.35;
  const mixed = smooth(go + 0.5, go + 1.5, t);
  const sweepAt = why.marks[1] ?? why.s + 1.5;
  const thread = easeInOut(prog(t, go + 1.5, 1.2));
  const Y = 486;

  return (
    <AbsoluteFill>
      <Sky t={t + 130} warmth={0.6} glowX={620} life={0.75} />
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={full}>
        <path d={`M 150 ${Y + CARD_H + 44} C 600 ${Y + CARD_H + 96}, 1300 ${Y + CARD_H - 4}, 1770 ${Y + CARD_H + 46}`} fill="none" stroke={C.cream} strokeWidth={3.5} strokeLinecap="round" opacity={0.7} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - thread} />
        <path d={`M 150 ${Y + CARD_H + 44} C 600 ${Y + CARD_H + 96}, 1300 ${Y + CARD_H - 4}, 1770 ${Y + CARD_H + 46}`} fill="none" stroke={C.rose} strokeWidth={18} strokeLinecap="round" opacity={0.16} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - thread} />
      </svg>
      <div style={{ position: "absolute", left: 0, width: W, top: Y - 88, textAlign: "center", fontFamily: FONT, fontWeight: 600, fontSize: 34, color: rgba(C.cream, 0.9) }}>
        <div style={{ position: "absolute", left: 0, width: W, opacity: smooth(rowIn, rowIn + 0.5, t) * (1 - mixed) }}>
          <span style={{ color: C.coral, fontWeight: 700 }}>Drilled</span> · one topic at a time
        </div>
        <div style={{ position: "absolute", left: 0, width: W, opacity: mixed }}>
          <span style={{ color: C.rose, fontWeight: 700 }}>Mixed</span> · topics shuffled together
        </div>
      </div>
      {Array.from({ length: 9 }, (_, i) => {
        const g = Math.floor(i / 3);
        const j = i % 3;
        const topic = TOPICS[g];
        const x0 = 262 + g * 470 + j * 122;
        const x1 = 190 + MIXED_PLACE[i] * 173.5;
        const k = easeInOut(prog(t, go + 0.1 + hash(i, 3) * 0.5, 1.0));
        const arrive = pop(smooth(rowIn + i * 0.05, rowIn + 0.45 + i * 0.05, t));
        const lift = Math.sin(Math.PI * k) * (70 + hash(i, 5) * 80) * (i % 2 ? 1 : -0.6);
        const sweep = smooth(sweepAt + MIXED_PLACE[i] * 0.09, sweepAt + 0.2 + MIXED_PLACE[i] * 0.09, t) * (1 - smooth(sweepAt + 0.5 + MIXED_PLACE[i] * 0.09, sweepAt + 1.4 + MIXED_PLACE[i] * 0.09, t));
        const float = Math.sin(t * 1.3 + i * 0.9) * 5;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: lerp(x0, x1, k),
              top: Y - lift + float - sweep * 16,
              width: CARD_W,
              height: CARD_H,
              zIndex: Math.round(lerp(j, MIXED_PLACE[i], k)),
              ...glass,
              borderRadius: 22,
              border: `2.5px solid ${rgba(topic.colour, 0.6 + 0.4 * sweep)}`,
              boxShadow: `0 0 ${50 * sweep}px ${rgba(topic.colour, 0.7 * sweep)}, 0 22px 50px ${rgba(C.ink, 0.55)}, inset 0 1px 0 ${rgba(C.white, 0.2)}`,
              opacity: clamp01(arrive),
              transform: `scale(${lerp(0.8, 1, arrive)}) rotate(${Math.sin(Math.PI * k) * (hash(i, 7) - 0.5) * 16 + lerp((j - 1) * 3, 0, k)}deg)`,
              overflow: "hidden",
            }}
          >
            <div style={{ height: 12, background: topic.colour }} />
            <svg width={CARD_W} height={118} viewBox={`0 0 ${CARD_W} 118`}>
              <SelfDrawIcon name={topic.icon} cx={CARD_W / 2} cy={64} r={38} color={mix(C.cream, topic.colour, 0.3)} strokeWidth={4.5} progress={prog(t, rowIn + 0.2 + i * 0.05, 0.7)} />
            </svg>
            <div style={{ textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 25, color: C.cream, marginTop: 4 }}>{topic.name}</div>
          </div>
        );
      })}
      <StageHead n={2} words="Shuffle related topics together." t={t} />
      <Tracker at={2} t={t} />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 6: the three habits once more, the plant in flower, and the end frame.
// ---------------------------------------------------------------------------

export const Ending: React.FC<SceneProps & { footer: string }> = ({ t, b, footer }) => {
  const v1 = beat(b, "s6-vo1");
  const v2 = beat(b, "s6-vo2");
  const lit = [v1.marks[0] ?? v1.s, v1.marks[1] ?? v1.s + 1.6, v1.marks[2] ?? v1.s + 3.2];
  const done = smooth(lit[2], lit[2] + 0.9, t);
  const grow = 0.82 + 0.18 * smooth(lit[0], lit[2] + 0.5, t);
  const bloom = smooth(lit[2] + 0.2, lit[2] + 1.3, t);
  const finale = smooth(v2.s + 0.1, v2.s + 0.9, t);
  const titleAt = v2.s + 0.5;
  const learnerPose = blendPose(POSES.idle, POSES.cheer, done * (1 - finale * 0.5));
  const coachPose = blendPose(POSES.idle, POSES.talk, done * 0.6);
  const tipY = GROUND - 230;

  return (
    <AbsoluteFill>
      <Sky t={t + 170} warmth={lerp(0.66, 0.95, done)} glowX={W / 2} pools={[{ x: W / 2, strength: 0.6 + 0.4 * bloom, colour: C.amber, radius: 520 }]} life={lerp(0.7, 1, done)} />
      <HabitRow t={t} lit={lit} y={156} r={62} xs={[560, 960, 1360]} subs={false} show={1 - finale} />
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ ...full, opacity: 1 - finale }}>
        <Figure x={LEARNER_X - 40} dir={1} look={LEARNER} pose={learnerPose} t={t} smile={0.6 + 0.4 * done} rim={0.5 + 0.5 * bloom} seed={1} />
        <Figure x={COACH_X + 40} dir={-1} look={COACH} pose={coachPose} t={t} smile={0.8 + 0.2 * done} rim={0.5 + 0.5 * bloom} seed={2} />
      </svg>
      {/* the end frame */}
      <AbsoluteFill style={{ opacity: finale * 0.5, background: `radial-gradient(ellipse 70% 60% at 50% 42%, ${rgba(C.plum, 0.6)} 0%, ${rgba(C.ink, 0.96)} 100%)` }} />
      <Plant x={W / 2} t={t} grow={grow} glow={0.6 + 0.4 * bloom} bloom={bloom} />
      <Flare x={W / 2} y={tipY} k={finale * 0.7} size={2.0} colour={C.amber} t={t} rays={14} />
      <div style={{ position: "absolute", left: 0, top: 170, width: W, textAlign: "center", opacity: finale }}>
        <Rise text="Learning that lasts." t={t} start={titleAt} gap={0.14} accent={["lasts"]} size={164} />
        <div style={{ fontFamily: FONT, fontWeight: 600, fontSize: 46, color: C.cream, marginTop: 14, textShadow: `0 4px 24px ${rgba(C.ink, 0.8)}`, opacity: smooth(titleAt + 0.9, titleAt + 1.5, t), letterSpacing: "0.01em" }}>
          <span style={{ color: STEP_COLOURS[0] }}>Space it out.</span> <span style={{ color: STEP_COLOURS[1] }}>Pull it back.</span> <span style={{ color: STEP_COLOURS[2] }}>Mix it up.</span>
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, bottom: 56, width: W, textAlign: "center", fontFamily: FONT, fontWeight: 500, fontSize: 24, letterSpacing: "0.04em", color: rgba(C.cream, 0.62), opacity: smooth(titleAt + 1.6, titleAt + 2.3, t) }}>{footer}</div>
    </AbsoluteFill>
  );
};
