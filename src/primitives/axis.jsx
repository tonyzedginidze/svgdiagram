import React from "react";
import { roundCoordinate } from "../layout/coordinates.js";
import { uppercaseText } from "../text/drawable-text.js";
import { wrapEyebrow, wrapLines } from "../text/text-blocks.js";
import { wrappingWords } from "../text/line-breaks.js";
import { TextFitError } from "../text/text-fit-error.js";
import { TYPE_SCALE } from "../text/type-scale.js";
import { useTheme } from "../themes/theme-context.js";
import { Connector, connectorHead } from "./connector.jsx";
import { LINE_WIDTHS } from "./lines.js";
import { requireColor, requireMeasured, requireOneOf, requirePosition, requirePositive, requireText, requireWholeNumber } from "./prop-checks.js";
import { primitiveClass } from "./svg-ids.js";
import { TextLines } from "./text-lines.jsx";

// An axis runs along one edge of a plot: a line offset from the edge, with a head at its high end by default, and beyond
// it the axis name (a small uppercase eyebrow, on one line) in the middle, with the low end's label at the start and the
// high end's label at the end when the axis has them. Ticks hang from a plain line toward the labels, from 2 to maxTicks
// of them at least minTickGap apart, the end ticks flush with the line's ends.
export const AXIS = Object.freeze({ offset: 14, labelGap: 8, endShare: 0.3, nameGap: 16, tick: 5, minTickGap: 8, maxTicks: 11 });
// The plot edge the axis runs along. bottom and top run right from the start; left and right run up from it.
export const AXIS_SIDES = Object.freeze(["bottom", "top", "left", "right"]);

// Props a caller chooses (position, side, and the measured axis excluded), as an option schema for generated controls and
// the source of Axis's defaults. head and startHead also take { length, halfWidth } in code; ticks needs both off. An
// unset lineColor or textColor follows the theme.
export const AXIS_PROPS = Object.freeze({
  head: { type: "boolean", label: "Head", default: true },
  startHead: { type: "boolean", label: "Start head", default: false },
  ticks: { type: "number", min: 2, max: AXIS.maxTicks, step: 1, label: "Ticks", optional: true },
  lineWidth: { type: "number", min: LINE_WIDTHS.hairline, max: LINE_WIDTHS.regular, step: 0.5, label: "Line width", default: LINE_WIDTHS.light },
  lineColor: { type: "color", label: "Line color", optional: true },
  textColor: { type: "color", label: "Text color", optional: true },
});

// Whether the labels sit on the line's positive side once it is drawn along +x (below it), and whether it turns up.
const SIDE_FRAME = Object.freeze({
  bottom: Object.freeze({ direction: 1, upright: false }),
  top: Object.freeze({ direction: -1, upright: false }),
  left: Object.freeze({ direction: -1, upright: true }),
  right: Object.freeze({ direction: 1, upright: true }),
});

// An end label wraps between its words only: a word wider than its share of the edge throws rather than breaking.
function measureEnd(text, what, { maxWidth, measureText }) {
  const label = requireText(text, what);
  const { size, weight } = TYPE_SCALE.small;
  const word = wrappingWords(label).find((candidate) => measureText(candidate, { size, weight }) > maxWidth);
  if (word) throw new TextFitError(`${what} word "${word}" must fit in ${maxWidth}px, ${AXIS.endShare * 100}% of the axis length`);
  return wrapLines(label, { style: TYPE_SCALE.small, maxWidth, measureText });
}

function measureEnds({ low, high }, { length, measureText }) {
  if (low === undefined && high === undefined) return { low: null, high: null };
  if (low === undefined || high === undefined) throw new TypeError("Axis low and high go together: set both or neither");
  const maxWidth = Math.floor(length * AXIS.endShare);
  return { low: measureEnd(low, "Axis low", { maxWidth, measureText }), high: measureEnd(high, "Axis high", { maxWidth, measureText }) };
}

// Wraps an axis ({ label, low?, high? }) for an edge of length: each end label takes up to endShare of it, and the name
// one line in the room left between them, throwing when it does not fit. low and high come as a pair. reach is how far
// the axis extends from the edge.
export function measureAxis({ label, low, high }, { length, measureText }) {
  requirePositive(length, "Axis length");
  label = requireText(label, "Axis label");
  const ends = measureEnds({ low, high }, { length, measureText });
  const endWidth = Math.max(ends.low?.width ?? 0, ends.high?.width ?? 0);
  const nameWidth = Math.floor(ends.low ? length - (endWidth + AXIS.nameGap) * 2 : length);
  const { size, weight } = TYPE_SCALE.eyebrow;
  const name = nameWidth > 0 && measureText(uppercaseText(label, measureText.language), { size, weight }) <= nameWidth ? wrapEyebrow(label, { maxWidth: nameWidth, measureText }) : null;
  if (!name || name.lines.length > 1) {
    throw new TextFitError(`Axis label must fit on one line in ${Math.max(0, nameWidth)}px${ends.low ? " between the end labels" : ""}`);
  }
  const height = Math.max(ends.low?.height ?? 0, ends.high?.height ?? 0, name.height);
  return { length, ...ends, name, height, reach: AXIS.offset + AXIS.labelGap + height };
}

function requireTicks(ticks, { head, startHead, length }) {
  if (ticks === undefined) return;
  if (head || startHead) throw new TypeError("Axis ticks need a plain line (head and startHead false)");
  requireWholeNumber(ticks, { min: 2, max: AXIS.maxTicks }, "Axis ticks");
  if (length / (ticks - 1) < AXIS.minTickGap) throw new RangeError(`Axis ticks must be at least ${AXIS.minTickGap} apart`);
}

// Draws an axis from measureAxis along a plot's side, starting at x, y: the left end of a bottom or top edge, or the bottom
// end of a left or right edge, its labels reading up. head is true, false for a plain line, or { length, halfWidth };
// startHead, the same, adds a head at the low end for an axis that runs both ways (Conservative to Aggressive). ticks
// (2 to maxTicks) spaces tick marks evenly along a plain line from end to end, for a plain scale. The line is
// lineWidth thick in lineColor and the labels in textColor, by default the theme's structure-line and muted text colors.
export function Axis({
  axis, x, y, side, head = AXIS_PROPS.head.default, startHead = AXIS_PROPS.startHead.default, ticks, lineColor, lineWidth = AXIS_PROPS.lineWidth.default, textColor,
}) {
  const { colors } = useTheme();
  lineColor ??= colors.line;
  textColor ??= colors.muted;
  ({ x, y } = requirePosition({ x, y }, "Axis"));
  requireOneOf(side, AXIS_SIDES, "Axis side");
  connectorHead(head, "Axis head");
  connectorHead(startHead, "Axis startHead");
  requireColor(lineColor, "Axis lineColor");
  requirePositive(lineWidth, "Axis lineWidth");
  requireColor(textColor, "Axis textColor");
  requireMeasured(axis, ["length", "low", "high", "name", "height"], "Axis axis", "measureAxis");
  const { length, low, high, name } = axis;
  requireTicks(ticks, { head, startHead, length });
  const { direction, upright } = SIDE_FRAME[side];
  const lineY = direction * AXIS.offset;
  const rowCenter = direction * (AXIS.offset + AXIS.labelGap + axis.height / 2);
  return (
    <g className={primitiveClass("axis", [side, !head && !startHead && "plain", startHead && "start-head", ticks !== undefined && "ticks"])} transform={`translate(${x} ${y})${upright ? " rotate(-90)" : ""}`}>
      <Connector x1={0} y1={lineY} x2={length} y2={lineY} color={lineColor} lineWidth={lineWidth} head={head} startHead={startHead} />
      {ticks === undefined ? null : Array.from({ length: ticks }, (_, index) => {
        const tickX = roundCoordinate(lineWidth / 2 + ((length - lineWidth) * index) / (ticks - 1));
        return <Connector key={index} x1={tickX} y1={lineY} x2={tickX} y2={lineY + direction * AXIS.tick} color={lineColor} lineWidth={lineWidth} />;
      })}
      {low ? <TextLines textLines={low} x={0} y={rowCenter - low.height / 2} textColor={textColor} /> : null}
      <TextLines textLines={name} x={length / 2} y={rowCenter - name.height / 2} anchor="middle" textColor={textColor} />
      {high ? <TextLines textLines={high} x={length} y={rowCenter - high.height / 2} anchor="end" textColor={textColor} /> : null}
    </g>
  );
}
