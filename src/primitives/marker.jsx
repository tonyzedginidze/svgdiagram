import React from "react";
import { contrastRatio } from "../color/hex-color.js";
import { textOn } from "../color/palette.js";
import { roundedRectPath } from "../layout/polygon.js";
import { CAP_HEIGHT, centeredBaseline, measureLines } from "../text/text-blocks.js";
import { TextFitError } from "../text/text-fit-error.js";
import { FONT_WEIGHTS } from "../text/type-scale.js";
import { useTheme } from "../themes/theme-context.js";
import { ContactShadow, DEPTHS, DepthEdges, FINISHES, FinishOverlay, layerPaint, resolveMaterial } from "./finish.jsx";
import { Icon } from "./icon.jsx";
import { LINE_WIDTHS } from "./lines.js";
import { roundCoordinate } from "../layout/coordinates.js";
import { requireColor, requireHexColors, requireIcon, requireMeasured, requireOneOf, requirePosition, requireShortLabel } from "./prop-checks.js";
import { primitiveClass } from "./svg-ids.js";

// Each size sets the white disc's radius, its accent ring's width, and the accent core's radius together. Sizes with a
// labelSize and iconSize have room for a short label or an icon in place of the core.
export const MARKER_SIZES = Object.freeze({
  sm: Object.freeze({ discRadius: 5, ringWidth: 2, coreRadius: 2.5 }),
  md: Object.freeze({ discRadius: 8, ringWidth: 3, coreRadius: 3 }),
  lg: Object.freeze({ discRadius: 13, ringWidth: 3, coreRadius: 5, labelSize: 12, iconSize: 16 }),
});

export const MARKER_SIZE_KEYS = Object.freeze(Object.keys(MARKER_SIZES));
const CONTENT_SIZE_KEYS = MARKER_SIZE_KEYS.filter((size) => MARKER_SIZES[size].labelSize);

// ring is a white disc with an accent ring and core; solid fills the disc in the accent around a white core; hollow is the
// ring without its core; double adds a thin, faint second ring around the ring, with white between them.
export const MARKER_KINDS = Object.freeze(["ring", "solid", "hollow", "double"]);
export const MARKER_DOUBLE_RING = Object.freeze({ gap: 2, lineWidth: LINE_WIDTHS.hairline, opacity: 0.4 });
// On a backdrop the ring blends into (below minContrast), the outer edge of the ring is drawn in the theme's surface, so the
// marker keeps its outline without reaching further; a double marker's own surface gap already separates it.
export const MARKER_CARRIER = Object.freeze({ lineWidth: LINE_WIDTHS.hairline, minContrast: 3 });
// A label is 1 or 2 characters, and its capitals' box clears the inside of the ring by margin.
const LABEL = Object.freeze({ maxLength: 2, margin: 2 });
// glossy, glass, and raised need room to read; only the lg marker has it.
const MIN_FINISH_SIZE = "lg";

// Props a caller chooses (position and the measured label excluded), as an option schema for generated controls and the
// source of Marker's defaults. label and icon need a size with room for them (lg), and a marker holds at most one of them. An unset color,
// finish, depth, or backdrop follows the theme.
export const MARKER_PROPS = Object.freeze({
  size: { type: "choice", choices: MARKER_SIZE_KEYS, label: "Size", default: "md" },
  kind: { type: "choice", choices: MARKER_KINDS, label: "Kind", default: "ring" },
  color: { type: "color", label: "Color", optional: true },
  icon: { type: "icon", label: "Icon", optional: true },
  finish: { type: "choice", choices: FINISHES, label: "Finish", optional: true },
  depth: { type: "choice", choices: DEPTHS, label: "Depth", optional: true },
  backdrop: { type: "color", label: "Backdrop", optional: true },
});

export function markerDimensions(size) {
  requireOneOf(size, MARKER_SIZE_KEYS, "Marker size");
  return MARKER_SIZES[size];
}

function requireKind(kind) {
  requireOneOf(kind, MARKER_KINDS, "Marker kind");
}

const outerRingRadius = ({ discRadius, ringWidth }) => discRadius + ringWidth / 2 + MARKER_DOUBLE_RING.gap + MARKER_DOUBLE_RING.lineWidth / 2;

// How far a marker reaches from its center, strokes included, so a connector can stop at its edge.
export function markerExtent(size, kind = MARKER_PROPS.kind.default) {
  const dimensions = markerDimensions(size);
  requireKind(kind);
  return kind === "double" ? outerRingRadius(dimensions) + MARKER_DOUBLE_RING.lineWidth / 2 : dimensions.discRadius + dimensions.ringWidth / 2;
}

function requireContentSize(size) {
  if (!CONTENT_SIZE_KEYS.includes(size)) throw new RangeError(`Marker label and icon need a size with room for them: ${CONTENT_SIZE_KEYS.join(", ")}`);
}

// A marker label (a number, a letter) measured in the size's bold label type, so the marker can check that it fits inside
// its ring; size must be the marker's, one with room for a label.
export function measureMarkerLabel(label, { size, measureText }) {
  markerDimensions(size);
  requireContentSize(size);
  const { labelSize, discRadius } = MARKER_SIZES[size];
  const text = requireShortLabel(label, LABEL.maxLength, "Marker label");
  return { size, text: measureLines([text], { style: { size: labelSize, weight: FONT_WEIGHTS.bold, lineSpacing: discRadius * 2 }, measureText }) };
}

// The label's capitals' box, centered on the marker, must clear the inside of its ring by LABEL.margin.
function requireLabelFits({ size, text }) {
  const { discRadius, ringWidth } = MARKER_SIZES[size];
  const room = discRadius - ringWidth / 2 - LABEL.margin;
  const reach = Math.hypot(text.width / 2, (text.style.size * CAP_HEIGHT) / 2);
  if (reach > room + 0.01) {
    throw new TextFitError(`Marker label "${text.lines[0]}" is ${roundCoordinate(text.width)}px wide, too wide for the ${size} marker's ring`);
  }
}

function requireContent({ label, icon, size }) {
  if (label === undefined && icon === undefined) return;
  if (label !== undefined && icon !== undefined) throw new TypeError("Marker takes a label or an icon, not both");
  requireContentSize(size);
  if (icon !== undefined) requireIcon(icon, "Marker icon");
  if (label === undefined) return;
  requireMeasured(label, ["size", "text"], "Marker label", "measureMarkerLabel");
  if (label.size !== size) throw new TypeError(`Marker label was measured for size ${label.size}; measure it for ${size}`);
  requireLabelFits(label);
}

const circleAt = ({ x, y, radius }, drop = 0) => roundedRectPath({ x: x - radius, y: y - radius + drop, width: radius * 2, height: radius * 2, radius });

// A point on a line, centered on x and y: by default a disc in the theme's surface color with an accent ring and an accent
// core, the accent being color (the theme's accent unless given). It marks where
// a connector ends or where a milestone sits on a timeline. An lg marker can hold a short label (a number, a letter, from
// measureMarkerLabel, which must fit inside the ring) or an icon in place of its core, in the accent, or in textOn(color) on a solid marker. finish and depth set the disc's
// material as on a Badge (glossy needs the solid kind); unset, they follow the theme. backdrop is the fill the marker sits
// on, the theme's backdrop (a StyleCard's fill) when unset; when the ring blends into it, the ring keeps a surface carrier
// on its outer edge (MARKER_CARRIER). Unset, size and kind take MARKER_PROPS'.
export function Marker({ x, y, size = MARKER_PROPS.size.default, color, kind = MARKER_PROPS.kind.default, label, icon, finish, depth, backdrop }) {
  const theme = useTheme();
  const { surface } = theme.colors;
  color ??= theme.colors.accent;
  backdrop ??= theme.colors.backdrop;
  const dimensions = markerDimensions(size);
  const { discRadius: radius, ringWidth, coreRadius, labelSize, iconSize } = dimensions;
  ({ x, y } = requirePosition({ x, y }, "Marker"));
  requireKind(kind);
  requireContent({ label, icon, size });
  const solid = kind === "solid";
  if (solid || backdrop !== undefined) requireHexColors([color], "Marker color");
  else requireColor(color, "Marker color");
  if (backdrop !== undefined) requireHexColors([backdrop], "Marker backdrop");
  const discFill = solid ? color : surface;
  ({ finish, depth } = resolveMaterial({ theme, finish, depth, size, sizes: MARKER_SIZE_KEYS, minSize: MIN_FINISH_SIZE, solid: discFill, colors: [color], what: "Marker" }));
  const ink = solid ? textOn(color) : color;
  const layer = layerPaint(finish, "surface", discFill, color);
  // The finish paints the disc inside the ring; the contact shadow follows the marker's outermost edge.
  const face = { x, y, radius: solid ? radius + ringWidth / 2 : radius - ringWidth / 2 };
  const outer = { x, y, radius: markerExtent(size, kind) };
  const carrier = backdrop !== undefined && kind !== "double" && contrastRatio(color, backdrop) < MARKER_CARRIER.minContrast
    && contrastRatio(surface, backdrop) > contrastRatio(color, backdrop);
  const content = label !== undefined ? (
    <text className="diagram-marker-label" x={x} y={centeredBaseline(y - radius, { size: labelSize, lineSpacing: radius * 2 })} textAnchor="middle" fontSize={labelSize} fontWeight={FONT_WEIGHTS.bold} fill={ink}>{label.text.lines[0]}</text>
  ) : icon !== undefined ? (
    <Icon icon={icon} x={x - iconSize / 2} y={y - iconSize / 2} size={iconSize} color={requireIcon(icon, "Marker icon").palette ? undefined : ink} />
  ) : kind === "hollow" ? null : (
    <circle cx={x} cy={y} r={coreRadius} fill={solid ? surface : color} />
  );
  return (
    <g className={primitiveClass("marker", [size, kind !== MARKER_PROPS.kind.default && kind, carrier && "carrier", finish !== "flat" && `finish-${finish}`, depth !== "flat" && `depth-${depth}`])}>
      {layer.gradient ? <defs>{layer.gradient}</defs> : null}
      <ContactShadow depth={depth} finish={finish} outerAt={(drop) => circleAt(outer, drop)} box={{ x: x - outer.radius, y: y - outer.radius, width: outer.radius * 2, height: outer.radius * 2 }} />
      {kind === "double" ? (
        <circle cx={x} cy={y} r={outerRingRadius(dimensions)} fill={surface} stroke={color} strokeOpacity={MARKER_DOUBLE_RING.opacity} strokeWidth={MARKER_DOUBLE_RING.lineWidth} />
      ) : null}
      {solid ? <circle cx={x} cy={y} r={radius + ringWidth / 2} {...layer.paint} /> : <circle cx={x} cy={y} r={radius} {...layer.paint} stroke={color} strokeWidth={ringWidth} />}
      <FinishOverlay fill={discFill} finish={finish} surface={circleAt(face)} edge={circleAt({ ...face, radius: face.radius - 0.5 })} />
      <DepthEdges depth={depth} clipKey={["marker", x, y, face.radius]} shapeAt={(drop) => circleAt(face, drop)} />
      {carrier ? <circle className="diagram-marker-carrier" cx={x} cy={y} r={outer.radius - MARKER_CARRIER.lineWidth / 2} fill="none" stroke={surface} strokeWidth={MARKER_CARRIER.lineWidth} /> : null}
      {content}
    </g>
  );
}
