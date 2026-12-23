import { create as createFont } from "fontkit";
import subsetFont from "subset-font";
import { FONT_SUBSETS, resolveFont } from "./font-families.js";
import { FONT_FACE_WEIGHTS, loadFontFaces } from "./font-registry.js";
import { fontStyles } from "./font-styles.js";
import { cjkSubsets } from "./cjk-fonts.js";

const [PRIMARY_SUBSET] = FONT_SUBSETS;
const SUBSET_CACHE_SIZE = 256;

// Returns cssFor(markup): the embedded @font-face CSS for the faces the markup's text needs, each cut down to the glyphs
// that text draws (with its kerning and contextual forms kept, so it lays out as measureText measured it). A diagram in
// plain Latin carries no latin-ext or CJK faces. The primary face wins overlapping Latin ranges. Regional glyphs
// have disjoint unicode ranges and are pinned to exactly the same weights as their Latin counterparts.
export async function createFontCss(fontId = "inter") {
  const { cssName } = resolveFont(fontId);
  const faces = (await loadFontFaces(fontId, FONT_FACE_WEIGHTS))
    .sort((a, b) => Number(a.subset === PRIMARY_SUBSET.id) - Number(b.subset === PRIMARY_SUBSET.id))
    .map((face) => ({ ...face, font: createFont(face.bytes) }));
  const subsets = new Map();

  // Recent cuts, by face and characters, so re-rendering the same content in another theme does not cut it again.
  function subsetFace({ weight, subset, bytes, variable }, characters) {
    const key = `${subset}-${weight}-${characters}`;
    if (subsets.has(key)) {
      const cut = subsets.get(key);
      subsets.delete(key);
      subsets.set(key, cut);
      return cut;
    }
    const cut = subsetFont(bytes, characters, { targetFormat: "woff2", ...(variable && { variationAxes: { wght: weight } }) });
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

  return fontStyles(fontId, faces, async (face, characters) => {
    const bytes = await subsetFace(face, face.characters ? characters : cutCharacters(face, characters));
    return bytes.toString("base64");
  }, cjkSubsets);
}
