import { createFontCss } from "./font-css.js";
import { resolveFont } from "./font-families.js";
import { createGlyphContours } from "./glyph-contours.js";
import { createMeasureText } from "./text-measure.js";

const loadedFonts = new Map();

// One bundled font as everything rendering needs: its CSS family name, cssFor(markup) giving the embedded @font-face CSS
// for the glyphs that markup draws, and a measureText and glyphContours bound to the same faces. Each font is read once
// per process. Text outlining (HarfBuzz + fontverter) loads separately through loadOutlineText only when outlining.
export function loadFont(fontId = "inter") {
  const { id, cssName } = resolveFont(fontId);
  if (!loadedFonts.has(id)) {
    const loading = Promise.all([createFontCss(id), createMeasureText(id), createGlyphContours(id)])
      .then(([cssFor, measureText, glyphContours]) => Object.freeze({ id, cssName, cssFor, measureText, glyphContours }))
      .catch((error) => {
        loadedFonts.delete(id);
        throw error;
      });
    loadedFonts.set(id, loading);
  }
  return loadedFonts.get(id);
}
