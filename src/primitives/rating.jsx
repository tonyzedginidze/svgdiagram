import React from "react";
import { accentTint } from "../color/palette.js";
import { roundCoordinate } from "../layout/coordinates.js";
import { roundedPolygonPath } from "../layout/polygon.js";
import { pointOnCircle } from "../layout/radial.js";
import { useTheme } from "../themes/theme-context.js";
import { LINE_WIDTHS } from "./lines.js";
import { requireColor, requireHexColors, requireOneOf, requirePosition, requireWholeNumber } from "./prop-checks.js";
import { primitiveClass, scopedId } from "./svg-ids.js";

// One step per point of the scale, the first score of them filled, each size setting every shape's step: dots and
// squares, signal bars ascending from lowest to the full height, and drawn five-point stars in a square box.
export const RATING_SIZES = Object.freeze({
  sm: Object.freeze({
    dot: Object.freeze({ width: 8, height: 8, gap: 4 }),
    square: Object.freeze({ width: 8, height: 8, gap: 4, radius: 2 }),
    bar: Object.freeze({ width: 4, height: 12, gap: 2, radius: 1, lowest: 4 }),
    star: Object.freeze({ width: 12, height: 12, gap: 2, radius: 0.8 }),
  }),
  md: Object.freeze({
    dot: Object.freeze({ width: 10, height: 10, gap: 6 }),
    square: Object.freeze({ width: 10, height: 10, gap: 6, radius: 2.5 }),
    bar: Object.freeze({ width: 6, height: 16, gap: 3, radius: 1.5, lowest: 6 }),
    star: Object.freeze({ width: 15, height: 15, gap: 3, radius: 1 }),
  }),
});
export const RATING_SIZE_KEYS = Object.freeze(Object.keys(RATING_SIZES));
export const RATING_SHAPES = Object.freeze(Object.keys(RATING_SIZES.md));
// Steps past the score are the theme's quiet edge color, a tint of the accent, or an accent outline.
export const RATING_EMPTY_STYLES = Object.freeze(["neutral", "tint", "outline"]);
// An outlined step's border, and the longest scale a row of steps reads at a glance; past it, a score is a number.
export const RATING = Object.freeze({ borderWidth: LINE_WIDTHS.light, maxScale: 10 });

// Props a caller chooses (position, score, and scale excluded), as an option schema for generated controls and the source
// of Rating's and ratingDimensions' defaults. An unset color is the theme's accent.
export const RATING_PROPS = Object.freeze({
  shape: { type: "choice", choices: RATING_SHAPES, label: "Shape", default: "dot" },
  size: { type: "choice", choices: RATING_SIZE_KEYS, label: "Size", default: "md" },
  emptyStyle: { type: "choice", choices: RATING_EMPTY_STYLES, label: "Empty steps", default: "neutral" },
  color: { type: "color", label: "Color", optional: true },
});
// A star's inner corners sit at this share of its outer radius.
const STAR_INNER = 0.5;

function getSteps(shape, size) {
  requireOneOf(shape, RATING_SHAPES, "Rating shape");
  requireOneOf(size, RATING_SIZE_KEYS, "Rating size");
  return RATING_SIZES[size][shape];
}

// The width and height of a row of scale steps in the shape and size, for layouts that place a Rating.
export function ratingDimensions(scale, { shape = RATING_PROPS.shape.default, size = RATING_PROPS.size.default } = {}) {
  requireWholeNumber(scale, { min: 1, max: RATING.maxScale }, "Rating scale");
  const { width, height, gap } = getSteps(shape, size);
  return { width: scale * width + (scale - 1) * gap, height };
}

// A five-point star, point up, centered in its box: its tips span 1.81 outer radii from top to bottom, so it moves down
// to center them; inset shrinks it for an outline stroke.
function starPath({ left, top, width, height }, radius, inset) {
  const outer = width / 2 - inset;
  const cx = left + width / 2;
  const cy = top + height / 2 + ((1 - Math.cos(Math.PI / 5)) * outer) / 2;
  const points = Array.from({ length: 10 }, (_, index) => pointOnCircle({ cx, cy, radius: index % 2 ? outer * STAR_INNER : outer, angle: index * 36 }));
  return roundedPolygonPath(points, radius);
}

function Step({ shape, box, steps, inset, paint, clipPath }) {
  const clip = clipPath ? { clipPath } : {};
  if (shape === "dot") return <circle cx={roundCoordinate(box.left + box.width / 2)} cy={box.center} r={box.width / 2 - inset} {...paint} {...clip} />;
  if (shape === "star") return <path d={starPath(box, steps.radius, inset)} {...paint} {...clip} />;
  const rx = Math.max(0, steps.radius - inset);
  return <rect x={roundCoordinate(box.left + inset)} y={roundCoordinate(box.top + inset)} width={box.width - inset * 2} height={box.height - inset * 2} rx={rx} {...paint} {...clip} />;
}

function emptyPaint(emptyStyle, color, theme) {
  requireOneOf(emptyStyle, RATING_EMPTY_STYLES, "Rating emptyStyle");
  if (emptyStyle === "neutral") return { fill: theme.colors.edge };
  if (emptyStyle === "tint") return { fill: accentTint(color, theme) };
  return { fill: "none", stroke: color, strokeWidth: RATING.borderWidth };
}

// The box of each step from the row's top-left corner; signal bars stand on the row's bottom and rise in order.
function stepBoxes({ scale, x, y, steps, shape }) {
  const pitch = steps.width + steps.gap;
  const bottom = y + steps.height;
  return Array.from({ length: scale }, (_, index) => {
    const height = shape !== "bar" || scale === 1 ? steps.height : roundCoordinate(steps.lowest + ((steps.height - steps.lowest) * index) / (scale - 1));
    return { left: x + index * pitch, top: bottom - height, width: steps.width, height, center: y + steps.height / 2 };
  });
}

// A score out of scale as a row of steps from its top-left corner at x, y: filled in the accent up to the score and
// empty in emptyStyle (the theme's quiet edge color, the accent's tint, or an accent outline) for the rest. A score may end
// on a half step, drawn with its left half filled; a scale is 1 to RATING.maxScale steps. Unset, color is the theme's
// accent, and shape, size, and emptyStyle take RATING_PROPS'.
export function Rating({
  score, scale, x, y, color, shape = RATING_PROPS.shape.default, size = RATING_PROPS.size.default, emptyStyle = RATING_PROPS.emptyStyle.default,
}) {
  const theme = useTheme();
  color ??= theme.colors.accent;
  ratingDimensions(scale, { shape, size });
  if (!Number.isInteger(score * 2) || score < 0 || score > scale) throw new RangeError("Rating needs a score from 0 to the scale in whole or half steps");
  ({ x, y } = requirePosition({ x, y }, "Rating"));
  requireColor(color, "Rating color");
  if (emptyStyle === "tint") requireHexColors([color], "Rating color");
  const steps = getSteps(shape, size);
  const unfilled = emptyPaint(emptyStyle, color, theme);
  const inset = emptyStyle === "outline" ? RATING.borderWidth / 2 : 0;
  const whole = Math.floor(score);
  const boxes = stepBoxes({ scale, x, y, steps, shape });
  const half = score > whole ? boxes[whole] : null;
  const clipId = half ? scopedId("diagram-rating-half", [shape, size, x, y]) : null;
  return (
    <g className={primitiveClass("rating", [size, shape !== RATING_PROPS.shape.default && shape, emptyStyle !== RATING_PROPS.emptyStyle.default && `empty-${emptyStyle}`])}>
      {half ? (
        <defs>
          <clipPath id={clipId}>
            <rect x={roundCoordinate(half.left - 1)} y={roundCoordinate(half.top - 1)} width={roundCoordinate(half.width / 2 + 1)} height={half.height + 2} />
          </clipPath>
        </defs>
      ) : null}
      {boxes.map((box, index) => (
        <Step key={index} shape={shape} box={box} steps={steps} inset={index < whole ? 0 : inset} paint={index < whole ? { fill: color } : unfilled} />
      ))}
      {half ? <Step shape={shape} box={half} steps={steps} inset={0} paint={{ fill: color }} clipPath={`url(#${clipId})`} /> : null}
    </g>
  );
}

