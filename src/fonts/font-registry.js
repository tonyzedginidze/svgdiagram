import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { create as createFont } from "fontkit";
import { cjkSlice, prepareDecoder } from "./cjk-fonts.js";
export { cjkLayoutFace } from "./cjk-fonts.js";
import { FONT_WEIGHTS } from "../text/type-scale.js";
import { FONT_IDS, FONT_SUBSETS, fontFamily, fontSubsetsFor, subsetCovers } from "./font-families.js";

// Every normal weight each bundled font ships (Source Sans 3 starts at 200), so a diagram keeps its weights in any font.
// The regular and bold weights are always embedded; the others only when a diagram uses them.
export const FONT_FACE_WEIGHTS = Object.freeze([200, 300, 400, 500, 600, 700, 800, 900]);
export const EMBEDDED_FONT_WEIGHTS = Object.freeze(Object.values(FONT_WEIGHTS));

export const IGNORED_CODE_POINTS = Object.freeze([0x200d, 0xfe0e, 0xfe0f]);
const commonCoverage = new Map();
let coverageFaces;

function bundledCoverage() {
  if (coverageFaces) return coverageFaces;
  coverageFaces = FONT_IDS.flatMap((id) => FONT_FACE_WEIGHTS.map((weight) => {
    const family = fontFamily(id);
    return new Map(FONT_SUBSETS.map(({ id: subset }) => {
      const url = import.meta.resolve(`${family.packageName}/files/${family.filePrefix}-${subset}-${weight}-normal.woff2`);
      const font = createFont(readFileSync(fileURLToPath(url)));
      return [subset, new Set(font.characterSet)];
    }));
  }));
  return coverageFaces;
}

// Stable content must render in every selectable font and weight. A declared subset range is only an eligibility range,
// not evidence that the installed face contains the glyph; use the faces actually embedded for this character.
export function unsupportedCharacter(text) {
  return firstUnsupported(text, true);
}

export function unsupportedLatinCharacter(text) {
  return firstUnsupported(text, false);
}

function firstUnsupported(text, allowCjk) {
  for (const character of text) {
    const codePoint = character.codePointAt(0);
    if (IGNORED_CODE_POINTS.includes(codePoint)) continue;
    if (character === "\n" || character === "\r" || character === "\t") continue;
    if (!FONT_SUBSETS.some(({ id }) => subsetCovers(id, codePoint))) {
      if (allowCjk && cjkSlice(character, "sc")) continue;
      return character;
    }
    if (!commonCoverage.has(codePoint)) {
      const subsets = fontSubsetsFor(character);
      commonCoverage.set(codePoint, bundledCoverage().every((face) => [...subsets].some((subset) => face.get(subset).has(codePoint))));
    }
    if (!commonCoverage.get(codePoint)) return character;
  }
  return null;
}

export async function loadLayoutFaces(id, weights) {
  const faces = await loadFontFaces(id, weights);
  await prepareDecoder(faces[0].bytes);
  return faces;
}

export async function loadFontFaces(id = "inter", weights = Object.values(FONT_WEIGHTS)) {
  const font = fontFamily(id);
  if (weights.some(weight => !FONT_FACE_WEIGHTS.includes(weight))) throw new RangeError("Unsupported font weight");
  return Promise.all(FONT_SUBSETS.flatMap((subset) => weights.map(async (weight) => {
    const fontUrl = import.meta.resolve(`${font.packageName}/files/${font.filePrefix}-${subset.id}-${weight}-normal.woff2`);
    const bytes = await readFile(fileURLToPath(fontUrl));
    return {
      weight,
      subset: subset.id,
      unicodeRange: subset.unicodeRange,
      bytes,
      hash: createHash("sha256").update(bytes).digest("hex"),
    };
  })));
}
