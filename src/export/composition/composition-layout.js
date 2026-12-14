import { CompositionError } from "./composition-error.js";
import { normalizeCompositionOptions } from "./composition-options.js";
import { TEXT_STYLES, TEXT_TONES } from "./composition-style.js";
import { layoutTextBlock } from "./text-block-layout.js";
import { wordFitWidth } from "../../text/text-blocks.js";

const HEADER_GAP = 20;
const CAPTION_GAP = 16;
// Without a canvas width, text wraps at the body width but never narrower than this.
const MIN_NATURAL_TEXT_WIDTH = 320;

function positive(value, name) {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) throw new RangeError(`${name} must be a positive finite number, received ${value}`);
  return value;
}

function textParts(text, parts) {
  return parts.filter((part) => text[part] !== undefined).map((part) => ({ part, text: text[part] }));
}

// The canvas stacks header (title, subtext), body, and caption. Without a width it fits the content; a fixed width wraps
// text and shrinks a wider body; a fixed width and height also center the stack vertically. The body is never enlarged.
export function computeCompositionLayout({ bodyWidth, bodyHeight, measureText, ...options }) {
  positive(bodyWidth, "bodyWidth");
  positive(bodyHeight, "bodyHeight");
  if (typeof measureText !== "function") throw new TypeError("A font-bound measureText function is required for composition layout");
  const { text, background, tone, padding, width, height, align } = normalizeCompositionOptions(options);

  const fixedContentWidth = width === undefined ? undefined : width - padding * 2;
  if (fixedContentWidth !== undefined && fixedContentWidth <= 0) {
    throw new CompositionError(`Canvas width (${width}px) leaves no room inside its padding (${padding}px per side)`);
  }
  const textWidth = fixedContentWidth ?? Object.entries(text).reduce((maxWidth, [part, value]) => wordFitWidth(value, TEXT_STYLES[part], {
    maxWidth, wordCap: Infinity, measureText,
  }), Math.max(bodyWidth, MIN_NATURAL_TEXT_WIDTH));
  const header = layoutTextBlock(textParts(text, ["title", "subtext"]), { maxWidth: textWidth, measureText });
  const caption = layoutTextBlock(textParts(text, ["caption"]), { maxWidth: textWidth, measureText });
  const headerSpace = header.lines.length ? header.height + HEADER_GAP : 0;
  const captionSpace = caption.lines.length ? CAPTION_GAP + caption.height : 0;
  const contentWidth = fixedContentWidth ?? Math.max(bodyWidth, header.width, caption.width);

  let scale = Math.min(1, contentWidth / bodyWidth);
  let top = padding;
  if (height !== undefined) {
    const bodySpace = height - padding * 2 - headerSpace - captionSpace;
    if (bodySpace <= 0) {
      throw new CompositionError(`Canvas height (${height}px) leaves no room for the body after padding and ${headerSpace + captionSpace}px of text`);
    }
    scale = Math.min(scale, bodySpace / bodyHeight);
    top = padding + (bodySpace - bodyHeight * scale) / 2;
  }

  const fittedWidth = bodyWidth * scale;
  const fittedHeight = bodyHeight * scale;
  const bodyY = top + headerSpace;
  const captionTop = bodyY + fittedHeight + CAPTION_GAP;
  const colors = TEXT_TONES[tone];
  const placeLines = (block, blockTop) => block.lines.map(({ id, part, text: line, baseline }) => ({
    id,
    text: line,
    baseline: blockTop + baseline,
    fontSize: TEXT_STYLES[part].size,
    fontWeight: TEXT_STYLES[part].weight,
    color: colors[TEXT_STYLES[part].ink],
  }));

  return {
    width: width ?? Math.ceil(contentWidth + padding * 2),
    height: height ?? Math.ceil(bodyY + fittedHeight + captionSpace + padding),
    background,
    textX: align === "center" ? padding + contentWidth / 2 : padding,
    textAnchor: align === "center" ? "middle" : "start",
    lines: [...placeLines(header, top), ...placeLines(caption, captionTop)],
    body: {
      x: align === "center" ? padding + (contentWidth - fittedWidth) / 2 : padding,
      y: bodyY,
      scale,
    },
  };
}
