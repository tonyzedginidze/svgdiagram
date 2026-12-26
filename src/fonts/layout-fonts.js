import { create as createFont } from "fontkit";
import { FONT_FACE_WEIGHTS, IGNORED_CODE_POINTS, cjkLayoutFace, loadLayoutFaces } from "./font-registry.js";
import { CJK_CHARACTER, cjkRegion } from "./font-families.js";

// Every weight of a bundled font parsed for layout: by weight, its subset faces in subset order, each with its file.
export async function loadLayoutFonts(fontId) {
  const fonts = new Map();
  for (const { weight, bytes } of await loadLayoutFaces(fontId, FONT_FACE_WEIGHTS)) fonts.set(weight, [...(fonts.get(weight) ?? []), { font: createFont(bytes), bytes, weight }]);
  return fonts;
}

// The OpenType features tracked text turns off, as browsers do: letter spacing drops ligatures.
export const TRACKED_TEXT_OFF_FEATURES = Object.freeze(["liga", "clig"]);

const CONTROL_WHITESPACE = new Set([0x09, 0x0a, 0x0d]);

// Splits text into runs that one subset face can lay out, each character going to the first face that has its glyph.
// Each run keeps the UTF-16 offset it starts at in the text.
export function fontRuns(text, subsetFaces, cssName, language) {
  const runs = [];
  let region;
  let offset = 0;
  for (const character of text) {
    const start = offset;
    offset += character.length;
    const rawCodePoint = character.codePointAt(0);
    const drawn = CONTROL_WHITESPACE.has(rawCodePoint) ? " " : character;
    const codePoint = drawn.codePointAt(0);
    const previous = runs.at(-1);
    const face = IGNORED_CODE_POINTS.includes(codePoint) && previous
      ? previous.face
      : CJK_CHARACTER.test(drawn)
        ? cjkLayoutFace(drawn, subsetFaces[0].weight, region ??= cjkRegion(language, text))
        : subsetFaces.find((candidate) => candidate.font.glyphForCodePoint(codePoint).id !== 0);
    if (!face) {
      if (IGNORED_CODE_POINTS.includes(codePoint)) continue;
      throw new RangeError(`Unsupported glyph U+${codePoint.toString(16).toUpperCase().padStart(4, "0")} in ${cssName}. Draw symbols with an Icon or SVG paths instead of text; preserve the wording.`);
    }
    if (previous?.face === face) previous.text += drawn;
    else runs.push({ face, text: drawn, start });
  }
  return runs;
}
