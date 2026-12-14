import React from "react";
import { mixHex } from "../color/hex-color.js";
import { roundCoordinate } from "../layout/coordinates.js";
import { TITLE_BLOCK_STYLE, measureLines, wrapTitleBlock } from "../text/text-blocks.js";
import { TYPE_SCALE } from "../text/type-scale.js";
import { useTheme } from "../themes/theme-context.js";
import { Connector } from "./connector.jsx";
import { DASHES } from "./lines.js";
import {
  dashPattern, requireBoolean, requireColor, requireHexColors, requireMeasured, requireOneOf, requirePosition, requirePositive, requireText,
} from "./prop-checks.js";
import { primitiveClass } from "./svg-ids.js";
import { Surface } from "./surface.jsx";
import { TextLines, TitleBlock } from "./text-lines.jsx";

// Each size sets the swatch, its rounding, and the gap before the text together: sm for a compact one-line key beside
// values, md for a key over a title and description. Line and bar swatches are length wide, a bar barHeight tall and a
// line lineWidth thick, so they read as the chart series or bars they name.
export const LEGEND_ITEM_SIZES = Object.freeze({
  sm: Object.freeze({ swatchSize: 10, radius: 3, gap: 10, length: 16, barHeight: 6, lineWidth: 2 }),
  md: Object.freeze({ swatchSize: 14, radius: 4, gap: 12, length: 20, barHeight: 8, lineWidth: 2.5 }),
});

export const LEGEND_ITEM_SIZE_KEYS = Object.freeze(Object.keys(LEGEND_ITEM_SIZES));
export const LEGEND_ITEM_SHAPES = Object.freeze(["square", "circle", "line", "bar"]);
// A legend item's default size and swatch shape.
export const LEGEND_ITEM = Object.freeze({ size: "md", shape: "square" });
// Values sit in right-aligned columns after the label, gap apart: a bold value and a regular secondary value (a share).
export const LEGEND_VALUE_STYLE = Object.freeze({
  value: TYPE_SCALE.bodyStrong,
  secondary: TYPE_SCALE.body,
  gap: 20,
});
// A swatch border edges its fill with a slightly darker copy, so a pale color still reads on white.
const OUTLINE_MIX = 0.12;

// Props a caller chooses (position, columns, and the measured item excluded), as an option schema for generated controls
// and the source of LegendItem's defaults. An unset color is the theme's accent, and dash needs a line swatch.
export const LEGEND_ITEM_PROPS = Object.freeze({
  color: { type: "color", label: "Color", optional: true },
  swatchBorder: { type: "boolean", label: "Swatch border", default: false },
  dash: { type: "choice", choices: Object.keys(DASHES), label: "Dash (line)", optional: true },
  textColor: { type: "color", label: "Text color", optional: true },
  mutedColor: { type: "color", label: "Muted color", optional: true },
});

// Columns from legendColumns over a list must hold this item: never narrower than its own label and values.
function requireColumns(columns, item) {
  if (columns === undefined) return legendColumns([item]);
  requireMeasured(columns, ["label", "value", "secondary", "gap", "width"], "LegendItem columns", "legendColumns");
  const own = legendColumns([item]);
  const narrower = ["label", "value", "secondary"].find((part) => columns[part] < own[part]);
  if (narrower) throw new RangeError(`LegendItem columns' ${narrower} is ${columns[narrower]}px, narrower than this item's ${own[narrower]}px; build them with legendColumns over every item`);
  return columns;
}

function getSwatch(size, shape) {
  requireOneOf(size, LEGEND_ITEM_SIZE_KEYS, "LegendItem size");
  requireOneOf(shape, LEGEND_ITEM_SHAPES, "LegendItem shape");
  const swatch = LEGEND_ITEM_SIZES[size];
  if (shape === "square" || shape === "circle") {
    return { shape, width: swatch.swatchSize, height: swatch.swatchSize, radius: shape === "circle" ? swatch.swatchSize / 2 : swatch.radius, gap: swatch.gap };
  }
  const height = shape === "bar" ? swatch.barHeight : swatch.lineWidth;
  return { shape, width: swatch.length, height, radius: height / 2, gap: swatch.gap };
}

function measureValue(text, style, measureText, what) {
  if (text === undefined) return null;
  return measureLines([requireText(text, what)], { style, measureText });
}

function measureValues({ value, secondary }, valueStyle, measureText) {
  if (secondary !== undefined && value === undefined) throw new TypeError("LegendItem secondary needs a value");
  if (value === undefined) return null;
  return {
    value: measureValue(value, valueStyle.value, measureText, "LegendItem value"),
    secondary: measureValue(secondary, valueStyle.secondary, measureText, "LegendItem secondary"),
    gap: valueStyle.gap,
  };
}

// The columns that line up the values of several legend items: the widest swatch and label, then the widest value and
// secondary value; width is the whole row.
export function legendColumns(items) {
  const widest = (read) => Math.ceil(Math.max(0, ...items.map(read)));
  const label = widest((item) => item.swatch.width + item.swatch.gap + item.text.width);
  const value = widest((item) => item.values?.value.width ?? 0);
  const secondary = widest((item) => item.values?.secondary?.width ?? 0);
  const gap = items.find((item) => item.values)?.values.gap ?? 0;
  return { label, value, secondary, gap, width: label + (value ? gap + value : 0) + (secondary ? gap + secondary : 0) };
}

// Wraps a legend entry's label and optional description to maxWidth, widened up to wordCap for one long word, beside a
// swatch of the size and shape, measures its optional value and secondary value, and measures the item; width includes
// the value columns.
export function measureLegendItem(
  { label, description, value, secondary },
  { size = LEGEND_ITEM.size, shape = LEGEND_ITEM.shape, maxWidth, wordCap, measureText, style = TITLE_BLOCK_STYLE, valueStyle = LEGEND_VALUE_STYLE },
) {
  const swatch = getSwatch(size, shape);
  requirePositive(maxWidth, "LegendItem maxWidth");
  label = requireText(label, "LegendItem label");
  if (description !== undefined) description = requireText(description, "LegendItem description");
  const text = wrapTitleBlock({ title: label, description }, { maxWidth, wordCap, measureText, style });
  const values = measureValues({ value, secondary }, valueStyle, measureText);
  const item = { size, swatch, text, values };
  const valueHeight = values ? Math.max(values.value.height, values.secondary?.height ?? 0) : 0;
  return { ...item, width: values ? legendColumns([item]).width : swatch.width + swatch.gap + text.width, height: Math.max(swatch.height, text.height, valueHeight) };
}

function Swatch({ swatch, x, y, lineSpacing, color, swatchBorder, dash, strong }) {
  if (swatch.shape === "line") {
    const center = roundCoordinate(y + lineSpacing / 2);
    return <Connector x1={x} y1={center} x2={x + swatch.width} y2={center} color={color} lineWidth={swatch.height} dash={dash} />;
  }
  return (
    <Surface
      x={x}
      y={y + (lineSpacing - swatch.height) / 2}
      width={swatch.width}
      height={swatch.height}
      radius={swatch.radius}
      fill={color}
      border={swatchBorder ? mixHex(color, strong, OUTLINE_MIX) : false}
      finish="flat"
      lift={false}
    />
  );
}

// A value right-aligned at right, centered on the label's first line.
function Value({ block, right, y, lineSpacing, color }) {
  return <TextLines textLines={block} x={right} y={y + (lineSpacing - block.style.lineSpacing) / 2} anchor="end" textColor={color} />;
}

// A legend item from measureLegendItem, drawn from its top-left corner: a swatch in color centered on the label's first
// line (rounded square, circle, bar, or a line, dashed with dash; swatchBorder edges a filled swatch), then the label over its optional description, and the
// optional values right-aligned in columns (legendColumns of every item, so a list lines up; the item's own by default;
// columns narrower than the item throw).
// The label and value are in textColor and the description and secondary value in mutedColor; unset, the swatch takes the
// theme's accent and the text its strong and muted colors.
export function LegendItem({ legendItem, x, y, color, swatchBorder = LEGEND_ITEM_PROPS.swatchBorder.default, dash, columns, textColor, mutedColor }) {
  const { colors } = useTheme();
  color ??= colors.accent;
  textColor ??= colors.strong;
  mutedColor ??= colors.muted;
  ({ x, y } = requirePosition({ x, y }, "LegendItem"));
  requireColor(color, "LegendItem color");
  requireMeasured(legendItem, ["size", "swatch", "text", "width", "height"], "LegendItem legendItem", "measureLegendItem");
  const { swatch, text, values } = legendItem;
  requireBoolean(swatchBorder, "LegendItem swatchBorder");
  if (swatch.shape === "line" && swatchBorder) throw new TypeError("LegendItem swatchBorder needs a filled swatch, not a line");
  if (swatchBorder) requireHexColors([color], "LegendItem color");
  if (dash !== undefined && swatch.shape !== "line") throw new TypeError("LegendItem dash needs a line swatch");
  const dashes = dashPattern(dash, "LegendItem dash");
  requireColor(textColor, "LegendItem textColor");
  requireColor(mutedColor, "LegendItem mutedColor");
  const { lineSpacing } = text.title.style;
  const column = requireColumns(columns, legendItem);
  const valueRight = x + column.label + column.gap + column.value;
  return (
    <g className={primitiveClass("legend-item", [
      legendItem.size, swatch.shape !== LEGEND_ITEM.shape && swatch.shape, swatchBorder && "swatch-border", dashes && "dashed",
    ])}>
      <Swatch swatch={swatch} x={x} y={y} lineSpacing={lineSpacing} color={color} swatchBorder={swatchBorder} dash={dash} strong={colors.strong} />
      <TitleBlock titleBlock={text} x={x + swatch.width + swatch.gap} y={y} textColor={textColor} mutedColor={mutedColor} />
      {values ? <Value block={values.value} right={valueRight} y={y} lineSpacing={lineSpacing} color={textColor} /> : null}
      {values?.secondary ? <Value block={values.secondary} right={valueRight + column.gap + column.secondary} y={y} lineSpacing={lineSpacing} color={mutedColor} /> : null}
    </g>
  );
}

