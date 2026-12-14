import { create as createFont } from "fontkit";
import subsetFont from "subset-font";
import { FONT_SUBSETS, fontSubsetsFor, resolveFont } from "./font-families.js";
import { EMBEDDED_FONT_WEIGHTS, FONT_FACE_WEIGHTS, loadFontFaces } from "./font-registry.js";

const [PRIMARY_SUBSET] = FONT_SUBSETS;
const SUBSET_CACHE_SIZE = 256;
const UNDRAWN_ELEMENTS = /<(title|desc|style|metadata)\b[^>]*>[\s\S]*?<\/\1>/gi;
const NAMED_ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

// The weights a text needs: the regular and bold ones, plus every other weight its markup sets as an attribute or style.
function weightsFor(markup) {
  const used = [...markup.matchAll(/font-weight(?:\s*=\s*["'](\d+)["']|\s*:\s*(\d+)\b)/g)].map((match) => Number(match[1] ?? match[2]));
  return new Set([...EMBEDDED_FONT_WEIGHTS, ...used]);
}

// Every character the markup draws as text, once each: the content between its tags, entities decoded, leaving out
// elements no font draws (title, desc, style, metadata) and comments. Markup is React's serialization, which escapes
// every "<" and ">" in text and attributes; CDATA would hide characters from this reading, so it is rejected.
function drawnCharacters(markup) {
  if (markup.includes("<![CDATA[")) throw new TypeError("SVG markup with CDATA sections cannot embed subset fonts");
  const text = markup
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(UNDRAWN_ELEMENTS, "")
    .replace(/<[^>]*>/g, "")
    .replace(/&(?:#x([0-9a-f]+)|#(\d+)|([a-z]+));/gi, (entity, hex, decimal, name) => {
      if (name) return NAMED_ENTITIES[name.toLowerCase()] ?? entity;
      return String.fromCodePoint(hex ? Number.parseInt(hex, 16) : Number(decimal));
    });
  return [...new Set(text)].sort().join("");
}

// Returns cssFor(markup): the embedded @font-face CSS for the faces the markup's text needs, each cut down to the glyphs
// that text draws (with its kerning and contextual forms kept, so it lays out as measureText measured it). A diagram in
// plain Latin carries no latin-ext faces, nor weights it does not use. The primary face has no unicode-range and comes
// last, and browsers check the last matching face first, so every character it has renders from it; the others fill in
// what it lacks.
export async function createFontCss(fontId = "inter") {
  const { cssName } = resolveFont(fontId);
  const familyName = fontId === "inter" ? cssName : `'${cssName}'`;
  const faces = (await loadFontFaces(fontId, FONT_FACE_WEIGHTS))
    .sort((a, b) => Number(a.subset === PRIMARY_SUBSET.id) - Number(b.subset === PRIMARY_SUBSET.id))
    .map((face) => ({ ...face, font: createFont(face.bytes) }));
  const familyRule = `svg{font-family:${familyName}, sans-serif}`;
  const subsets = new Map();

  // Recent cuts, by face and characters, so re-rendering the same content in another theme does not cut it again.
  function subsetFace({ weight, subset, bytes }, characters) {
    const key = `${subset}-${weight}-${characters}`;
    if (subsets.has(key)) {
      const cut = subsets.get(key);
      subsets.delete(key);
      subsets.set(key, cut);
      return cut;
    }
    const cut = subsetFont(bytes, characters, { targetFormat: "woff2" });
    cut.catch(() => subsets.delete(key));
    subsets.set(key, cut);
    if (subsets.size > SUBSET_CACHE_SIZE) subsets.delete(subsets.keys().next().value);
    return cut;
  }

  // Browsers reject a font with no outlines, so a face whose cut would draw nothing (no text, only white space, or only
  // letters another face draws) keeps its first outlined glyph.
  const outlined = (font, character) => {
    const glyph = font.glyphForCodePoint(character.codePointAt(0));
    return glyph.id !== 0 && glyph.path.commands.length > 0;
  };
  const anchors = new Map(faces.map((face) => {
    for (let codePoint = 0x21; codePoint <= 0x10ffff; codePoint++) {
      if (outlined(face.font, String.fromCodePoint(codePoint))) return [face, String.fromCodePoint(codePoint)];
    }
    throw new RangeError(`${cssName} ${face.subset} ${face.weight} has no outlined glyph`);
  }));
  const cutCharacters = (face, characters) => [...characters].some((character) => outlined(face.font, character)) ? characters : characters + anchors.get(face);

  return async function cssFor(markup) {
    const characters = drawnCharacters(markup);
    const needed = fontSubsetsFor(characters);
    const weights = weightsFor(markup);
    const rules = await Promise.all(faces.filter(({ subset, weight }) => needed.has(subset) && weights.has(weight)).map(async (face) => {
      const bytes = await subsetFace(face, cutCharacters(face, characters));
      const range = face.subset === PRIMARY_SUBSET.id ? "" : `;unicode-range:${face.unicodeRange}`;
      return `@font-face{font-family:${familyName};src:url(data:font/woff2;base64,${bytes.toString("base64")}) format('woff2');font-style:normal;font-weight:${face.weight}${range}}`;
    }));
    return `${rules.join("")}${familyRule}`;
  };
}
