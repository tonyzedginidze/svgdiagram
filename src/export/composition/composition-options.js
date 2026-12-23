import { backgroundColors, normalizeBackground } from "./composition-background.jsx";
import { CompositionError } from "./composition-error.js";
import { TEXT_PARTS, automaticTone } from "./composition-style.js";
import { drawableText } from "../../text/drawable-text.js";

const TONE_CHOICES = Object.freeze(["auto", "dark", "light"]);
export const ALIGN_CHOICES = Object.freeze(["left", "center"]);
export const DEFAULT_PADDING = 32;

function optionalPositive(value, name) {
  if (value === undefined) return undefined;
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) throw new CompositionError(`${name} must be a positive finite number, received ${value}`);
  return value;
}

function normalizePadding(padding = DEFAULT_PADDING) {
  if (typeof padding !== "number" || !Number.isFinite(padding) || padding < 0) throw new CompositionError(`padding must be a non-negative finite number, received ${padding}`);
  return padding;
}

function normalizeText(text = {}) {
  if (!text || typeof text !== "object" || Array.isArray(text)) throw new CompositionError("text must be an object");
  const visible = {};
  for (const [part, value] of Object.entries(text)) {
    if (!TEXT_PARTS.includes(part)) throw new CompositionError(`Unknown text part: ${part}`);
    if (value === undefined) continue;
    if (typeof value !== "string") throw new CompositionError(`text.${part} must be a string`);
    if (value.trim()) visible[part] = drawableText(value.trim());
  }
  return visible;
}

// Every presentation choice a composition accepts, with its default. Text parts that are missing or blank are not drawn.
export function normalizeCompositionOptions({ text, background, tone = "auto", padding, width, height, align = "left" } = {}) {
  const fill = normalizeBackground(background);
  if (!TONE_CHOICES.includes(tone)) throw new CompositionError(`tone must be auto, dark, or light, received ${tone}`);
  if (!ALIGN_CHOICES.includes(align)) throw new CompositionError(`align must be left or center, received ${align}`);
  optionalPositive(width, "width");
  optionalPositive(height, "height");
  if (height !== undefined && width === undefined) throw new CompositionError("A canvas height needs a canvas width");
  return {
    text: normalizeText(text),
    background: fill,
    tone: tone === "auto" ? automaticTone(backgroundColors(fill)) : tone,
    padding: normalizePadding(padding),
    width,
    height,
    align,
  };
}
