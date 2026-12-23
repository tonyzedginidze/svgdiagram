import { resolveFont } from "./font-families.js";
import { drawableText } from "../text/drawable-text.js";
import { TRACKED_TEXT_OFF_FEATURES, fontRuns, loadLayoutFonts } from "./layout-fonts.js";

const graphemeSegmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const TRACKED_FEATURES = Object.fromEntries(TRACKED_TEXT_OFF_FEATURES.map((tag) => [tag, false]));

export async function createMeasureText(fontId = "inter") {
  const { cssName } = resolveFont(fontId);
  const fonts = await loadLayoutFonts(fontId);

  return function measureBoundText(text, { size, weight, letterSpacing = 0 }, language) {
    const subsetFaces = fonts.get(weight);

    if (!subsetFaces) throw new RangeError(`Unsupported ${cssName} font weight: ${weight}`);
    if (typeof text !== "string") throw new TypeError("Text must be a string");
    if (!Number.isFinite(size) || size <= 0) throw new RangeError("Font size must be a positive finite number");
    if (!Number.isFinite(letterSpacing)) throw new RangeError("Letter spacing must be a finite number");

    const features = letterSpacing === 0 ? undefined : TRACKED_FEATURES;
    const normalized = drawableText(text).replace(/\r\n?|\n|\t/g, " ");
    const advanceWidth = fontRuns(normalized, subsetFaces, cssName, language)
      .reduce((width, { face: { font }, text: run }) => width + font.layout(run, features).advanceWidth * size / font.unitsPerEm, 0);
    const graphemeCount = [...graphemeSegmenter.segment(normalized)].length;
    return advanceWidth + graphemeCount * letterSpacing;
  };
}
