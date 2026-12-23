import React from "react";
import { PAINT_VARIANTS, accentPaint, textOn } from "../color/palette.js";
import { evenCeil, roundCoordinate } from "../layout/coordinates.js";
import { roundedCorner, roundedPolygonPath } from "../layout/polygon.js";
import { wrapLines } from "../text/text-blocks.js";
import { wrappingWords } from "../text/line-breaks.js";
import { TextFitError } from "../text/text-fit-error.js";
import { TYPE_SCALE } from "../text/type-scale.js";
import { useTheme } from "../themes/theme-context.js";
import { ContactShadow, DEPTHS, DepthEdges, FINISHES, FinishOverlay, layerPaint, resolveMaterial, surfaceContrast } from "./finish.jsx";
import { LINE_WIDTHS } from "./lines.js";
import { requireBoolean, requireHexColors, requireMeasured, requireOneOf, requireOpacity, requirePosition, requirePositive, requireText } from "./prop-checks.js";
import { primitiveClass } from "./svg-ids.js";
import { TextLines } from "./text-lines.jsx";

// Flowchart node shapes: a decision diamond, a preparation hexagon, an input/output parallelogram, a database cylinder,
// a start/end stadium, and a document with a wavy bottom.
export const FLOW_SHAPES = Object.freeze(["diamond", "hexagon", "parallelogram", "cylinder", "stadium", "document"]);
// The rounding of a node's corners.
export const FLOW_SHAPE = Object.freeze({ radius: 6, borderWidth: LINE_WIDTHS.light, borderOpacity: 1 });

// Props a caller chooses (position and the measured shape excluded), as an option schema for generated controls and the
// source of FlowShape's defaults. An unset color is the theme's accent.
export const FLOW_SHAPE_PROPS = Object.freeze({
  color: { type: "color", label: "Color", optional: true },
  variant: { type: "choice", choices: PAINT_VARIANTS, label: "Variant", default: "outline" },
  border: { type: "boolean", label: "Border", default: true },
  finish: { type: "choice", choices: FINISHES, label: "Finish", optional: true },
  depth: { type: "choice", choices: DEPTHS, label: "Depth", optional: true },
  borderWidth: { type: "number", min: LINE_WIDTHS.hairline, max: LINE_WIDTHS.regular, step: 0.5, label: "Border width", optional: true },
  borderOpacity: { type: "number", min: 0.1, max: 1, step: 0.05, label: "Border opacity", optional: true },
});

// The label wraps to whichever width gives the smallest shape, every extra line counting as linePenalty more area so
// short labels stay on one line.
const FIT = Object.freeze({ wrapWidths: Object.freeze([72, 88, 104, 120, 136, 152]), maxLines: 3, linePenalty: 0.2 });

// Diamonds are aspect times as wide as tall. A hexagon's side points and a parallelogram's skew reach slant times the
// height in from the box; a cylinder's cap is cap times its width deep; a document's bottom waves wave pixels either way.
const FLOW_SHAPE_GEOMETRY = Object.freeze({
  diamond: Object.freeze({ aspect: 1.8, padding: 8 }),
  hexagon: Object.freeze({ slant: 0.4, paddingX: 10, paddingY: 10 }),
  parallelogram: Object.freeze({ slant: 0.3, paddingX: 10, paddingY: 10 }),
  cylinder: Object.freeze({ cap: 0.08, paddingX: 14, paddingY: 8 }),
  stadium: Object.freeze({ paddingX: 12, paddingY: 10 }),
  document: Object.freeze({ wave: 5, paddingX: 14, paddingY: 10 }),
});

const cylinderCap = (width) => roundCoordinate(width * FLOW_SHAPE_GEOMETRY.cylinder.cap);

// Each shape's size around a text box (w, h) so the box clears its edges by the padding, and textOffset, how far the
// text's center sits below the shape's center.
const SIZES = Object.freeze({
  // The box fits a diamond of half-width a and half-height b when w / 2a + h / 2b <= 1.
  diamond({ width: w, height: h }) {
    const { aspect, padding } = FLOW_SHAPE_GEOMETRY.diamond;
    const halfHeight = w / (2 * aspect) + h / 2 + padding;
    return { width: evenCeil(halfHeight * 2 * aspect), height: evenCeil(halfHeight * 2), textOffset: 0 };
  },
  // A side slants in by slant * height over half the height, so at the box's top and bottom it is slant * h in.
  hexagon({ width: w, height: h }) {
    const { slant, paddingX, paddingY } = FLOW_SHAPE_GEOMETRY.hexagon;
    return { width: evenCeil(w + 2 * (paddingX + slant * h)), height: evenCeil(h + 2 * paddingY), textOffset: 0 };
  },
  // A skewed side is skew * (1/2 + h / 2H) in at the box's top or bottom corner.
  parallelogram({ width: w, height: h }) {
    const { slant, paddingX, paddingY } = FLOW_SHAPE_GEOMETRY.parallelogram;
    const height = evenCeil(h + 2 * paddingY);
    return { width: evenCeil(w + 2 * paddingX + slant * (height + h)), height, textOffset: 0 };
  },
  // The text sits in the body between the top cap's front edge and the bottom arc's ends.
  cylinder({ width: w, height: h }) {
    const { paddingX, paddingY } = FLOW_SHAPE_GEOMETRY.cylinder;
    const width = evenCeil(w + 2 * paddingX);
    const cap = cylinderCap(width);
    return { width, height: evenCeil(h + 2 * paddingY + 3 * cap), textOffset: roundCoordinate(cap / 2) };
  },
  // The box's corners clear the end arcs by paddingX: an arc of radius r is r - sqrt(r² - (h/2)²) in at the box's edge.
  stadium({ width: w, height: h }) {
    const { paddingX, paddingY } = FLOW_SHAPE_GEOMETRY.stadium;
    const height = evenCeil(h + 2 * paddingY);
    const radius = height / 2;
    const width = evenCeil(w + 2 * (paddingX + radius - Math.sqrt(radius ** 2 - (h / 2) ** 2)));
    return { width: Math.max(width, height), height, textOffset: 0 };
  },
  // The text sits above the wave's highest point.
  document({ width: w, height: h }) {
    const { wave, paddingX, paddingY } = FLOW_SHAPE_GEOMETRY.document;
    return { width: evenCeil(w + 2 * paddingX), height: evenCeil(h + 2 * paddingY + 2 * wave), textOffset: -wave };
  },
});

// Wraps a node's label in style (bold body text, compact enough for a three-line diamond) between words, at whichever
// of FIT's widths, scaled to maxWidth, gives the smallest shape in at most FIT.maxLines lines, and sizes the shape around it; a word wider
// than the widest wrap, or a label that needs more lines, throws. Returns the shape, the wrapped text, the shape's even
// width and height, and textOffset, how far below the shape's center the text centers. wordCap can widen a node
// for one long word, keeping that word whole; the default retains the widest preset wrap.
export function measureFlowShape(label, { shape, style = TYPE_SCALE.bodyStrong, maxWidth = FIT.wrapWidths.at(-1), wordCap = maxWidth, measureText }) {
  requireOneOf(shape, FLOW_SHAPES, "FlowShape shape");
  label = requireText(label, "FlowShape label");
  requirePositive(maxWidth, "FlowShape maxWidth");
  requirePositive(wordCap, "FlowShape wordCap");
  if (wordCap < maxWidth) throw new RangeError(`FlowShape wordCap must be at least maxWidth, ${maxWidth}px`);
  const widest = wordCap;
  const words = wrappingWords(label).map((word) => ({ word, width: measureText(word, style) }));
  const longest = words.reduce((best, word) => (word.width > best.width ? word : best));
  if (longest.width > widest) throw new TextFitError(`FlowShape label word "${longest.word}" is ${roundCoordinate(longest.width)}px wide; a node wraps at most ${widest}px`);
  const widths = longest.width > maxWidth ? [longest.width] : FIT.wrapWidths.map((width) => width / FIT.wrapWidths.at(-1) * maxWidth);
  const fitting = widths.filter((maxWidth) => maxWidth >= longest.width && maxWidth <= widest).map((maxWidth) => {
    const text = wrapLines(label, { style, maxWidth, measureText });
    return { shape, text, ...SIZES[shape](text) };
  }).filter((fit) => fit.text.lines.length <= FIT.maxLines);
  if (!fitting.length) throw new TextFitError(`FlowShape label must fit in ${FIT.maxLines} lines of at most ${widest}px`);
  const cost = (fit) => fit.width * fit.height * (1 + FIT.linePenalty * (fit.text.lines.length - 1));
  return fitting.reduce((best, fit) => (cost(fit) < cost(best) ? fit : best));
}

const point = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;

// Each shape's outline centered on x, y with half-width a and half-height b, and a cylinder's cap rim.
const OUTLINES = Object.freeze({
  diamond: ({ x, y, a, b }) => roundedPolygonPath([[x, y - b], [x + a, y], [x, y + b], [x - a, y]], FLOW_SHAPE.radius),
  hexagon({ x, y, a, b }) {
    const inset = roundCoordinate(b * 2 * FLOW_SHAPE_GEOMETRY.hexagon.slant);
    if (inset >= a) throw new RangeError("Hexagon is too narrow for its height");
    return roundedPolygonPath([[x - a, y], [x - a + inset, y - b], [x + a - inset, y - b], [x + a, y], [x + a - inset, y + b], [x - a + inset, y + b]], FLOW_SHAPE.radius);
  },
  parallelogram({ x, y, a, b }) {
    const skew = roundCoordinate(b * 2 * FLOW_SHAPE_GEOMETRY.parallelogram.slant);
    if (skew >= a) throw new RangeError("Parallelogram is too narrow for its height");
    return roundedPolygonPath([[x - a + skew, y - b], [x + a, y - b], [x + a - skew, y + b], [x - a, y + b]], FLOW_SHAPE.radius);
  },
  cylinder({ x, y, a, b }) {
    const cap = cylinderCap(a * 2);
    if (cap >= b) throw new RangeError("Cylinder is too short for its width");
    const [left, right, capY, baseY] = [x - a, x + a, y - b + cap, y + b - cap].map(roundCoordinate);
    return {
      outline: `M${left} ${capY}A${a} ${cap} 0 0 1 ${right} ${capY}V${baseY}A${a} ${cap} 0 0 1 ${left} ${baseY}Z`,
      rim: `M${left} ${capY}A${a} ${cap} 0 0 0 ${right} ${capY}`,
    };
  },
  stadium({ x, y, a, b }) {
    if (a < b) throw new RangeError("Stadium must be at least as wide as it is tall");
    const [left, right, top, bottom] = [x - a + b, x + a - b, y - b, y + b].map(roundCoordinate);
    return `M${left} ${top}H${right}A${b} ${b} 0 0 1 ${right} ${bottom}H${left}A${b} ${b} 0 0 1 ${left} ${top}Z`;
  },
  // The bottom is two cubics that leave and meet the sides level, rising wave on the right half and dipping wave on the
  // left: a cubic whose third control sits 9/4 wave off its line peaks at wave. Every corner is square before rounding.
  document({ x, y, a, b }) {
    const { wave } = FLOW_SHAPE_GEOMETRY.document;
    if (wave >= b) throw new RangeError("Document is too short for its wave");
    const line = y + b - wave;
    const [pull, reach] = [(wave * 9) / 4, a / 3];
    const [topLeft, topRight, bottomRight, bottomLeft] = [[x - a, y - b], [x + a, y - b], [x + a, line], [x - a, line]];
    const corners = [
      roundedCorner(topLeft, bottomLeft, topRight, FLOW_SHAPE.radius),
      roundedCorner(topRight, topLeft, bottomRight, FLOW_SHAPE.radius),
      roundedCorner(bottomRight, topRight, bottomLeft, FLOW_SHAPE.radius),
      roundedCorner(bottomLeft, bottomRight, topLeft, FLOW_SHAPE.radius),
    ];
    const [tl, tr, br, bl] = corners.map(({ point: at, enter, leave }) => ({ at: at.join(" "), enter: enter.join(" "), leave: leave.join(" ") }));
    const rise = `C${point(x + a - reach, line)} ${point(x + reach, line - pull)} ${point(x, line)}`;
    const dip = `C${point(x - reach, line + pull)} ${point(x - a + reach, line)} ${bl.enter}`;
    return `M${tl.leave}L${tr.enter}Q${tr.at} ${tr.leave}L${br.enter}Q${br.at} ${br.leave}${rise}${dip}Q${bl.at} ${bl.leave}L${tl.enter}Q${tl.at} ${tl.leave}Z`;
  },
});

// A flowchart node from measureFlowShape with its top-left corner at x, y, softly rounded corners, and its label centered
// inside, painted in color (the theme's accent by default) per variant (PAINT_VARIANTS): an outline on the theme's surface, a
// tint, or solid. border=false omits the outline and rejects explicit borderWidth/borderOpacity. Material follows
// the theme unless finish/depth is given. Unset, every prop with a default takes FLOW_SHAPE_PROPS'.
export function FlowShape({
  flowShape, x, y, color, variant = FLOW_SHAPE_PROPS.variant.default, border = FLOW_SHAPE_PROPS.border.default, borderWidth, borderOpacity, finish, depth,
}) {
  const theme = useTheme();
  color ??= theme.colors.accent;
  if (!border && (borderWidth !== undefined || borderOpacity !== undefined)) throw new TypeError("FlowShape borderWidth and borderOpacity need a border");
  borderWidth ??= FLOW_SHAPE.borderWidth;
  borderOpacity ??= FLOW_SHAPE.borderOpacity;
  requireBoolean(border, "FlowShape border");
  requireMeasured(flowShape, ["shape", "text", "width", "height", "textOffset"], "FlowShape flowShape", "measureFlowShape");
  const { shape, text, width, height, textOffset } = flowShape;
  requireOneOf(shape, FLOW_SHAPES, "FlowShape shape");
  requireOneOf(variant, PAINT_VARIANTS, "FlowShape variant");
  ({ x, y } = requirePosition({ x, y }, "FlowShape"));
  requirePositive(borderWidth, "FlowShape borderWidth");
  requireOpacity(borderOpacity, "FlowShape borderOpacity");
  requireHexColors([color], "FlowShape color");
  const { fill, border: edgeColor, text: baseText } = accentPaint(color, variant, theme);
  ({ finish, depth } = resolveMaterial({ theme, finish, depth, solid: fill, colors: [fill, edgeColor, baseText], what: "FlowShape" }));
  const textColor = surfaceContrast(baseText, fill, finish, theme.colors.strong) >= 4.5 ? baseText : textOn(fill);
  const [cx, cy] = [x + width / 2, y + height / 2];
  const shapeAt = (drop, inset = 0) => OUTLINES[shape]({ x: cx, y: cy + drop, a: width / 2 - inset, b: height / 2 - inset });
  const outerAt = (drop) => { const outline = shapeAt(drop); return outline.outline || outline; };
  const outline = shapeAt(0);
  const surface = outerAt(0);
  const inset = shapeAt(0, (border ? borderWidth : 0) + 0.5);
  const paint = border ? { stroke: edgeColor, strokeOpacity: borderOpacity, strokeWidth: borderWidth } : {};
  const layer = layerPaint(finish, "surface", fill, theme.colors.strong);
  return (
    <g className={primitiveClass("flow-shape", [shape, variant !== FLOW_SHAPE_PROPS.variant.default && variant, !border && "bare", finish !== "flat" && `finish-${finish}`, depth !== "flat" && `depth-${depth}`])}>
      {layer.gradient ? <defs>{layer.gradient}</defs> : null}
      <ContactShadow depth={depth} finish={finish} box={{ x, y, width, height }} outerAt={outerAt} />
      <path d={surface} {...layer.paint} {...paint} />
      <FinishOverlay fill={fill} finish={finish} surface={surface} edge={inset.outline || inset} />
      <DepthEdges depth={depth} clipKey={["flow-shape", shape, x, y, width, height]} shapeAt={outerAt} />
      {shape === "cylinder" && border ? <path d={outline.rim} fill="none" {...paint} /> : null}
      <TextLines textLines={text} x={roundCoordinate(cx)} y={roundCoordinate(cy + textOffset - text.height / 2)} anchor="middle" textColor={textColor} />
    </g>
  );
}
