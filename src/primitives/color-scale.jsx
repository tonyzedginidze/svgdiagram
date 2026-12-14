import React from "react";
import { roundCoordinate } from "../layout/coordinates.js";
import { measureLines } from "../text/text-blocks.js";
import { TYPE_SCALE } from "../text/type-scale.js";
import { useTheme } from "../themes/theme-context.js";
import { requireColor, requireMeasured, requirePosition, requireText } from "./prop-checks.js";
import { primitiveClass, scopedId } from "./svg-ids.js";
import { TextLines } from "./text-lines.jsx";

// A shaded value range's key: a fully rounded bar length long and thickness tall, its end labels labelGap before and
// after it in the label style.
export const COLOR_SCALE = Object.freeze({ length: 140, thickness: 10, labelGap: 10, style: TYPE_SCALE.smallStrong });

// Props a caller chooses (position, the measured scale and its end colors excluded), as an option schema for generated
// controls. An unset textColor is the theme's muted text color.
export const COLOR_SCALE_PROPS = Object.freeze({
  textColor: { type: "color", label: "Text color", optional: true },
});

// Measures the low and high end labels on one line each; width runs from the low label to the end of the high label, and
// height is the taller of the labels and the bar.
export function measureColorScale({ low, high }, { measureText }) {
  const measure = (label, what) => measureLines([requireText(label, what)], { style: COLOR_SCALE.style, measureText });
  const lowLabel = measure(low, "ColorScale low"), highLabel = measure(high, "ColorScale high");
  return {
    low: lowLabel,
    high: highLabel,
    width: lowLabel.width + COLOR_SCALE.labelGap * 2 + COLOR_SCALE.length + highLabel.width,
    height: Math.max(lowLabel.height, highLabel.height, COLOR_SCALE.thickness),
  };
}

// A colorScale from measureColorScale, drawn from its top-left corner: the low label, a bar shading from lowColor to
// highColor, and the high label, all centered on the scale's height. The labels take textColor, the theme's muted text by
// default; both end colors are required, since they are the shades the chart they key paints.
export function ColorScale({ colorScale, x, y, lowColor, highColor, textColor }) {
  const { colors } = useTheme();
  textColor ??= colors.muted;
  ({ x, y } = requirePosition({ x, y }, "ColorScale"));
  requireMeasured(colorScale, ["low", "high", "width", "height"], "ColorScale colorScale", "measureColorScale");
  requireColor(lowColor, "ColorScale lowColor");
  requireColor(highColor, "ColorScale highColor");
  requireColor(textColor, "ColorScale textColor");
  const { low, high, height } = colorScale;
  const gradientId = scopedId("color-scale", [lowColor, highColor]);
  const barLeft = x + low.width + COLOR_SCALE.labelGap;
  const middle = (block) => roundCoordinate(y + (height - block.height) / 2);
  return (
    <g className={primitiveClass("color-scale")}>
      <TextLines textLines={low} x={x} y={middle(low)} textColor={textColor} />
      <defs>
        <linearGradient id={gradientId} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={lowColor} />
          <stop offset="1" stopColor={highColor} />
        </linearGradient>
      </defs>
      <rect className="diagram-color-scale-bar" x={barLeft} y={middle({ height: COLOR_SCALE.thickness })} width={COLOR_SCALE.length} height={COLOR_SCALE.thickness} rx={COLOR_SCALE.thickness / 2} fill={`url(#${gradientId})`} />
      <TextLines textLines={high} x={barLeft + COLOR_SCALE.length + COLOR_SCALE.labelGap} y={middle(high)} textColor={textColor} />
    </g>
  );
}
