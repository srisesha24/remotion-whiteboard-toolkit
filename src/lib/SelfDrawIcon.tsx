import React from "react";
import { DrawnPath } from "./draw";
import { ICON_LIBRARY, ICON_VIEWBOX } from "./icon-library.generated";

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

export const ICON_NAMES = Object.keys(ICON_LIBRARY);

/**
 * Renders any icon from the generated icon library (see
 * icon-library.generated.ts) as a self-drawing whiteboard stroke. Multi-path
 * icons draw one path after another (not all at once) so it reads as a single
 * confident sketch rather than everything appearing simultaneously.
 *
 * Each icon's paths are left in their native 24x24 viewBox coordinates and
 * scaled via an SVG <g> transform, rather than rewriting path data by hand --
 * the source paths mix absolute and relative commands (M/L/H/V/C/S/Q/T/A/Z,
 * upper and lower case), and a group transform scales all of that correctly
 * for free. Stroke width is divided by the scale factor so it still reads as
 * the requested screen-space width after the group scales it back up.
 */
export const SelfDrawIcon: React.FC<{
  name: string;
  cx: number;
  cy: number;
  r: number;
  color?: string;
  strokeWidth?: number;
  progress: number; // 0-1, overall reveal for this icon
}> = ({ name, cx, cy, r, color = "#222222", strokeWidth = r * 0.045, progress }) => {
  const paths = ICON_LIBRARY[name];
  if (!paths) return null;

  const scale = (r * 2) / ICON_VIEWBOX;
  const segFrac = 1 / paths.length;
  const clampedProgress = clamp01(progress);
  const effectiveStrokeWidth = strokeWidth / scale;

  return (
    <g transform={`translate(${cx - r} ${cy - r}) scale(${scale})`}>
      {paths.map((d, i) => {
        const segProgress = clamp01((clampedProgress - i * segFrac) / segFrac);
        return <DrawnPath key={i} d={d} progress={segProgress} color={color} strokeWidth={effectiveStrokeWidth} />;
      })}
    </g>
  );
};
