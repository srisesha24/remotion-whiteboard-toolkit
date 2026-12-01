import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { z } from "zod";
import { SelfDrawIcon, ICON_NAMES } from "../lib/SelfDrawIcon";

/**
 * Shows every icon in the icon library (src/lib/icon-library.generated.ts,
 * taken from the open-source Tabler icon set, MIT licence) drawing itself, so
 * you can see the whole set and each icon's name at a glance.
 */
export const iconLibrarySchema = z.object({});

const INK = "#222222";
const PAPER = "#FDFBF3";
const CANVAS_W = 1920;
const CANVAS_H = 1080;

const COLS = 10;
const ROWS = Math.ceil(ICON_NAMES.length / COLS);
const CELL_W = CANVAS_W / COLS;
const CELL_H = (CANVAS_H - 80) / ROWS;
const ICON_R = Math.min(CELL_W, CELL_H) * 0.28;

const STAGGER_FRAMES = 3;
const DRAW_FRAMES = 30;
const HOLD_FRAMES = 60;
export const ICON_LIBRARY_FRAMES = ICON_NAMES.length * STAGGER_FRAMES + DRAW_FRAMES + HOLD_FRAMES;

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

export const IconLibrary: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ backgroundColor: PAPER }}>
      <div
        style={{
          position: "absolute",
          top: 24,
          left: 0,
          width: CANVAS_W,
          textAlign: "center",
          fontFamily: "Arial, sans-serif",
          fontWeight: 700,
          fontSize: 32,
          color: INK,
        }}
      >
        Icon library · {ICON_NAMES.length} icons that draw themselves
      </div>

      {ICON_NAMES.map((name, i) => {
        const col = i % COLS;
        const row = Math.floor(i / COLS);
        const cx = col * CELL_W + CELL_W / 2;
        const cy = 80 + row * CELL_H + CELL_H / 2;
        const startFrame = i * STAGGER_FRAMES;
        const progress = clamp01(
          interpolate(frame, [startFrame, startFrame + DRAW_FRAMES], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })
        );
        const labelOpacity = clamp01(
          interpolate(frame, [startFrame + DRAW_FRAMES * 0.6, startFrame + DRAW_FRAMES], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })
        );

        return (
          <React.Fragment key={name}>
            <svg
              width={CELL_W}
              height={CELL_H}
              style={{ position: "absolute", top: cy - CELL_H / 2, left: cx - CELL_W / 2, overflow: "visible" }}
            >
              <SelfDrawIcon name={name} cx={CELL_W / 2} cy={CELL_H / 2 - 10} r={ICON_R} color={INK} progress={progress} />
            </svg>
            <div
              style={{
                position: "absolute",
                top: cy + ICON_R * 0.7,
                left: cx - CELL_W / 2,
                width: CELL_W,
                textAlign: "center",
                fontFamily: "Arial, sans-serif",
                fontSize: 15,
                color: "#666",
                opacity: labelOpacity,
              }}
            >
              {name}
            </div>
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};
