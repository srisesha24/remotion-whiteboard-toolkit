/**
 * Neutral theme for the toolkit. These are brand-agnostic defaults -- swap the
 * values for your own palette and typeface and every composition follows.
 *
 * Accessibility note: keep anything that carries information (text, icon
 * linework) at a colour with a contrast ratio of at least 4.5:1 for text and
 * 3:1 for graphics against your background. Use low-contrast colours only for
 * decoration (glows, confetti, fills) where WCAG non-text contrast does not
 * apply.
 */

// Informational ink -- the default colour for text and self-drawing strokes.
export const ink = "#222222";

// The "paper" background a whiteboard scene draws onto.
export const paper = "#FDFBF3";

// A single accent for highlights/bars. Pick one that passes 3:1 on your paper.
export const accent = "#2563EB";

// Poppins is loaded via @remotion/google-fonts so it is guaranteed present in
// the headless Chrome render, rather than depending on a locally installed
// font. Replace "Poppins" with any family from @remotion/google-fonts.
export { fontFamily as uiFontFamily, loadFont as loadUiFont } from "@remotion/google-fonts/Poppins";

export const fontWeight = {
  bold: "700",
  semiBold: "600",
  regular: "400",
} as const;

export const leading = {
  title: 1.2,
  body: 1.4,
} as const;
