import polygonClipping from "polygon-clipping";
import { roundCoordinate } from "../layout/coordinates.js";
import { drawableText } from "../text/drawable-text.js";
import { resolveFont } from "./font-families.js";
import { TRACKED_TEXT_OFF_FEATURES, fontRuns, loadLayoutFonts } from "./layout-fonts.js";

const TRACKED_FEATURES = Object.fromEntries(TRACKED_TEXT_OFF_FEATURES.map((tag) => [tag, false]));
// Curves are cut into straight segments about this many pixels long, and never more finely than this many per curve.
const CURVE_STEP = 3;
const CURVE_SEGMENTS_MAX = 24;

const signedArea = (ring) => ring.reduce((sum, [x, y], index) => {
  const [nextX, nextY] = ring[(index + 1) % ring.length];
  return sum + x * nextY - nextX * y;
}, 0) / 2;

const distance = ([ax, ay], [bx, by]) => Math.hypot(bx - ax, by - ay);

function curvePoints(from, controls, to) {
  const hull = [from, ...controls, to];
  const length = hull.slice(1).reduce((sum, point, index) => sum + distance(hull[index], point), 0);
  const segments = Math.min(CURVE_SEGMENTS_MAX, Math.max(2, Math.ceil(length / CURVE_STEP)));
  return Array.from({ length: segments }, (_, index) => {
    const t = (index + 1) / segments, s = 1 - t;
    const weights = controls.length === 1 ? [s * s, 2 * s * t, t * t] : [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
    return [0, 1].map((axis) => hull.reduce((sum, point, index) => sum + point[axis] * weights[index], 0));
  });
}

// A glyph's contours flattened to rings of page points: font units scaled to size, y turned to run down the page.
function glyphRings(glyph, scale, penX) {
  const rings = [];
  let ring = [];
  const at = (x, y) => [penX + x * scale, -y * scale];
  const close = () => {
    if (ring.length >= 3) rings.push(ring);
    ring = [];
  };
  for (const { command, args } of glyph.path.commands) {
    if (command === "moveTo") {
      close();
      ring.push(at(...args));
    } else if (command === "lineTo") ring.push(at(...args));
    else if (command === "quadraticCurveTo") ring.push(...curvePoints(ring.at(-1), [at(args[0], args[1])], at(args[2], args[3])));
    else if (command === "bezierCurveTo") ring.push(...curvePoints(ring.at(-1), [at(args[0], args[1]), at(args[2], args[3])], at(args[4], args[5])));
    else if (command === "closePath") close();
  }
  close();
  return rings.map((points) => points.filter((point, index) => distance(point, points[(index + 1) % points.length]) > 0.01));
}

// The filled regions a glyph's contours enclose under the nonzero rule, as polygons of [outer, ...holes] rings. Contours
// wound like the largest add area and the others cut it away, applied from the largest down so a counter's island is
// restored after its counter: overlapping contours merge and nested ones keep their holes.
function filledParts(rings) {
  const contours = rings.filter((ring) => ring.length >= 3 && Math.abs(signedArea(ring)) > 0.01)
    .sort((a, b) => Math.abs(signedArea(b)) - Math.abs(signedArea(a)));
  if (!contours.length) return [];
  const filling = Math.sign(signedArea(contours[0]));
  const parts = contours.reduce((shape, ring) => Math.sign(signedArea(ring)) === filling
    ? polygonClipping.union(shape, [ring])
    : polygonClipping.difference(shape, [ring]), []);
  return parts.map((polygon) => polygon.map((ring) => ring.slice(0, -1).map((point) => point.map(roundCoordinate))));
}

// Returns glyphContours(text, style): the filled outlines of text laid out in the same faces and features as
// measureText, from x = 0 along the baseline at y = 0, y running down the page. width is measureText's; each glyph
// gives the text it draws, its pen x and advance, and its parts as polygons of [outer, ...holes] rings, so a design can
// fill, extrude or project a letter as geometry.
export async function createGlyphContours(fontId = "inter") {
  const { cssName } = resolveFont(fontId);
  const fonts = await loadLayoutFonts(fontId);

  return function glyphContours(text, { size, weight, letterSpacing = 0 }, language) {
    const subsetFaces = fonts.get(weight);
    if (!subsetFaces) throw new RangeError(`Unsupported ${cssName} font weight: ${weight}`);
    if (typeof text !== "string") throw new TypeError("Text must be a string");
    if (!Number.isFinite(size) || size <= 0) throw new RangeError("Font size must be a positive finite number");
    if (!Number.isFinite(letterSpacing)) throw new RangeError("Letter spacing must be a finite number");

    const features = letterSpacing === 0 ? undefined : TRACKED_FEATURES;
    const glyphs = [];
    let pen = 0;
    for (const { face: { font }, text: run } of fontRuns(drawableText(text), subsetFaces, cssName, language)) {
      const scale = size / font.unitsPerEm, layout = font.layout(run, features);
      layout.glyphs.forEach((glyph, index) => {
        const { xAdvance, xOffset } = layout.positions[index];
        const x = pen;
        glyphs.push({
          text: String.fromCodePoint(...glyph.codePoints),
          x: roundCoordinate(x),
          advance: roundCoordinate(xAdvance * scale + letterSpacing),
          parts: filledParts(glyphRings(glyph, scale, x + xOffset * scale)),
        });
        pen += xAdvance * scale + letterSpacing;
      });
    }
    return { width: pen, glyphs };
  };
}
