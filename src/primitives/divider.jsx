import React from "react";
import { TextFitError } from "../text/text-fit-error.js";
import { useTheme } from "../themes/theme-context.js";
import { Connector, connectorLabelDimensions } from "./connector.jsx";
import { DASHES, LINE_WIDTHS, ORIENTATIONS } from "./lines.js";
import { dashPattern, requireColor, requireMeasured, requireOneOf, requirePosition, requirePositive } from "./prop-checks.js";
import { primitiveClass } from "./svg-ids.js";

// A label sits in the connector's cut from the rule, and each run beside it is at least minRun long.
export const DIVIDER = Object.freeze({ minRun: 12 });

// Props a caller chooses (position, length, and the label excluded), as an option schema for generated controls and the
// source of Divider's defaults. Unset colors follow the theme, and an unset dash draws a solid rule.
export const DIVIDER_PROPS = Object.freeze({
  orientation: { type: "choice", choices: ORIENTATIONS, label: "Orientation", default: "horizontal" },
  lineWidth: { type: "number", min: LINE_WIDTHS.hairline, max: LINE_WIDTHS.regular, step: 0.5, label: "Line width", default: LINE_WIDTHS.hairline },
  dash: { type: "choice", choices: Object.keys(DASHES), label: "Dash", optional: true },
  color: { type: "color", label: "Color", optional: true },
  textColor: { type: "color", label: "Text color", optional: true },
});

// A quiet rule of length from x, y, running right (horizontal) or down (vertical), optionally dashed. An optional label
// block (from wrapEyebrow or wrapLines), such as OR or a phase name, is centered on the rule in a cut from it. Unset, the
// rule takes the theme's structure-line color and the label its muted text color, and every prop with a default takes
// DIVIDER_PROPS'.
export function Divider({
  x, y, length, orientation = DIVIDER_PROPS.orientation.default, color, lineWidth = DIVIDER_PROPS.lineWidth.default, dash, label, textColor,
}) {
  const { colors } = useTheme();
  color ??= colors.line;
  textColor ??= colors.muted;
  ({ x, y } = requirePosition({ x, y }, "Divider"));
  requirePositive(length, "Divider length");
  requireOneOf(orientation, ORIENTATIONS, "Divider orientation");
  requireColor(color, "Divider color");
  requirePositive(lineWidth, "Divider lineWidth");
  const dashes = dashPattern(dash, "Divider dash");
  requireColor(textColor, "Divider textColor");
  const across = orientation === "horizontal";
  if (label !== undefined) {
    requireMeasured(label, ["lines", "style", "width", "height"], "Divider label", "wrapLines or wrapEyebrow");
    const cut = connectorLabelDimensions(label);
    const needed = (across ? cut.width : cut.height) + DIVIDER.minRun * 2;
    if (length < needed) throw new TextFitError(`Divider is too short for its label: it needs ${needed}px, ${DIVIDER.minRun}px of rule each side, and is ${length}px`);
  }
  const end = across ? { x2: x + length, y2: y } : { x2: x, y2: y + length };
  return (
    <g className={primitiveClass("divider", [orientation !== DIVIDER_PROPS.orientation.default && orientation, dashes && "dashed"])}>
      <Connector x1={x} y1={y} {...end} color={color} lineWidth={lineWidth} dash={dash} label={label} textColor={textColor} />
    </g>
  );
}
