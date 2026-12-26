import { diagramLanguage } from "../library/diagram-languages.js";

// The bundled font families and the script subsets Fontsource splits each face into, as plain data, so a browser page
// can name and load the same faces the engine embeds.
const FONT_FAMILIES = Object.freeze([
  { id: "inter", cssName: "Inter", packageName: "@fontsource/inter", filePrefix: "inter" },
  { id: "source-sans-3", cssName: "Source Sans 3", packageName: "@fontsource/source-sans-3", filePrefix: "source-sans-3" },
  { id: "archivo", cssName: "Archivo", packageName: "@fontsource/archivo", filePrefix: "archivo" },
  { id: "barlow-condensed", cssName: "Barlow Condensed", packageName: "@fontsource/barlow-condensed", filePrefix: "barlow-condensed" },
].map(Object.freeze));

export const FONT_IDS = Object.freeze(FONT_FAMILIES.map((family) => family.id));

// The first two ranges are Fontsource's. The Vietnamese face also contains letters already
// in latin-ext. Add only its additional precomposed vowels, so shared letters keep one face.
export const FONT_SUBSETS = Object.freeze([
  {
    id: "latin",
    unicodeRange: "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
  },
  {
    id: "latin-ext",
    unicodeRange: "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF",
  },
  { id: "vietnamese", unicodeRange: "U+1EA0-1EF1" },
].map(Object.freeze));

// CSS prefers the last applicable face. The primary face wins overlapping
// Latin ranges, but must not synthesize Vietnamese vowels out of combining
// marks when the dedicated face contains their complete glyphs.
const [latin, extended, vietnamese] = FONT_SUBSETS;
export const CSS_FONT_SUBSETS = Object.freeze([extended, latin, vietnamese]);

const SUBSET_RANGES = new Map(FONT_SUBSETS.map(({ id, unicodeRange }) => [id, unicodeRange.split(",").map((range) => {
  const [start, end = start] = range.replace(/^U\+/, "").split("-").map((hex) => Number.parseInt(hex, 16));
  return Object.freeze([start, end]);
})]));

// Whether a subset's declared ranges cover a code point.
export const subsetCovers = (subsetId, codePoint) => SUBSET_RANGES.get(subsetId).some(([start, end]) => codePoint >= start && codePoint <= end);

// The subsets a text needs: always the primary one, plus each other subset that covers a character the primary lacks.
export function fontSubsetsFor(text) {
  const [primary] = FONT_SUBSETS;
  const needed = new Set([primary.id]);
  for (const character of text) {
    const codePoint = character.codePointAt(0);
    if (subsetCovers(primary.id, codePoint) || CJK_CHARACTER.test(character)) continue;
    const subset = FONT_SUBSETS.find(({ id }) => subsetCovers(id, codePoint));
    if (subset) needed.add(subset.id);
  }
  return needed;
}

// A bundled family by id, with the package and file prefix its faces load from.
export function fontFamily(id = "inter") {
  const family = FONT_FAMILIES.find((candidate) => candidate.id === id);
  if (!family) throw new RangeError(`Unsupported font family: ${id}`);
  return family;
}

// A bundled family by the CSS name an SVG embeds it under.
export function fontIdForCssName(cssName) {
  const family = FONT_FAMILIES.find((candidate) => candidate.cssName.toLowerCase() === cssName.toLowerCase());
  if (!family) throw new RangeError(`Unsupported font family: ${cssName}`);
  return family.id;
}

export function resolveFont(id = "inter") {
  const { cssName } = fontFamily(id);
  return { id, cssName };
}

// Han-only labels are ambiguous. A supplied language selects regional forms. Without one,
// kana, Hangul and phonetic annotations identify Japanese, Korean and Taiwanese text.
export function textLanguage(language, text) {
  if (language !== undefined) return diagramLanguage(language);
  if (/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text)) return "ja";
  if (/\p{Script=Hangul}/u.test(text)) return "ko";
  if (/\p{Script=Bopomofo}/u.test(text)) return "zh-Hant";
  if (/\p{Script=Han}/u.test(text)) return "zh-Hans";
}

const REGIONS = Object.freeze({ "zh-Hans": "sc", "zh-Hant": "tc", ja: "jp", ko: "kr" });
export const CJK_FALLBACKS = Object.freeze({
  sc: ["sc", "jp", "tc", "kr"],
  jp: ["jp", "sc", "tc", "kr"],
  tc: ["tc", "sc", "jp", "kr"],
  kr: ["kr", "tc", "sc", "jp"],
});

export function cjkRegion(language, text) {
  return REGIONS[textLanguage(language, text)] ?? "sc";
}

// Include the Bopomofo tone marks, won and đồng missing from some Latin faces, but no
// incidental emoji, invisible Hangul fillers or unrelated scripts bundled in the same slices.
export const CJK_CHARACTER = /[\p{Script=Han}\p{Script=Bopomofo}\u02ca\u02cb\u02d9\u20a9\u20ab\u3000-\u303f\u3041-\u30ff\u3131-\u3163\u3165-\u318e\u31f0-\u31ff\uac00-\ud7a3\uff01-\uff9f\uffa1-\uffdc\uffe0-\uffe6]/u;

export function cjkFontIndex(manifest, makeSlice) {
  const index = new Map();
  for (const [name, ranges] of Object.entries(manifest)) {
    const number = name.match(/^\[(\d+)\]$/)?.[1];
    if (!number) continue;
    const slice = makeSlice(number);
    for (const range of ranges.split(",")) {
      const [from, to = from] = range.slice(2).split("-").map(hex => Number.parseInt(hex, 16));
      for (let point = from; point <= to; point++) index.set(point, slice);
    }
  }
  return index;
}
