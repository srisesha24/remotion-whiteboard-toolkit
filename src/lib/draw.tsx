import React, { useMemo } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { ink } from "./theme";

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

// ------------------------------------------------------------- DrawnPath

/**
 * A path that strokes itself in, with progress (0-1) driven by the caller.
 *
 * It uses the `pathLength={1}` trick: setting pathLength to 1 makes the dash
 * array work in a 0-1 space regardless of the path's real length, so a
 * `strokeDashoffset` of `1 - progress` reveals the stroke from start to end.
 * No DOM measurement or ref is needed, which makes it safe for Remotion's
 * static (headless) rendering.
 */
export const DrawnPath: React.FC<{
  d: string;
  progress: number;
  color?: string;
  strokeWidth?: number;
  fill?: string;
}> = ({ d, progress, color = ink, strokeWidth = 2, fill = "none" }) => (
  <path
    d={d}
    stroke={color}
    strokeWidth={strokeWidth}
    fill={fill}
    strokeLinecap="round"
    strokeLinejoin="round"
    pathLength={1}
    strokeDasharray="1 1"
    strokeDashoffset={1 - clamp01(progress)}
  />
);

// ------------------------------------------------------------- Underline

/** An underline that draws itself in over ~12 frames starting at startFrame. */
export const DrawnUnderline: React.FC<{
  width: number;
  startFrame: number;
  color?: string;
  strokeWidth?: number;
}> = ({ width, startFrame, color = ink, strokeWidth = 4 }) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [startFrame, startFrame + 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <svg width={width} height={strokeWidth + 2} style={{ display: "block" }}>
      <DrawnPath
        d={`M 0 ${strokeWidth / 2} L ${width} ${strokeWidth / 2}`}
        progress={progress}
        color={color}
        strokeWidth={strokeWidth}
      />
    </svg>
  );
};

// ------------------------------------------------------- irregular paths

/** Deterministic seeded PRNG so a panel's "hand-drawn" wobble is fixed across
 * frames (only the reveal progress animates, never the shape). */
function seededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function jitteredEdge(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  segments: number,
  amp: number,
  rng: () => number
): [number, number][] {
  const pts: [number, number][] = [];
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    const off = (rng() - 0.5) * 2 * amp;
    pts.push([x0 + dx * t + nx * off, y0 + dy * t + ny * off]);
  }
  return pts;
}

/** A rounded rect that is *slightly* irregular (small jitter on the straight
 * runs, clean arcs at the corners) -- reads as hand-drawn without needing a
 * literal hand/marker asset. Memoized per (w,h,seed) so it never changes shape
 * frame to frame. */
function useIrregularRoundedRectPath(w: number, h: number, r: number, seed: number, amp = 1.6) {
  return useMemo(() => {
    const rng = seededRandom(seed);
    const pt = (x: number, y: number) => `${x.toFixed(2)},${y.toFixed(2)}`;
    const top = jitteredEdge(r, 0, w - r, 0, 5, amp, rng);
    const right = jitteredEdge(w, r, w, h - r, 5, amp, rng);
    const bottom = jitteredEdge(w - r, h, r, h, 5, amp, rng);
    const left = jitteredEdge(0, h - r, 0, r, 5, amp, rng);
    let d = `M ${pt(r, 0)} `;
    top.forEach((p) => (d += `L ${pt(...p)} `));
    d += `L ${pt(w - r, 0)} A ${r} ${r} 0 0 1 ${pt(w, r)} `;
    right.forEach((p) => (d += `L ${pt(...p)} `));
    d += `L ${pt(w, h - r)} A ${r} ${r} 0 0 1 ${pt(w - r, h)} `;
    bottom.forEach((p) => (d += `L ${pt(...p)} `));
    d += `L ${pt(r, h)} A ${r} ${r} 0 0 1 ${pt(0, h - r)} `;
    left.forEach((p) => (d += `L ${pt(...p)} `));
    d += `L ${pt(0, r)} A ${r} ${r} 0 0 1 ${pt(r, 0)} Z`;
    return d;
  }, [w, h, r, seed, amp]);
}

// --------------------------------------------------------- WhiteboardPanel

/** A rounded, slightly hand-drawn panel outline that strokes itself in, with
 * your content rendered inside it. */
export const WhiteboardPanel: React.FC<{
  startFrame: number;
  width: number;
  height?: number;
  seed?: number;
  color?: string;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ startFrame, width, height, seed = 1, color = ink, children, style }) => {
  const frame = useCurrentFrame();
  const h = height ?? 300;
  const progress = interpolate(frame, [startFrame, startFrame + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const d = useIrregularRoundedRectPath(width, h, 12, seed);

  return (
    <div style={{ position: "relative", width, height: h, ...style }}>
      <svg width={width} height={h} style={{ position: "absolute", top: 0, left: 0, overflow: "visible" }}>
        <path
          d={d}
          fill="none"
          stroke={color}
          strokeWidth={2}
          pathLength={1}
          strokeDasharray="1 1"
          strokeDashoffset={1 - clamp01(progress)}
        />
      </svg>
      <div style={{ position: "relative", width, height: h, padding: 28, boxSizing: "border-box" }}>{children}</div>
    </div>
  );
};
