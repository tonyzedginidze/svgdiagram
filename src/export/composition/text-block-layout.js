import { wrapText } from "../../text/wrap-text.js";
import { TEXT_STYLES } from "./composition-style.js";

const GAP_BETWEEN_PARTS = 6;
// Descenders reach about a quarter em below the baseline in Inter and Source Sans 3.
const DESCENT = 0.24;

// Stacks text parts (such as title then subtext) as measured, wrapped lines. Baselines are relative to the block's top,
// which sits near the first line's cap height; the block ends at the last line's descenders.
export function layoutTextBlock(parts, { maxWidth, measureText }) {
  const lines = [];
  let cursor = 0;
  let height = 0;
  let width = 0;
  for (const { part, text } of parts) {
    const style = TEXT_STYLES[part];
    const measureStyle = { size: style.size, weight: style.weight };
    const lineSpacing = Math.round(style.size * style.lineSpacing);
    const baselineOffset = Math.round(style.size * style.baseline);
    if (lines.length) cursor += GAP_BETWEEN_PARTS;
    wrapText(text, { maxWidth, style: measureStyle, measureText, longWords: "break" }).forEach((line, index) => {
      width = Math.max(width, measureText(line, measureStyle));
      const baseline = cursor + baselineOffset;
      lines.push({ id: `${part}-${index}`, part, text: line, baseline });
      height = baseline + Math.round(style.size * DESCENT);
      cursor += lineSpacing;
    });
  }
  return { lines, width, height };
}
