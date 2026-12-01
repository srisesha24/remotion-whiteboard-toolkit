// The look of the showcase film: a night garden at dusk. Change the colours
// here and the whole film follows.
//
// Contrast on the darkest background (night): cream 17:1, amber 12:1,
// mint 12:1, rose 9:1, sky 10:1 -- all comfortably above the 4.5:1 needed for
// text. Violet and dusk are for backgrounds and glows only.

export const C = {
  night: "#0F0B26",
  plum: "#1D1442",
  dusk: "#35206E",
  violet: "#6A4BD1",
  magenta: "#8A3F8F",
  coral: "#FF7F6B",
  amber: "#FFC566",
  mint: "#6FE7C4",
  sky: "#9CC2FF",
  rose: "#FF9DB5",
  cream: "#FFF5E4",
  white: "#FFFFFF",
  ink: "#090716",
} as const;

/** One colour per habit, used by the tracker, the orbs and the stage headings. */
export const STEP_COLOURS = [C.mint, C.amber, C.rose] as const;
export const STEP_NAMES = ["Space it out", "Pull it back", "Mix it up"] as const;

export const W = 1920;
export const H = 1080;
/** Where the hills meet the sky, and where people stand. */
export const HORIZON = 640;
export const GROUND = 800;

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 before `a`, 1 after `b`, smooth in between. */
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
export const easeIn = (x: number) => Math.pow(clamp01(x), 3);
export const easeInOut = (x: number) => {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
/** Overshoots a little, then settles: for things that "pop" in. */
export const pop = (x: number) => {
  const t = clamp01(x);
  const c = 1.70158;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};
/** Progress (0..1) of a move that starts at `start` seconds and lasts `dur`. */
export const prog = (t: number, start: number, dur: number) => clamp01((t - start) / dur);

const hexToRgb = (h: string) =>
  h.startsWith("#")
    ? [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
    : (h.match(/\d+/g) ?? ["0", "0", "0"]).slice(0, 3).map(Number);
export const mix = (a: string, b: string, t: number) => {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  const k = clamp01(t);
  return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], k))).join(",")})`;
};
export const rgba = (h: string, alpha: number) => `rgba(${hexToRgb(h).join(",")},${alpha})`;

/** Stable pseudo-random number in [0, 1) from two integers: the same every render. */
export const hash = (a: number, b: number) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
