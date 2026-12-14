import React from "react";
import { sameHex } from "../color/hex-color.js";
import { PAINT_VARIANTS, accentPaint } from "../color/palette.js";
import { roundCoordinate } from "../layout/coordinates.js";
import { insetRoundedRect, roundedRectPath } from "../layout/polygon.js";
import { centeredBaseline } from "../text/text-blocks.js";
import { FONT_WEIGHTS } from "../text/type-scale.js";
import { useTheme } from "../themes/theme-context.js";
import { ContactShadow, DEPTHS, DepthEdges, FINISHES, FinishOverlay, layerPaint, resolveMaterial } from "./finish.jsx";
import { Icon } from "./icon.jsx";
import { LINE_WIDTHS } from "./lines.js";
import { requireBoolean, requireHexColors, requireIcon, requireMeasured, requireOneOf, requirePosition, requireRadius, requireShortLabel } from "./prop-checks.js";
import { primitiveClass } from "./svg-ids.js";

// Each size sets a status or tag label, the pill's height and padding, and the optional leading dot or icon with its
// gap. md is the default chip; sm suits dense tags beside small text. Logos fill their whole box while icons keep about
// a sixth of theirs as padding, so a logo draws at the smaller logoSize inside the icon's box.
export const PILL_SIZES = Object.freeze({
  sm: Object.freeze({ labelSize: 11, height: 18, paddingX: 7, dotSize: 5, dotGap: 4, iconSize: 12, logoSize: 10, iconGap: 3 }),
  md: Object.freeze({ labelSize: 12, height: 22, paddingX: 10, dotSize: 6, dotGap: 6, iconSize: 14, logoSize: 12, iconGap: 4 }),
});
export const PILL_SIZE_KEYS = Object.freeze(Object.keys(PILL_SIZES));
// A pill's outline's width, the longest label a one-line chip takes, and its measured defaults.
export const PILL = Object.freeze({ borderWidth: LINE_WIDTHS.hairline, maxLength: 32, size: "md", radius: "full" });

// Props a caller chooses (position and the measured pill excluded), as an option schema for generated controls and the
// source of Pill's defaults. An unset color, finish, depth, or backdrop follows the theme.
export const PILL_PROPS = Object.freeze({
  variant: { type: "choice", choices: PAINT_VARIANTS, label: "Variant", optional: true },
  color: { type: "color", label: "Color", optional: true },
  finish: { type: "choice", choices: FINISHES, label: "Finish", optional: true },
  depth: { type: "choice", choices: DEPTHS, label: "Depth", optional: true },
  backdrop: { type: "color", label: "Backdrop", optional: true },
});

// glossy, glass, and raised need room to read; an sm pill is too small for them.
const MIN_FINISH_SIZE = "md";

function pillSize(size) {
  requireOneOf(size, PILL_SIZE_KEYS, "Pill size");
  return PILL_SIZES[size];
}

// Measures a pill so a layout can place it before drawing: width includes the padding and the leading dot or icon. The
// label is one line of at most PILL.maxLength characters. The measured pill carries its size, lead, and corner radius
// ("full" or a number up to half the height, for a squarer tag).
export function measurePill(label, { size = PILL.size, dot = false, icon, radius = PILL.radius, measureText }) {
  const text = requireShortLabel(label, PILL.maxLength, "Pill label");
  const style = pillSize(size);
  requireBoolean(dot, "Pill dot");
  if (dot && icon !== undefined) throw new TypeError("Pill takes a dot or an icon, not both");
  const logo = icon !== undefined && requireIcon(icon, "Pill icon").palette;
  requireRadius(radius, "Pill radius");
  if (radius !== "full" && radius > style.height / 2) throw new RangeError(`Pill radius must be at most half its height, ${style.height / 2}`);
  const textWidth = measureText(text, { size: style.labelSize, weight: FONT_WEIGHTS.bold });
  const lead = dot ? style.dotSize + style.dotGap : icon !== undefined ? style.iconSize + style.iconGap : 0;
  return { label: text, size, dot, icon, logo, radius, width: Math.ceil(style.paddingX * 2 + lead + textWidth), height: style.height };
}

// Draws a measured pill with its top-left corner at x, y: its rounded fill, the label, and the dot or icon when the pill
// was measured with one, painted in color (the theme's accent by default) per variant (PAINT_VARIANTS): the label in the
// accent's shade on its tint, contrasting text on a solid accent, or the shade inside an accent border on the theme's
// surface, the border drawn just inside the edge. finish and depth set the pill's material as on a Badge (glossy needs
// the solid variant); unset, they and variant follow the theme. backdrop is the fill the pill sits on, the theme's
// backdrop (a StyleCard's fill) when unset: a pill painted in exactly that fill would show no shape, so it paints as an
// outline instead.
export function Pill({ pill, x, y, variant, color, finish, depth, backdrop }) {
  const theme = useTheme();
  color ??= theme.colors.accent;
  variant ??= theme.variant;
  backdrop ??= theme.colors.backdrop;
  requireMeasured(pill, ["label", "size", "dot", "logo", "radius", "width", "height"], "Pill pill", "measurePill");
  ({ x, y } = requirePosition({ x, y }, "Pill"));
  requireOneOf(variant, PAINT_VARIANTS, "Pill variant");
  requireHexColors([color], "Pill color");
  if (backdrop !== undefined) requireHexColors([backdrop], "Pill backdrop");
  if (backdrop !== undefined && variant !== "outline" && sameHex(accentPaint(color, variant, theme).fill, backdrop)) variant = "outline";
  // The dot and icon sit in the line of text, so they take the text's color.
  const { fill, border, text } = accentPaint(color, variant, theme);
  const paint = { fill, ink: text, stroke: variant === "outline" ? border : undefined };
  const { labelSize, height, paddingX, dotSize, dotGap, iconSize, logoSize, iconGap } = pillSize(pill.size);
  ({ finish, depth } = resolveMaterial({
    theme, finish, depth, size: pill.size, sizes: PILL_SIZE_KEYS, minSize: MIN_FINISH_SIZE, solid: paint.fill,
    colors: [paint.fill, paint.ink, ...(paint.stroke ? [paint.stroke] : [])], what: "Pill",
  }));
  const rx = pill.radius === "full" ? height / 2 : pill.radius;
  const lead = pill.dot ? dotSize + dotGap : pill.icon !== undefined ? iconSize + iconGap : 0;
  const glyph = pill.icon !== undefined && (pill.logo ? logoSize : iconSize);
  const outline = { x, y, width: pill.width, height, radius: rx };
  const shapeAt = (drop) => roundedRectPath({ ...outline, y: y + drop });
  const borderInset = paint.stroke ? PILL.borderWidth / 2 : 0;
  const body = insetRoundedRect(outline, borderInset);
  const layer = layerPaint(finish, "surface", paint.fill, paint.ink);
  const className = primitiveClass("pill", [
    pill.size, variant !== "tint" && variant, pill.dot && "dot", pill.icon !== undefined && "icon", finish !== "flat" && `finish-${finish}`, depth !== "flat" && `depth-${depth}`,
  ]);
  return (
    <g className={className}>
      {layer.gradient ? <defs>{layer.gradient}</defs> : null}
      <ContactShadow depth={depth} finish={finish} outerAt={shapeAt} box={{ x, y, width: pill.width, height }} />
      <rect x={body.x} y={body.y} width={body.width} height={body.height} rx={body.radius} {...layer.paint} {...(paint.stroke && { stroke: paint.stroke, strokeWidth: PILL.borderWidth })} />
      <FinishOverlay fill={paint.fill} finish={finish} surface={shapeAt(0)} edge={roundedRectPath(insetRoundedRect(outline, borderInset * 2 + 0.5))} />
      <DepthEdges depth={depth} clipKey={["pill", x, y, pill.width, height, rx]} shapeAt={shapeAt} />
      {pill.dot ? <circle cx={x + paddingX + dotSize / 2} cy={y + height / 2} r={dotSize / 2} fill={paint.ink} /> : null}
      {glyph ? <Icon icon={pill.icon} x={roundCoordinate(x + paddingX + (iconSize - glyph) / 2)} y={roundCoordinate(y + (height - glyph) / 2)} size={glyph} color={pill.logo ? undefined : paint.ink} /> : null}
      <text className="diagram-pill-label" x={x + paddingX + lead} y={centeredBaseline(y, { size: labelSize, lineSpacing: height })} fontSize={labelSize} fontWeight={FONT_WEIGHTS.bold} fill={paint.ink}>{pill.label}</text>
    </g>
  );
}
