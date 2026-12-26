import { readFileSync } from "node:fs";
import { create as createFont } from "fontkit";
import wawoff2 from "wawoff2";
import decoder from "wawoff2/build/decompress_binding.js";
import { CJK_CHARACTER, CJK_FALLBACKS, cjkFontIndex } from "./font-families.js";

// Like KakuSVG's contribution (github.com/lummmmpy/KakuSVG), select only the regional Noto
// slices the drawing needs. Never use their incidental emoji or unrelated scripts.
const indexes = new Map();
let initializing;

export async function prepareDecoder(sample) {
  if (!decoder.decompress) await (initializing ??= wawoff2.decompress(sample).then(() => {}));
}

function indexFor(region) {
  if (indexes.has(region)) return indexes.get(region);
  const family = `noto-sans-${region}`;
  const base = `@fontsource-variable/${family}`;
  const manifest = JSON.parse(readFileSync(new URL(import.meta.resolve(`${base}/unicode.json`)), "utf8"));
  const index = cjkFontIndex(manifest, (number) => {
    const subset = `${family}-${number}`;
    return { subset, specifier: `${base}/files/${subset}-wght-normal.woff2`, byWeight: new Map() };
  });
  indexes.set(region, index);
  return index;
}

function checkedSlice(point, region) {
  const slice = indexFor(region).get(point);
  if (!slice) return null;
  if (!slice.bytes) {
    slice.bytes = readFileSync(new URL(import.meta.resolve(slice.specifier)));
    slice.coverage = new Set(createFont(slice.bytes).characterSet);
  }
  return slice.coverage.has(point) ? slice : null;
}

export function cjkSlice(character, region) {
  if (!CJK_CHARACTER.test(character)) return null;
  const point = character.codePointAt(0);
  for (const candidate of CJK_FALLBACKS[region]) {
    const slice = checkedSlice(point, candidate);
    if (slice) return slice;
  }
  return null;
}

// Fontkit's getVariation needs a decoded SFNT. Layout is synchronous, so use the same decoder
// initialized by loadLayoutFaces, opening each slice once, then sharing it across all four families.
export function cjkLayoutFace(character, weight, region) {
  const slice = cjkSlice(character, region);
  if (!slice) return null;
  if (!slice.byWeight.has(weight)) {
    if (!slice.variable) {
      slice.sfnt = Buffer.from(decoder.decompress(slice.bytes));
      slice.variable = createFont(slice.sfnt);
    }
    const font = slice.variable.getVariation({ wght: weight });
    slice.byWeight.set(weight, { font, bytes: slice.sfnt, weight, variable: true });
  }
  return slice.byWeight.get(weight);
}

export function cjkSubsets(characters, region, weights) {
  const groups = new Map();
  for (const character of characters) {
    const slice = cjkSlice(character, region);
    if (!slice) {
      if (CJK_CHARACTER.test(character)) throw new RangeError(`Unsupported glyph U+${character.codePointAt(0).toString(16).toUpperCase()} in the bundled CJK fonts`);
      continue;
    }
    if (!groups.has(slice)) groups.set(slice, []);
    groups.get(slice).push(character);
  }
  // Browsers can prefer an exact-weight Latin face over a variable range in the same family
  // and substitute a system font for its missing Han glyphs. Give both scripts exact weights.
  return [...groups].flatMap(([slice, letters]) => {
    const unicodeRange = letters.map(char => `U+${char.codePointAt(0).toString(16).toUpperCase()}`).join(",");
    // All four slices containing an ideographic space also have "!" for a blank cut's required outline.
    const characters = letters.length === 1 && letters[0] === "\u3000" ? "\u3000!" : letters.join("");
    return [...weights].map(weight => ({
      subset: slice.subset, weight, bytes: slice.bytes, characters, unicodeRange, variable: true,
    }));
  });
}
