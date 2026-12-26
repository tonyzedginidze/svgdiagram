import { CSS_FONT_SUBSETS, FONT_SUBSETS, cjkRegion, fontSubsetsFor, resolveFont } from "./font-families.js";
import { EMBEDDED_FONT_WEIGHTS } from "./font-registry.js";
import { drawableText } from "../text/drawable-text.js";

const [PRIMARY_SUBSET] = FONT_SUBSETS;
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
  return [...new Set(drawableText(text))].sort().join("");
}

export function fontStyles(fontId, faces, encode, additionalFaces) {
  const { cssName } = resolveFont(fontId);
  const ordered = CSS_FONT_SUBSETS.flatMap(subset => faces.filter(face => face.subset === subset.id));
  const familyName = fontId === "inter" ? cssName : `'${cssName}'`;
  const familyRule = `svg{font-family:${familyName}, sans-serif}`;
  return async function cssFor(markup, language) {
    const characters = drawnCharacters(markup);
    const needed = fontSubsetsFor(characters);
    const weights = weightsFor(markup);
    const selected = ordered.filter(({ subset, weight }) => needed.has(subset) && weights.has(weight));
    if (additionalFaces) selected.push(...additionalFaces(characters, cjkRegion(language, characters), new Set(selected.map(face => face.weight))));
    const rules = await Promise.all(selected.map(async (face) => {
      const source = await encode(face, face.characters ?? characters);
      const range = face.subset === PRIMARY_SUBSET.id ? "" : `;unicode-range:${face.unicodeRange}`;
      return `@font-face{font-family:${familyName};src:url(data:font/woff2;base64,${source}) format('woff2');font-style:normal;font-weight:${face.weight}${range}}`;
    }));
    return `${rules.join("")}${familyRule}`;
  };
}
