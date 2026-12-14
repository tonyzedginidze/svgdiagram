import React from "react";
import { roundCoordinate } from "../layout/coordinates.js";
import { measureLines } from "../text/text-blocks.js";
import { TYPE_SCALE } from "../text/type-scale.js";
import { useTheme } from "../themes/theme-context.js";
import { Connector } from "./connector.jsx";
import { LINE_WIDTHS, ORIENTATIONS } from "./lines.js";
import { requireColor, requireMeasured, requireOneOf, requirePosition, requirePositive, requireText } from "./prop-checks.js";
import { primitiveClass } from "./svg-ids.js";
import { TextLines } from "./text-lines.jsx";

// Each size is the bar's thickness: sm for dense rows and legend keys, md for most shares, lg for a headline share.
export const PROGRESS_BAR_SIZES = Object.freeze({
  sm: Object.freeze({ thickness: 4 }),
  md: Object.freeze({ thickness: 6 }),
  lg: Object.freeze({ thickness: 10 }),
});
export const PROGRESS_BAR_SIZE_KEYS = Object.freeze(Object.keys(PROGRESS_BAR_SIZES));
// The parts of a split bar keep segmentGap between them, showing the track; a value label sits labelGap after a
// horizontal bar's end, or labelGap above a vertical bar's top.
export const PROGRESS_BAR = Object.freeze({ segmentGap: 2, labelGap: 10 });
// A target tick overhangs the bar on both sides.
const TARGET = Object.freeze({ overhang: 3, lineWidth: LINE_WIDTHS.regular });

// Props a caller chooses (position, length, the share, segments, target, and the measured label excluded), as an option
// schema for generated controls and the source of ProgressBar's defaults. Unset colors follow the theme; targetColor
// needs a target and textColor a label.
export const PROGRESS_BAR_PROPS = Object.freeze({
  size: { type: "choice", choices: PROGRESS_BAR_SIZE_KEYS, label: "Size", default: "md" },
  orientation: { type: "choice", choices: ORIENTATIONS, label: "Orientation", default: "horizontal" },
  color: { type: "color", label: "Color", optional: true },
  trackColor: { type: "color", label: "Track color", optional: true },
  targetColor: { type: "color", label: "Target color", optional: true },
  textColor: { type: "color", label: "Label color", optional: true },
});

// Measures a label such as 42% for a bar's end, in small bold text unless style says otherwise: width is what a horizontal
// bar reserves after its track, height what a vertical bar reserves above it.
export function measureProgressLabel(text, { measureText, style = TYPE_SCALE.smallStrong }) {
  const block = measureLines([requireText(text, "ProgressBar label")], { style, measureText });
  return { text: block, width: Math.ceil(PROGRESS_BAR.labelGap + block.width), height: PROGRESS_BAR.labelGap + block.height };
}

function requireShare(value, what) {
  if (!Number.isFinite(value) || value < 0 || value > 1) throw new RangeError(`${what} must be between 0 and 1`);
}

function requireSegments(segments, { value, color }) {
  if (value !== undefined || color !== undefined) throw new TypeError("ProgressBar takes segments or a value and color, not both");
  if (!Array.isArray(segments) || !segments.length) throw new TypeError("ProgressBar segments must be a non-empty array of { value, color }");
  for (const segment of segments) {
    requireShare(segment?.value, "ProgressBar segment value");
    requireColor(segment.color, "ProgressBar segment color");
  }
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  if (total > 1 + 1e-9) throw new RangeError("ProgressBar segments must add up to at most 1");
}

// Where each part of a split bar runs along the track, from its start: exactly its share, less half the gap on each side
// it meets another part (designs.md, quantitative values). A part narrower than the gap draws nothing; its exact value
// belongs in a label.
function segmentSpans(segments, length) {
  const parts = segments.filter((segment) => segment.value > 0);
  let cumulative = 0;
  return parts.map((segment, index) => {
    const from = cumulative * length + (index ? PROGRESS_BAR.segmentGap / 2 : 0);
    cumulative += segment.value;
    const to = cumulative * length - (index < parts.length - 1 ? PROGRESS_BAR.segmentGap / 2 : 0);
    return { color: segment.color, from, to, roundStart: index === 0, roundEnd: index === parts.length - 1 };
  }).filter((span) => span.to > span.from);
}

// A part of the fill from its start to its end along the track, rounded only on the ends that are the fill's own ends, so
// the parts of a split bar meet the gaps between them with square edges.
function partPath({ x, y, thickness, length, vertical, from, to, roundStart, roundEnd }) {
  const r = thickness / 2;
  // A part too short for its rounded ends squeezes them into half-ellipses within its own length.
  const rx = roundCoordinate(Math.min(r, (to - from) / ((roundStart ? 1 : 0) + (roundEnd ? 1 : 0) || 1)));
  if (!vertical) {
    const [left, right, top, bottom] = [x + from, x + to, y, y + thickness].map(roundCoordinate);
    const [start, end] = [roundStart ? roundCoordinate(left + rx) : left, roundEnd ? roundCoordinate(right - rx) : right];
    return `M${start} ${top}H${end}${roundEnd ? `A${rx} ${r} 0 0 1 ${end} ${bottom}` : `V${bottom}`}H${start}${roundStart ? `A${rx} ${r} 0 0 1 ${start} ${top}` : `V${top}`}Z`;
  }
  const [left, right, top, bottom] = [x, x + thickness, y + length - to, y + length - from].map(roundCoordinate);
  const [start, end] = [roundStart ? roundCoordinate(bottom - rx) : bottom, roundEnd ? roundCoordinate(top + rx) : top];
  return `M${left} ${start}V${end}${roundEnd ? `A${r} ${rx} 0 0 1 ${right} ${end}` : `H${right}`}V${start}${roundStart ? `A${r} ${rx} 0 0 1 ${left} ${start}` : `H${left}`}Z`;
}

function Fill({ x, y, thickness, length, vertical, value, color }) {
  // The fill is exactly its share of the length (designs.md, quantitative values): a share shorter than the bar's
  // thickness draws as a sliver, its corners clamped by the renderer, never rounded up to a dot, and the label keeps the
  // exact value when the sliver is too small to see.
  const filled = roundCoordinate(length * value);
  if (!filled) return null;
  const radius = thickness / 2;
  return vertical
    ? <rect x={x} y={roundCoordinate(y + length - filled)} width={thickness} height={filled} rx={radius} fill={color} />
    : <rect x={x} y={y} width={filled} height={thickness} rx={radius} fill={color} />;
}

function Target({ x, y, thickness, length, vertical, target, color }) {
  const at = roundCoordinate(vertical ? y + length - length * target : x + length * target);
  const [near, far] = vertical ? [x - TARGET.overhang, x + thickness + TARGET.overhang] : [y - TARGET.overhang, y + thickness + TARGET.overhang];
  return vertical
    ? <Connector x1={near} y1={at} x2={far} y2={at} color={color} lineWidth={TARGET.lineWidth} />
    : <Connector x1={at} y1={near} x2={at} y2={far} color={color} lineWidth={TARGET.lineWidth} />;
}

function Label({ x, y, thickness, length, vertical, label, color }) {
  return vertical
    ? <TextLines textLines={label.text} x={roundCoordinate(x + thickness / 2)} y={y - PROGRESS_BAR.labelGap - label.text.height} anchor="middle" textColor={color} />
    : <TextLines textLines={label.text} x={roundCoordinate(x + length + PROGRESS_BAR.labelGap)} y={y + thickness / 2 - label.text.height / 2} textColor={color} />;
}

// A thin rounded track length long from its top-left corner, filled in color with the share value (0 to 1) from the left,
// or from the bottom when vertical; a zero share draws the track only. The size sets the thickness. segments ([{ value, color }] adding up to at most 1) replaces value and color with a split bar
// of parts in order. target draws a thin tick across the bar at a goal share, and label (from measureProgressLabel) draws
// a value after the bar's end, or above a vertical bar. Unset, the fill is the theme's accent, the track its edge color,
// the target and the label (textColor) its strong text color; targetColor and textColor throw without their part.
export function ProgressBar({
  x, y, length, value, color, segments, trackColor, size = PROGRESS_BAR_PROPS.size.default, orientation = PROGRESS_BAR_PROPS.orientation.default, target,
  targetColor, label, textColor,
}) {
  const { colors } = useTheme();
  if (targetColor !== undefined && target === undefined) throw new TypeError("ProgressBar targetColor needs a target");
  if (textColor !== undefined && label === undefined) throw new TypeError("ProgressBar textColor needs a label");
  if (segments === undefined) color ??= colors.accent;
  trackColor ??= colors.edge;
  targetColor ??= colors.strong;
  textColor ??= colors.strong;
  requireOneOf(orientation, ORIENTATIONS, "ProgressBar orientation");
  const vertical = orientation === "vertical";
  ({ x, y } = requirePosition({ x, y }, "ProgressBar"));
  requirePositive(length, "ProgressBar length");
  requireOneOf(size, PROGRESS_BAR_SIZE_KEYS, "ProgressBar size");
  const { thickness } = PROGRESS_BAR_SIZES[size];
  if (segments === undefined) {
    requireShare(value, "ProgressBar value");
    requireColor(color, "ProgressBar color");
  } else requireSegments(segments, { value, color });
  requireColor(trackColor, "ProgressBar trackColor");
  if (target !== undefined) {
    requireShare(target, "ProgressBar target");
    requireColor(targetColor, "ProgressBar targetColor");
  }
  if (label !== undefined) {
    requireMeasured(label, ["text", "width", "height"], "ProgressBar label", "measureProgressLabel");
    requireColor(textColor, "ProgressBar textColor");
  }
  const bar = { x, y, thickness, length, vertical };
  const spans = segments ? segmentSpans(segments, length) : null;
  return (
    <g className={primitiveClass("progress-bar", [size, vertical && orientation, segments && "segments", target !== undefined && "target", label !== undefined && "label"])}>
      <rect x={x} y={y} width={vertical ? thickness : length} height={vertical ? length : thickness} rx={thickness / 2} fill={trackColor} />
      {spans
        ? spans.map((span, index) => (
          <path key={index} d={partPath({ ...bar, ...span })} fill={span.color} />
        ))
        : <Fill {...bar} value={value} color={color} />}
      {target !== undefined ? <Target {...bar} target={target} color={targetColor} /> : null}
      {label !== undefined ? <Label {...bar} label={label} color={textColor} /> : null}
    </g>
  );
}

