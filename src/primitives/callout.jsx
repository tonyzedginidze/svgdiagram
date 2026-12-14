import React from "react";
import { roundCoordinate } from "../layout/coordinates.js";
import { TITLE_BLOCK_STYLE, wrapTitleBlock } from "../text/text-blocks.js";
import { useTheme } from "../themes/theme-context.js";
import { CONNECTOR, CONNECTOR_ROUTES, Connector, connectorArrivalDirection } from "./connector.jsx";
import { DASHES, LINE_WIDTHS } from "./lines.js";
import { MARKER_SIZE_KEYS, Marker, markerExtent } from "./marker.jsx";
import { dashPattern, requireColor, requireHexColors, requireMeasured, requireOneOf, requirePosition, requirePositive, requireText } from "./prop-checks.js";
import { primitiveClass } from "./svg-ids.js";
import { TitleBlock } from "./text-lines.jsx";

// The leader leaves the text gap away from its edge, level with the middle of the title's first line.
export const CALLOUT = Object.freeze({ gap: 12 });
// marker={true}'s settings: a small marker, quiet beside the label it answers to.
export const CALLOUT_MARKER = Object.freeze({ size: "sm" });
// left puts the label to the left of its anchor, right to the right of it.
export const CALLOUT_SIDES = Object.freeze(["left", "right"]);
// straight runs directly to the anchor; elbow turns twice at right angles through the midpoint; curve is an S-shaped cubic.
export const CALLOUT_ROUTES = Object.freeze(CONNECTOR_ROUTES.filter((route) => ["straight", "elbow", "curve"].includes(route)));

// Props a caller chooses (positions, side, and the measured callout excluded), as an option schema for generated controls
// and the source of Callout's defaults. marker here is the boolean form; an object ({ size }) sets its size. Unset colors
// follow the theme, and an unset dash draws a solid leader.
export const CALLOUT_PROPS = Object.freeze({
  route: { type: "choice", choices: CALLOUT_ROUTES, label: "Route", default: "straight" },
  marker: { type: "boolean", label: "Marker", default: false },
  dash: { type: "choice", choices: Object.keys(DASHES), label: "Dash", optional: true },
  lineWidth: { type: "number", min: LINE_WIDTHS.hairline, max: LINE_WIDTHS.regular, step: 0.5, label: "Line width", default: LINE_WIDTHS.light },
  color: { type: "color", label: "Marker color", optional: true },
  lineColor: { type: "color", label: "Line color", optional: true },
  textColor: { type: "color", label: "Text color", optional: true },
  mutedColor: { type: "color", label: "Muted color", optional: true },
});

function calloutMarker(marker) {
  if (marker === undefined || marker === false) return null;
  if (marker === true) return CALLOUT_MARKER;
  if (marker === null || typeof marker !== "object" || Array.isArray(marker)) throw new TypeError("Callout marker must be true, false, or { size, backdrop }");
  const settings = { ...CALLOUT_MARKER, ...marker };
  requireOneOf(settings.size, MARKER_SIZE_KEYS, "Callout marker size");
  if (settings.backdrop !== undefined) requireHexColors([settings.backdrop], "Callout marker backdrop");
  return settings;
}

// Wraps a callout's title and optional description to maxWidth and measures it: width includes the gap before the leader,
// and lineY is how far below the text's top the leader meets it.
export function measureCallout({ title, description }, { maxWidth, wordCap = maxWidth, measureText, style = TITLE_BLOCK_STYLE }) {
  requirePositive(maxWidth, "Callout maxWidth");
  requirePositive(wordCap, "Callout wordCap");
  if (wordCap < maxWidth) throw new RangeError(`Callout wordCap must be at least maxWidth, ${maxWidth}px`);
  title = requireText(title, "Callout title");
  if (description !== undefined) description = requireText(description, "Callout description");
  const text = wrapTitleBlock({ title, description }, { maxWidth, wordCap, measureText, style });
  return { text, width: text.width + CALLOUT.gap, height: text.height, lineY: text.title.style.lineSpacing / 2 };
}

// A callout from measureCallout with its top at y and its edge nearest the anchor at x, where the leader leaves level with
// the title's first line: on the left side the label ends gap before x, on the right it starts gap after it. The leader
// stops at the anchor or the edge of its marker, never back across its own label. An optional marker (true, or { size,
// backdrop }, a Marker size and the fill under the anchor when the label sits elsewhere) sits in color (the theme's accent
// by default). Unset, the leader takes the theme's structure-line color
// and the text its strong and muted colors, and every prop with a default takes CALLOUT_PROPS'.
export function Callout({
  callout, x, y, side, anchorX, anchorY, route = CALLOUT_PROPS.route.default, marker = CALLOUT_PROPS.marker.default, color, lineColor,
  lineWidth = CALLOUT_PROPS.lineWidth.default, dash, textColor, mutedColor,
}) {
  const { colors } = useTheme();
  lineColor ??= colors.line;
  textColor ??= colors.strong;
  mutedColor ??= colors.muted;
  ({ x, y, anchorX, anchorY } = requirePosition({ x, y, anchorX, anchorY }, "Callout"));
  requireMeasured(callout, ["text", "width", "height", "lineY"], "Callout callout", "measureCallout");
  requireOneOf(side, CALLOUT_SIDES, "Callout side");
  requireOneOf(route, CALLOUT_ROUTES, "Callout route");
  requireColor(lineColor, "Callout lineColor");
  requirePositive(lineWidth, "Callout lineWidth");
  dashPattern(dash, "Callout dash");
  requireColor(textColor, "Callout textColor");
  requireColor(mutedColor, "Callout mutedColor");
  const left = side === "left";
  if (left ? anchorX < x : anchorX > x) {
    throw new RangeError(`Callout anchorX must be ${left ? "at or right of" : "at or left of"} x for a label on the ${side}, or the leader crosses its label`);
  }
  marker = calloutMarker(marker);
  if (marker) {
    color ??= colors.accent;
    requireColor(color, "Callout color");
  } else if (color !== undefined) throw new TypeError("Callout color paints its marker; give a marker");
  const lineY = roundCoordinate(y + callout.lineY);
  let endX = anchorX, endY = anchorY;
  if (marker) {
    const reach = markerExtent(marker.size);
    const dx = anchorX - x, dy = anchorY - lineY;
    const room = route === "straight" || dx === 0 ? Math.hypot(dx, dy) : Math.abs(dx);
    if (room <= reach) throw new RangeError("Callout leader needs enough room to stop before its marker");
    const [ux, uy] = connectorArrivalDirection({ x1: x, y1: lineY, x2: anchorX, y2: anchorY, route, orientation: CONNECTOR.orientation });
    endX = roundCoordinate(anchorX - ux * reach);
    endY = roundCoordinate(anchorY - uy * reach);
  }
  return (
    <g className={primitiveClass("callout", [side, route !== CALLOUT_PROPS.route.default && route, marker && "marker", dash !== undefined && "dashed"])}>
      <TitleBlock titleBlock={callout.text} x={left ? x - CALLOUT.gap : x + CALLOUT.gap} y={y} anchor={left ? "end" : "start"} textColor={textColor} mutedColor={mutedColor} />
      <Connector x1={x} y1={lineY} x2={endX} y2={endY} route={route} color={lineColor} lineWidth={lineWidth} dash={dash} />
      {marker ? <Marker x={anchorX} y={anchorY} size={marker.size} color={color} backdrop={marker.backdrop} /> : null}
    </g>
  );
}
