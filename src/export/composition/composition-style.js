import { contrastRatio } from "../../color/hex-color.js";

export const TEXT_PARTS = Object.freeze(["title", "subtext", "caption"]);

// Line spacing and the first baseline are ratios of font size, tuned for Inter and Source Sans 3.
export const TEXT_STYLES = Object.freeze({
  title: Object.freeze({ size: 24, weight: 700, ink: "strong", lineSpacing: 1.25, baseline: 0.84 }),
  subtext: Object.freeze({ size: 14, weight: 400, ink: "muted", lineSpacing: 1.4, baseline: 0.84 }),
  caption: Object.freeze({ size: 13, weight: 400, ink: "muted", lineSpacing: 1.4, baseline: 0.84 }),
});

export const TEXT_TONES = Object.freeze({
  dark: Object.freeze({ strong: "#0f172a", muted: "#475569" }),
  light: Object.freeze({ strong: "#f8fafc", muted: "#cbd5e1" }),
});

// Text takes whichever tone keeps the most contrast against every color it may sit on (the background's colors);
// with nothing to measure, as on a plain transparent canvas, it is dark.
export function automaticTone(colors) {
  const worstContrast = (tone) => Math.min(...colors.map((color) => contrastRatio(color, TEXT_TONES[tone].strong)));
  if (!colors.length) return "dark";
  return worstContrast("dark") >= worstContrast("light") ? "dark" : "light";
}
