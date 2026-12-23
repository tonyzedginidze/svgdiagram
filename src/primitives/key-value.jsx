import React from "react";
import { roundCoordinate } from "../layout/coordinates.js";
import { centeredBaseline, measureLines, wrapLines } from "../text/text-blocks.js";
import { wrappingWords } from "../text/line-breaks.js";
import { TextFitError } from "../text/text-fit-error.js";
import { TYPE_SCALE } from "../text/type-scale.js";
import { useTheme } from "../themes/theme-context.js";
import { Connector } from "./connector.jsx";
import { LINE_WIDTHS } from "./lines.js";
import { requireBoolean, requireColor, requireMeasured, requirePosition, requirePositive, requireText } from "./prop-checks.js";
import { primitiveClass } from "./svg-ids.js";
import { TextLines } from "./text-lines.jsx";

// The label in body text and the value in bold, both on one line box.
export const KEY_VALUE_STYLE = Object.freeze({
  label: TYPE_SCALE.body,
  value: TYPE_SCALE.bodyStrong,
});
// The label keeps gap clear of the value; a dotted leader keeps leaderGap clear of both texts and at least minLeader of
// dots, so the label wraps earlier. The label is never narrower than minLabel.
export const KEY_VALUE = Object.freeze({ gap: 16, leaderGap: 6, minLeader: 16, minLabel: 48, leaderLineWidth: LINE_WIDTHS.light, dotPitch: 4 });

// Props a caller chooses (position and the measured row excluded), as an option schema for generated controls. Unset
// colors follow the theme; lineColor and lineWidth paint a leader, so a row without one takes neither.
export const KEY_VALUE_PROPS = Object.freeze({
  textColor: { type: "color", label: "Value color", optional: true },
  mutedColor: { type: "color", label: "Label color", optional: true },
  lineColor: { type: "color", label: "Leader color", optional: true },
  lineWidth: { type: "number", min: LINE_WIDTHS.hairline, max: LINE_WIDTHS.regular, step: 0.5, label: "Leader width", optional: true },
});

// Measures a row width wide: the value on one line at the right, and the label wrapped between words in the room left of
// it, with room for a dotted leader when leader is set; a value that leaves the label less than minLabel, or a label
// word wider than its room, throws. The first lines of both share one center, and height is the taller block;
// firstLineWidth is where the leader starts.
export function measureKeyValue({ label, value }, { width, measureText, leader = false, style = KEY_VALUE_STYLE }) {
  requirePositive(width, "KeyValue width");
  requireBoolean(leader, "KeyValue leader");
  value = requireText(value, "KeyValue value");
  label = requireText(label, "KeyValue label");
  const valueBlock = measureLines([value], { style: style.value, measureText });
  const reserved = leader ? KEY_VALUE.minLeader + KEY_VALUE.leaderGap * 2 : KEY_VALUE.gap;
  const labelWidth = Math.floor(width - valueBlock.width - reserved);
  if (labelWidth < KEY_VALUE.minLabel) {
    throw new TextFitError(`KeyValue value "${value}" leaves its label ${Math.max(0, labelWidth)}px of a ${width}px row; a label needs ${KEY_VALUE.minLabel}px`);
  }
  const word = wrappingWords(label).find((candidate) => measureText(candidate, style.label) > labelWidth);
  if (word) throw new TextFitError(`KeyValue label word "${word}" must fit in ${labelWidth}px beside the value`);
  const labelBlock = wrapLines(label, { style: style.label, maxWidth: labelWidth, measureText });
  const lineBox = Math.max(style.label.lineSpacing, style.value.lineSpacing);
  const labelTop = (lineBox - style.label.lineSpacing) / 2;
  const valueTop = (lineBox - style.value.lineSpacing) / 2;
  return {
    label: labelBlock,
    value: valueBlock,
    leader,
    width,
    firstLineWidth: measureText(labelBlock.lines[0], style.label),
    labelTop,
    valueTop,
    height: Math.max(labelTop + labelBlock.height, valueTop + valueBlock.height),
  };
}

// A row from measureKeyValue with its top-left corner at x, y: the label from the left edge, the value flush with the
// right edge, and with a leader a dotted line on the first line's baseline between them. The value is in textColor and the
// label in mutedColor, by default the theme's strong and muted text colors; the leader is dots lineWidth wide in lineColor,
// the theme's structure-line color by default, and both throw on a row measured without a leader.
export function KeyValue({ keyValue, x, y, textColor, mutedColor, lineColor, lineWidth }) {
  const { colors } = useTheme();
  textColor ??= colors.strong;
  mutedColor ??= colors.muted;
  ({ x, y } = requirePosition({ x, y }, "KeyValue"));
  requireColor(textColor, "KeyValue textColor");
  requireColor(mutedColor, "KeyValue mutedColor");
  requireMeasured(keyValue, ["label", "value", "leader", "width", "firstLineWidth", "labelTop", "valueTop"], "KeyValue keyValue", "measureKeyValue");
  if (!keyValue.leader && (lineColor !== undefined || lineWidth !== undefined)) throw new TypeError("KeyValue lineColor and lineWidth paint its leader; measure the row with leader");
  lineColor ??= colors.line;
  lineWidth ??= KEY_VALUE.leaderLineWidth;
  requireColor(lineColor, "KeyValue lineColor");
  requirePositive(lineWidth, "KeyValue lineWidth");
  const right = x + keyValue.width;
  const labelTop = y + keyValue.labelTop;
  const valueTop = y + keyValue.valueTop;
  const baseline = centeredBaseline(labelTop, keyValue.label.style) - lineWidth / 2;
  const leaderStart = roundCoordinate(x + keyValue.firstLineWidth + KEY_VALUE.leaderGap);
  const leaderEnd = roundCoordinate(right - keyValue.value.width - KEY_VALUE.leaderGap);
  return (
    <g className={primitiveClass("key-value", [keyValue.leader && "leader"])}>
      <TextLines textLines={keyValue.label} x={x} y={labelTop} textColor={mutedColor} />
      <TextLines textLines={keyValue.value} x={right} y={valueTop} anchor="end" textColor={textColor} />
      {keyValue.leader ? (
        <Connector x1={leaderStart} y1={roundCoordinate(baseline)} x2={leaderEnd} y2={roundCoordinate(baseline)} color={lineColor} lineWidth={lineWidth} dash={`0 ${KEY_VALUE.dotPitch}`} cap="round" />
      ) : null}
    </g>
  );
}

