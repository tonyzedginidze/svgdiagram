import React from "react";
import { roundCoordinate } from "../layout/coordinates.js";
import { TextFitError } from "../text/text-fit-error.js";
import { useTheme } from "../themes/theme-context.js";
import { LINE_WIDTHS } from "./lines.js";
import { requireColor, requireMeasured, requireOneOf, requirePosition, requirePositive } from "./prop-checks.js";
import { primitiveClass } from "./svg-ids.js";
import { TextLines } from "./text-lines.jsx";

// Each shape sets how far the bracket reaches from the edge it groups: a curly bracket curls out to a spine at half its
// depth and comes to a point at its full depth; a square bracket runs its spine at its depth, its corners rounded.
const BRACKET_GEOMETRY = Object.freeze({
  curly: Object.freeze({ depth: 12 }),
  square: Object.freeze({ depth: 6, radius: 3 }),
});

export const BRACKET_SHAPES = Object.freeze(Object.keys(BRACKET_GEOMETRY));
// The side of the grouped content the bracket sits on; its point faces away from the content.
export const BRACKET_SIDES = Object.freeze(["left", "right", "top", "bottom"]);
// outside sets the label beyond the bracket's point; inline centers it on a square bracket's spine in a gap cut from it.
export const BRACKET_LABEL_POSITIONS = Object.freeze(["outside", "inline"]);
// The gap before an outside label, the gap either side of an inline one, the straight spine an inline gap leaves on each
// side past the corner (so the cut never eats the bracket down to its corners), and the default label position.
export const BRACKET = Object.freeze({ labelGap: 8, inlineGap: 10, inlineSpine: 16, labelPosition: "outside" });

// Props a caller chooses (position and the measured bracket excluded), as an option schema for generated controls and the
// source of Bracket's defaults. Unset colors follow the theme.
export const BRACKET_PROPS = Object.freeze({
  lineWidth: { type: "number", min: LINE_WIDTHS.hairline, max: LINE_WIDTHS.regular, step: 0.5, label: "Line width", default: LINE_WIDTHS.light },
  lineColor: { type: "color", label: "Line color", optional: true },
  textColor: { type: "color", label: "Text color", optional: true },
});

const horizontal = (side) => side === "top" || side === "bottom";

function getShape(shape) {
  requireOneOf(shape, BRACKET_SHAPES, "Bracket shape");
  return BRACKET_GEOMETRY[shape];
}

// Measures a bracket spanning length along a side of its content, with an optional label block at labelPosition. Like every
// label on a line (Connector, Divider), the label comes wrapped (from wrapLines or wrapEyebrow), since its style is the
// caller's choice. An inline label is one line, since the spine's gap is cut for one. reach is how far the bracket and its
// label extend from the content's edge.
export function measureBracket({ label } = {}, { length, shape, side, labelPosition = BRACKET.labelPosition }) {
  const { depth, radius = 0 } = getShape(shape);
  if (!Number.isFinite(length) || length <= depth * 2) throw new RangeError("Bracket length must be a finite number longer than twice its depth");
  requireOneOf(side, BRACKET_SIDES, "Bracket side");
  requireOneOf(labelPosition, BRACKET_LABEL_POSITIONS, "Bracket labelPosition");
  if (label === undefined) return { length, shape, side, label: null, labelPosition, reach: depth };
  requireMeasured(label, ["lines", "style", "width", "height"], "Bracket label", "wrapLines or wrapEyebrow");
  if (labelPosition === "outside") {
    return { length, shape, side, label, labelPosition, reach: depth + BRACKET.labelGap + (horizontal(side) ? label.height : label.width) };
  }
  if (shape !== "square" || !horizontal(side)) throw new RangeError("An inline bracket label needs a square bracket on the top or bottom");
  if (label.lines.length !== 1) throw new TextFitError(`An inline bracket label must be one line; it wrapped to ${label.lines.length}`);
  const room = length - (radius + BRACKET.inlineSpine + BRACKET.inlineGap) * 2;
  if (label.width > room) throw new TextFitError(`An inline bracket label is ${roundCoordinate(label.width)}px wide; a ${length}px span holds ${roundCoordinate(room)}px`);
  return { length, shape, side, label, labelPosition, reach: depth + label.height / 2 };
}

// The bracket's path in span coordinates: t runs along the span (from an end inset half the stroke, so the line stays
// inside it), d away from the content. gap cuts the spine around the middle.
function bracketSegments({ length, shape, gap }, inset) {
  const { depth, radius } = BRACKET_GEOMETRY[shape];
  const [start, end, middle] = [inset, length - inset, length / 2];
  if (shape === "curly") {
    const half = depth / 2;
    const curl = Math.min(half, (end - start) / 4);
    return [
      ["M", start, 0], ["Q", start, half, start + curl, half], ["L", middle - curl, half], ["Q", middle, half, middle, depth],
      ["Q", middle, half, middle + curl, half], ["L", end - curl, half], ["Q", end, half, end, 0],
    ];
  }
  const spine = gap ? [["L", middle - gap, depth], ["M", middle + gap, depth]] : [];
  return [
    ["M", start, 0], ["L", start, depth - radius], ["Q", start, depth, start + radius, depth], ...spine,
    ["L", end - radius, depth], ["Q", end, depth, end, depth - radius], ["L", end, 0],
  ];
}

// Maps span coordinates to the canvas for a bracket whose span starts at x, y on the content's edge.
function toCanvas(side, x, y) {
  return {
    top: (t, d) => [x + t, y - d],
    bottom: (t, d) => [x + t, y + d],
    left: (t, d) => [x - d, y + t],
    right: (t, d) => [x + d, y + t],
  }[side];
}

function bracketPath(bracket, x, y, inset) {
  const map = toCanvas(bracket.side, x, y);
  return bracketSegments(bracket, inset).map(([command, ...values]) => {
    const coordinates = [];
    for (let index = 0; index < values.length; index += 2) coordinates.push(map(values[index], values[index + 1]).map(roundCoordinate).join(" "));
    return `${command}${coordinates.join(" ")}`;
  }).join("");
}

// A bracket from measureBracket, lineWidth thick in lineColor, its span starting at x, y on the content's edge and running right (top, bottom)
// or down (left, right): rounded ends at the edge, and the label in textColor beyond the point or in the spine's gap.
// Unset, the bracket takes the theme's structure-line color and the label its muted text color, and lineWidth BRACKET_PROPS'.
export function Bracket({ bracket, x, y, lineColor, lineWidth = BRACKET_PROPS.lineWidth.default, textColor }) {
  const { colors } = useTheme();
  lineColor ??= colors.line;
  textColor ??= colors.muted;
  ({ x, y } = requirePosition({ x, y }, "Bracket"));
  requirePositive(lineWidth, "Bracket lineWidth");
  requireColor(lineColor, "Bracket lineColor");
  requireColor(textColor, "Bracket textColor");
  requireMeasured(bracket, ["length", "shape", "side", "labelPosition", "reach"], "Bracket bracket", "measureBracket");
  const { side, length, label, labelPosition } = bracket;
  const { depth } = getShape(bracket.shape);
  const inline = label && labelPosition === "inline";
  const gap = inline ? label.width / 2 + BRACKET.inlineGap : 0;
  const d = bracketPath({ ...bracket, gap }, x, y, lineWidth / 2);
  const middle = roundCoordinate(horizontal(side) ? x + length / 2 : y + length / 2);
  const reach = inline ? depth : depth + BRACKET.labelGap;
  const text = !label ? null
    : side === "top" ? { x: middle, y: y - reach - (inline ? label.height / 2 : label.height), anchor: "middle" }
      : side === "bottom" ? { x: middle, y: y + reach - (inline ? label.height / 2 : 0), anchor: "middle" }
        : { x: side === "left" ? x - reach : x + reach, y: middle - label.height / 2, anchor: side === "left" ? "end" : "start" };
  return (
    <g className={primitiveClass("bracket", [bracket.shape, side, labelPosition !== BRACKET.labelPosition && label && labelPosition])}>
      <path d={d} fill="none" stroke={lineColor} strokeWidth={lineWidth} strokeLinecap="round" strokeLinejoin="round" />
      {text ? <TextLines textLines={label} x={roundCoordinate(text.x)} y={roundCoordinate(text.y)} anchor={text.anchor} textColor={textColor} /> : null}
    </g>
  );
}

