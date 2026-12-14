import React from "react";
import { PAINT_VARIANTS, STATUS_TONES, STATUS_TONE_IDS, accentPaint, textOn } from "../color/palette.js";
import { roundCoordinate } from "../layout/coordinates.js";
import { insetRoundedRect, roundedPolygonPath, roundedRectPath } from "../layout/polygon.js";
import { evenAngles, pointOnCircle } from "../layout/radial.js";
import { CAP_HEIGHT, centeredBaseline, measureLines } from "../text/text-blocks.js";
import { TextFitError } from "../text/text-fit-error.js";
import { FONT_WEIGHTS } from "../text/type-scale.js";
import { useTheme } from "../themes/theme-context.js";
import { ContactShadow, DEPTHS, DepthEdges, FINISHES, FinishOverlay, layerPaint, resolveMaterial } from "./finish.jsx";
import { Icon } from "./icon.jsx";
import { LINE_WIDTHS } from "./lines.js";
import {
  requireBoolean, requireHexColors, requireIcon, requireMeasured, requireOneOf, requirePosition, requireRadius, requireShortLabel, requireWholeNumber,
} from "./prop-checks.js";
import { primitiveClass } from "./svg-ids.js";

// Each size sets the badge, its icon, logo, or label, the shell inset, and the default corner radius together. Logos fill
// their whole box while icons keep about a sixth of theirs as padding, so logos draw smaller to keep the same margin. A
// wide logo (a wordmark) instead spans the widest box of its shape that clears the surface's edge by contentMargin.
export const BADGE_SIZES = Object.freeze({
  xs: Object.freeze({ badgeSize: 20, iconSize: 12, logoSize: 10, contentMargin: 2, labelSize: 10, inset: 2, innerSize: 16, radius: 6 }),
  sm: Object.freeze({ badgeSize: 28, iconSize: 16, logoSize: 12, contentMargin: 3, labelSize: 12, inset: 3, innerSize: 22, radius: 8 }),
  md: Object.freeze({ badgeSize: 36, iconSize: 20, logoSize: 16, contentMargin: 3, labelSize: 14, inset: 4, innerSize: 28, radius: 10 }),
  lg: Object.freeze({ badgeSize: 48, iconSize: 26, logoSize: 20, contentMargin: 3, labelSize: 16, inset: 5, innerSize: 38, radius: 12 }),
  xl: Object.freeze({ badgeSize: 64, iconSize: 36, logoSize: 28, contentMargin: 3, labelSize: 22, inset: 7, innerSize: 50, radius: 16 }),
});
// A logo at least this much wider than tall is a wordmark.
const WIDE_LOGO_ASPECT = 1.4;

export const BADGE_SIZE_KEYS = Object.freeze(Object.keys(BADGE_SIZES));

// The count overlay per badge size: its height (a one-digit count is a circle), its width with two digits, its label
// size, and the diameter of a status dot.
export const BADGE_COUNT_SIZES = Object.freeze({
  xs: Object.freeze({ height: 14, wideWidth: 20, labelSize: 9, dotSize: 8 }),
  sm: Object.freeze({ height: 16, wideWidth: 22, labelSize: 10, dotSize: 8 }),
  md: Object.freeze({ height: 16, wideWidth: 22, labelSize: 10, dotSize: 10 }),
  lg: Object.freeze({ height: 18, wideWidth: 26, labelSize: 11, dotSize: 12 }),
  xl: Object.freeze({ height: 22, wideWidth: 30, labelSize: 13, dotSize: 14 }),
});
// The largest count, two digits, and the ring in the theme's surface color that separates the count from the badge it
// overlaps.
export const BADGE_COUNT = Object.freeze({ max: 99, ringWidth: 2 });

// Border styles outline the badge's outermost shape: none leaves it bare, neutral uses the theme's quiet rule color, and
// subtle and strong use the accent.
const BORDER_PAINT = Object.freeze({
  none: Object.freeze({ borderWidth: 0, borderOpacity: 0 }),
  neutral: Object.freeze({ borderWidth: LINE_WIDTHS.hairline, borderOpacity: 1 }),
  subtle: Object.freeze({ borderWidth: LINE_WIDTHS.hairline, borderOpacity: 0.35 }),
  strong: Object.freeze({ borderWidth: LINE_WIDTHS.regular, borderOpacity: 0.85 }),
});

export const BADGE_BORDER_STYLES = Object.freeze(Object.keys(BORDER_PAINT));

// tint sets the content on the accent's pale tint; solid fills the surface with the accent (accentPaint). A badge has no
// outline variant: its shell already edges it.
export const BADGE_VARIANTS = Object.freeze(PAINT_VARIANTS.filter((variant) => variant !== "outline"));
// square is a rounded square (round with radius "full"); hexagon is a pointy-top hexagon centered in the same box.
export const BADGE_SHAPES = Object.freeze(["square", "hexagon"]);
// A hexagon's corners default to half the size's radius token, since its wider corners read rounder. apothem is the
// center-to-side distance per unit of circumradius, cornerInset how much a corner's rounding shrinks per pixel of inset,
// and countReach how far right and up from the center the diagonal meets the upper-right side.
const HEXAGON = Object.freeze({ rounding: 0.5, apothem: Math.sqrt(3) / 2, cornerInset: 1 / Math.sqrt(3), countReach: (3 - Math.sqrt(3)) / 2 });
// glossy, glass, and raised need room to read; below md they smear.
const MIN_FINISH_SIZE = "md";
// A label is up to 3 characters, and its capitals' box clears the surface's edge by margin: less than a logo's, since
// glyphs leave their box's corners empty.
const LABEL = Object.freeze({ maxLength: 3, margin: 1 });
// A decorative ring is a quiet hairline at opacity; a status ring is wider and full strength so the tone reads at small
// sizes.
const RING = Object.freeze({ lineWidth: LINE_WIDTHS.hairline, opacity: 0.6, statusLineWidth: LINE_WIDTHS.regular });
// The width of the ring drawn just inside the surface's edge around a label: a status ring on a badge without a shell
// (with one, it is the badge's outer edge), or a decorative ring.
function innerRingWidth({ status, ring, shell }) {
  if (status !== undefined) return shell ? 0 : RING.statusLineWidth;
  return ring ? RING.lineWidth : 0;
}

// Props a caller chooses (position and the measured label excluded), as an option schema for generated controls and the
// source of Badge's defaults. A badge shows exactly one of icon or label; an unset radius follows the size, an unset color,
// variant, finish, or depth follows the theme.
export const BADGE_PROPS = Object.freeze({
  icon: { type: "icon", label: "Icon", optional: true },
  size: { type: "choice", choices: BADGE_SIZE_KEYS, label: "Size", default: "lg" },
  shape: { type: "choice", choices: BADGE_SHAPES, label: "Shape", default: "square" },
  color: { type: "color", label: "Color", optional: true },
  variant: { type: "choice", choices: BADGE_VARIANTS, label: "Variant", optional: true },
  shell: { type: "boolean", label: "Shell", default: true },
  radius: { type: "number", min: 0, max: 32, step: 1, literals: ["full"], label: "Radius", optional: true },
  borderStyle: { type: "choice", choices: BADGE_BORDER_STYLES, label: "Border", default: "neutral" },
  finish: { type: "choice", choices: FINISHES, label: "Finish", optional: true },
  depth: { type: "choice", choices: DEPTHS, label: "Depth", optional: true },
  ring: { type: "boolean", label: "Ring", default: false },
  status: { type: "choice", choices: STATUS_TONE_IDS, label: "Status ring", optional: true },
  count: { type: "number", min: 0, max: BADGE_COUNT.max, step: 1, literals: ["dot"], label: "Count", optional: true },
  countColor: { type: "color", label: "Count color", optional: true },
});

// The finish and depth a badge of the size draws in (resolveMaterial), for its color and variant: a logo's surface stays
// flat, so only a non-logo fill decides glossy. what names the primitive the caller used (Badge, or Avatar drawing one).
export function badgeMaterial({ theme, finish, depth, size, color, variant, shell, logo, what }) {
  const paint = accentPaint(color, variant, theme);
  return resolveMaterial({
    theme, finish, depth, size, sizes: BADGE_SIZE_KEYS, minSize: MIN_FINISH_SIZE, solid: logo ? undefined : paint.fill,
    colors: [color, paint.fill, ...(shell ? [theme.colors.surface] : [])], what,
  });
}

export function badgeDimensions(size) {
  requireOneOf(size, BADGE_SIZE_KEYS, "Badge size");
  return BADGE_SIZES[size];
}

// Already checked label text measured for a badge of size in bold type of fontSize, the form Badge draws a label from.
export function badgeLabelBlock(text, { size, fontSize, measureText }) {
  const { badgeSize } = badgeDimensions(size);
  return { size, text: measureLines([text], { style: { size: fontSize, weight: FONT_WEIGHTS.bold, lineSpacing: badgeSize }, measureText }) };
}

// A badge label (a step number, a letter, a short code of up to 3 characters) measured in the size's bold label type, so
// the badge can check that it fits; size must be the badge's.
export function measureBadgeLabel(label, { size, measureText }) {
  const { labelSize } = badgeDimensions(size);
  return badgeLabelBlock(requireShortLabel(label, LABEL.maxLength, "Badge label"), { size, fontSize: labelSize, measureText });
}

function requireContent(icon, label, size) {
  if ((icon === undefined) === (label === undefined)) throw new TypeError("Badge needs exactly one of icon or label");
  if (label === undefined) return;
  requireMeasured(label, ["size", "text"], "Badge label", "measureBadgeLabel");
  if (label.size !== size) throw new TypeError(`Badge label was measured for size ${label.size}; measure it for ${size}`);
}

function requireCount(count, countColor) {
  if (count === undefined) {
    if (countColor !== undefined) throw new TypeError("Badge countColor needs a count");
    return;
  }
  if (count !== "dot") requireWholeNumber(count, { min: 0, max: BADGE_COUNT.max }, "Badge count");
  if (countColor !== undefined) requireHexColors([countColor], "Badge countColor");
}

// A status ring replaces the ring, and a logo draws its own tint ring, so neither takes ring. On a badge
// with a shell the status ring is its outer edge, so it takes the default border and no other.
function requireRing({ ring, status, logo, shell, borderStyle }) {
  requireBoolean(ring, "Badge ring");
  if (status !== undefined) requireOneOf(status, STATUS_TONE_IDS, "Badge status");
  if (status !== undefined && ring) throw new TypeError("Badge takes a status or a ring, not both");
  if (status !== undefined && shell && borderStyle !== BADGE_PROPS.borderStyle.default) {
    throw new TypeError(`Badge status draws the shell's border; leave borderStyle ${BADGE_PROPS.borderStyle.default}`);
  }
  if (logo && ring) throw new TypeError("Badge ring is drawn by its logo already; leave ring unset");
}

function cornerRadius(radius, badgeSize) {
  requireRadius(radius, "Badge radius");
  if (radius === "full") return badgeSize / 2;
  if (radius > badgeSize / 2) throw new RangeError(`Badge radius must be at most half its size, ${badgeSize / 2}`);
  return radius;
}

// The width of the widest box of an aspect, centered in a surface of size and corner radius rx, that clears the surface's
// edge (straight sides and rounded corners alike) by margin, and is never taller than maxHeight. A round surface is the
// case where the corner radius is half the size.
function widestBox(aspect, { size, rx, margin, maxHeight }) {
  const half = size / 2 - margin;
  const radius = Math.max(0, rx - margin);
  const straight = half - radius;
  const maxHalfHeight = Math.min(half, maxHeight / 2);
  let halfWidth = Math.min(half, maxHalfHeight * aspect);
  if (halfWidth > straight && halfWidth / aspect > straight) {
    const slope = 1 + 1 / aspect;
    const curve = 1 + 1 / aspect ** 2;
    halfWidth = Math.min(halfWidth, (straight * slope + Math.sqrt((straight * slope) ** 2 - curve * (2 * straight ** 2 - radius ** 2))) / curve);
  }
  return roundCoordinate(halfWidth * 2);
}

// The same for a pointy-top hexagon of circumradius radius: the box stays inside the flat sides and under the slanted
// edges of the hexagon inset by margin.
function widestBoxInHexagon(aspect, { radius, margin, maxHeight }) {
  const inner = radius - margin / HEXAGON.apothem;
  const side = inner * HEXAGON.apothem;
  const halfWidth = Math.min(side, (maxHeight / 2) * aspect, inner / (1 / aspect + inner / (2 * side)));
  return roundCoordinate(halfWidth * 2);
}

// The surface a badge's content sits on: its corner radius rx, and for a rounded square its side and corner radius, for a
// hexagon its circumradius. widest(aspect, { margin, maxHeight }) is the widest box of an aspect it holds.
function badgeSurface({ size, shape, shell, radius }) {
  const { badgeSize, inset, innerSize, radius: sizeRadius } = BADGE_SIZES[size];
  const rx = cornerRadius(radius ?? (shape === "hexagon" ? sizeRadius * HEXAGON.rounding : sizeRadius), badgeSize);
  if (shape === "hexagon") {
    const surfaceRadius = badgeSize / 2 - (shell ? inset : 0) / HEXAGON.apothem;
    return { rx, surfaceRadius, widest: (aspect, room) => widestBoxInHexagon(aspect, { radius: surfaceRadius, ...room }) };
  }
  const surfaceSize = shell ? innerSize : badgeSize;
  const surfaceRx = !shell ? rx : radius === "full" ? innerSize / 2 : Math.max(0, Math.min(rx - inset, innerSize / 2));
  return { rx, surfaceSize, surfaceRx, widest: (aspect, room) => widestBox(aspect, { size: surfaceSize, rx: surfaceRx, ...room }) };
}

// The largest internal type up to the measured label's size that clears the surface and its ring.
export function badgeLabelFontSize(label, { shape, shell, radius, ring, status }) {
  const { size, text } = label;
  const capHeight = text.style.size * CAP_HEIGHT;
  const margin = LABEL.margin + innerRingWidth({ status, ring, shell });
  const room = badgeSurface({ size, shape, shell, radius }).widest(text.width / capHeight, { margin, maxHeight: Infinity });
  return Math.min(text.style.size, Math.floor(text.style.size * room / text.width * 100) / 100);
}

// Throws unless the measured capitals clear the surface and its ring; explicit badge labels retain their type.
export function requireBadgeLabelFits(label, { shape, shell, radius, ring, status }, what) {
  const { size, text } = label;
  const capHeight = text.style.size * CAP_HEIGHT;
  const margin = LABEL.margin + innerRingWidth({ status, ring, shell });
  const room = badgeSurface({ size, shape, shell, radius }).widest(text.width / capHeight, { margin, maxHeight: capHeight });
  if (room + 0.01 < text.width) {
    throw new TextFitError(`${what} "${text.lines[0]}" is ${roundCoordinate(text.width)}px wide; a ${size} badge holds ${roundCoordinate(room)}px`);
  }
}

function logoWidth([, , width, height], logoSize, wideWidth) {
  const aspect = width / height;
  return aspect < WIDE_LOGO_ASPECT ? logoSize : Math.max(logoSize, wideWidth(aspect));
}

function outlineStroke(borderStyle, color, rule) {
  requireOneOf(borderStyle, BADGE_BORDER_STYLES, "Badge borderStyle");
  if (borderStyle === "none") return {};
  const { borderWidth, borderOpacity } = BORDER_PAINT[borderStyle];
  return { stroke: borderStyle === "neutral" ? rule : color, strokeWidth: borderWidth, strokeOpacity: borderOpacity };
}

// A ring's stroke; a hairline ring leaves strokeWidth at SVG's default of 1.
function ringStroke(ring) {
  return { fill: "none", stroke: ring.color, strokeOpacity: ring.opacity, ...(ring.lineWidth !== RING.lineWidth && { strokeWidth: ring.lineWidth }) };
}

function hexagonPath({ cx, cy, radius, rounding }) {
  return roundedPolygonPath(evenAngles(6).map((angle) => pointOnCircle({ cx, cy, radius, angle })), rounding);
}

// The shell, surface, and ring of a rounded square, the outlines its finish and depth follow, and where its top-right
// corner meets the diagonal. outerAt and surfaceAt shift an outline down by drop; edgeAt insets the surface's.
function squareShapes({ x, y, badgeSize, rx, surfaceSize, surfaceRx, hasShell, inset, surfacePaint, shellPaint, outline, ring, edgeRing }) {
  const surfaceInset = hasShell ? inset : 0;
  const outerRect = { x, y, width: badgeSize, height: badgeSize, radius: rx };
  const edgeRect = edgeRing ? insetRoundedRect(outerRect, edgeRing.lineWidth / 2) : null;
  const surface = { x: roundCoordinate(x + surfaceInset), y: roundCoordinate(y + surfaceInset), width: surfaceSize, height: surfaceSize, rx: surfaceRx, ry: surfaceRx };
  const surfaceRect = { x: surface.x, y: surface.y, width: surfaceSize, height: surfaceSize, radius: surfaceRx };
  const ringRect = ring ? insetRoundedRect(surfaceRect, ring.lineWidth / 2) : null;
  const surfaceAt = (drop) => roundedRectPath({ ...surfaceRect, y: surface.y + drop });
  const edgeAt = (distance) => roundedRectPath(insetRoundedRect(surfaceRect, distance));
  const cornerReach = rx * (1 - Math.SQRT1_2);
  return {
    surfaceAt,
    edgeAt,
    outerAt: hasShell ? (drop) => roundedRectPath({ ...outerRect, y: y + drop }) : surfaceAt,
    clipKey: [surface.x, surface.y, surface.width, surface.rx],
    corner: [roundCoordinate(x + badgeSize - cornerReach), roundCoordinate(y + cornerReach)],
    shell: hasShell ? <rect className="diagram-badge-shell" x={x} y={y} width={badgeSize} height={badgeSize} rx={rx} ry={rx} {...shellPaint} {...outline} /> : null,
    edgeRing: edgeRing ? (
      <rect
        className="diagram-badge-status"
        x={edgeRect.x}
        y={edgeRect.y}
        width={edgeRect.width}
        height={edgeRect.height}
        rx={edgeRect.radius}
        ry={edgeRect.radius}
        {...ringStroke(edgeRing)}
      />
    ) : null,
    surface: <rect className="diagram-badge-surface" {...surface} {...surfacePaint} {...(hasShell ? {} : outline)} />,
    ring: ring ? (
      <rect
        className="diagram-badge-ring"
        x={ringRect.x}
        y={ringRect.y}
        width={ringRect.width}
        height={ringRect.height}
        rx={ringRect.radius}
        ry={ringRect.radius}
        {...ringStroke(ring)}
      />
    ) : null,
  };
}

// The same parts of a hexagon: each inner outline is inset perpendicular to the sides, so it stays concentric.
function hexagonShapes({ x, y, badgeSize, rx: rounding, hasShell, inset, surfacePaint, shellPaint, outline, ring, edgeRing }) {
  const center = badgeSize / 2;
  const [cx, cy] = [roundCoordinate(x + center), roundCoordinate(y + center)];
  const at = (distance) => ({ cx, cy, radius: center - distance / HEXAGON.apothem, rounding: Math.max(0, rounding - distance * HEXAGON.cornerInset) });
  const surfaceInset = hasShell ? inset : 0;
  const surface = at(surfaceInset);
  const surfaceAt = (drop) => hexagonPath({ ...surface, cy: cy + drop });
  const reach = center * HEXAGON.countReach;
  return {
    surfaceAt,
    edgeAt: (distance) => hexagonPath(at(surfaceInset + distance)),
    outerAt: (drop) => hexagonPath({ ...at(0), cy: cy + drop }),
    clipKey: ["hexagon", cx, cy, roundCoordinate(surface.radius)],
    corner: [roundCoordinate(cx + reach), roundCoordinate(cy - reach)],
    shell: hasShell ? <path className="diagram-badge-shell" d={hexagonPath(at(0))} {...shellPaint} {...outline} /> : null,
    edgeRing: edgeRing ? <path className="diagram-badge-status" d={hexagonPath(at(edgeRing.lineWidth / 2))} {...ringStroke(edgeRing)} /> : null,
    surface: <path className="diagram-badge-surface" d={hexagonPath(surface)} {...surfacePaint} {...(hasShell ? {} : outline)} />,
    ring: ring ? (
      <path className="diagram-badge-ring" d={hexagonPath(at(surfaceInset + ring.lineWidth / 2))} {...ringStroke(ring)} />
    ) : null,
  };
}

// A count (up to two digits) or a status dot centered on the badge's top-right edge, ringed in ringColor (the theme's
// surface color) so it separates from the badge it overlaps.
function CountOverlay({ count, center: [cx, cy], size, color, ringColor }) {
  const { height, wideWidth, labelSize, dotSize } = BADGE_COUNT_SIZES[size];
  if (count === "dot") {
    return (
      <g className="diagram-badge-count">
        <circle cx={cx} cy={cy} r={dotSize / 2 + BADGE_COUNT.ringWidth} fill={ringColor} />
        <circle cx={cx} cy={cy} r={dotSize / 2} fill={color} />
      </g>
    );
  }
  const width = count > 9 ? wideWidth : height;
  const [left, top] = [roundCoordinate(cx - width / 2), roundCoordinate(cy - height / 2)];
  const { ringWidth } = BADGE_COUNT;
  const outer = height / 2 + ringWidth;
  return (
    <g className="diagram-badge-count">
      <rect x={roundCoordinate(left - ringWidth)} y={roundCoordinate(top - ringWidth)} width={width + ringWidth * 2} height={height + ringWidth * 2} rx={outer} ry={outer} fill={ringColor} />
      <rect x={left} y={top} width={width} height={height} rx={height / 2} ry={height / 2} fill={color} />
      <text x={cx} y={centeredBaseline(top, { size: labelSize, lineSpacing: height })} textAnchor="middle" fontSize={labelSize} fontWeight={FONT_WEIGHTS.bold} fill={textOn(color)}>{count}</text>
    </g>
  );
}

// A badge: by default a shell in the theme's surface color around an inset colored surface with concentric corners, and a
// centered icon or short label (a step number, a letter, from measureBadgeLabel, which must fit inside the surface),
// painted in color (the theme's accent by default) per variant (the theme's by default): the content on the accent's
// tint, or a solid accent surface with contrasting content. shape="hexagon" draws the same parts as a pointy-top hexagon. shell={false} makes the
// colored surface the whole badge. finish sets the material (flat, gradient, glossy on a solid fill, or glass over a
// colored ground) and depth recesses (inset) or raises it, all from shapes, gradients, and clips, since SVG filters are
// not allowed; unset, both follow the theme. ring adds a thin, quiet accent ring just inside the surface's edge. status
// draws a wider ring in a status tone instead: on the shell's outer edge in place of its border, clear of the content, or just inside the surface's edge without a shell. A brand logo or an emoji in its own
// colors would clash with the tint, so its surface is the flat surface color (only the shell takes the finish) and the
// tint becomes a full-strength ring instead (a status ring without a shell replaces it, and ring is not taken); a wide
// logo grows to the width its surface allows. count overlays a number up to 99, or a status dot with "dot", on the
// top-right edge in countColor (color by default), reaching past the badge's box. Unset, every prop with a default takes
// BADGE_PROPS'.
export function Badge({
  icon, label, size = BADGE_PROPS.size.default, shape = BADGE_PROPS.shape.default, x, y, color, variant,
  shell = BADGE_PROPS.shell.default, radius, borderStyle = BADGE_PROPS.borderStyle.default, finish, depth, ring = BADGE_PROPS.ring.default,
  status, count, countColor,
}) {
  const theme = useTheme();
  const { surface, rule } = theme.colors;
  color ??= theme.colors.accent;
  variant ??= theme.variant;
  const { badgeSize, iconSize, logoSize, contentMargin, inset, innerSize } = badgeDimensions(size);
  ({ x, y } = requirePosition({ x, y }, "Badge"));
  requireOneOf(shape, BADGE_SHAPES, "Badge shape");
  if (shape === "hexagon" && radius === "full") throw new RangeError("A hexagon badge cannot take a full radius; use the square shape for a round badge");
  requireContent(icon, label, size);
  requireHexColors([color], "Badge color");
  requireOneOf(variant, BADGE_VARIANTS, "Badge variant");
  requireBoolean(shell, "Badge shell");
  const resolved = icon !== undefined && requireIcon(icon, "Badge icon");
  const logo = resolved && resolved.palette;
  requireRing({ ring, status, logo, shell, borderStyle });
  requireCount(count, countColor);
  if (label !== undefined) requireBadgeLabelFits(label, { shape, shell, radius, ring, status }, "Badge label");

  const paint = accentPaint(color, variant, theme);
  ({ finish, depth } = badgeMaterial({ theme, finish, depth, size, color, variant, shell, logo, what: "Badge" }));
  const statusRing = status !== undefined && { color: STATUS_TONES[status], opacity: 1, lineWidth: RING.statusLineWidth };
  const ringPaint = statusRing && !shell ? statusRing
    : logo ? { color: accentPaint(color, "tint", theme).fill, opacity: 1, lineWidth: RING.lineWidth } : ring && { color, opacity: RING.opacity, lineWidth: RING.lineWidth };
  const edgeRing = statusRing && shell ? statusRing : null;
  const surfaceShape = badgeSurface({ size, shape, shell, radius });
  const outline = edgeRing ? {} : outlineStroke(borderStyle, color, rule);
  const surfaceFinish = logo ? "flat" : finish;
  const surfaceLayer = layerPaint(surfaceFinish, "surface", logo ? theme.colors.logoSurface : paint.fill, color);
  const shellLayer = shell ? layerPaint(finish, "shell", surface, color) : null;
  const gradients = [shellLayer?.gradient, surfaceLayer.gradient].filter(Boolean);
  const parts = {
    x, y, badgeSize, ...surfaceShape, hasShell: shell, inset, innerSize, surfacePaint: surfaceLayer.paint, shellPaint: shellLayer?.paint, outline, ring: ringPaint, edgeRing,
  };
  const shapes = shape === "hexagon" ? hexagonShapes(parts) : squareShapes(parts);
  const center = badgeSize / 2;
  const contentSize = logo ? logoWidth(resolved.viewBox, logoSize, (aspect) => surfaceShape.widest(aspect, { margin: contentMargin, maxHeight: logoSize })) : iconSize;
  const className = primitiveClass("badge", [
    size, shape !== BADGE_PROPS.shape.default && shape, variant !== "tint" && variant,
    borderStyle !== BADGE_PROPS.borderStyle.default && `border-${borderStyle}`, !shell && "bare", ring && "ring", status !== undefined && `status-${status}`,
    count !== undefined && "count", finish !== "flat" && `finish-${finish}`, depth !== "flat" && `depth-${depth}`,
  ]);

  return (
    <g className={className}>
      {gradients.length ? <defs>{gradients}</defs> : null}
      <ContactShadow depth={depth} finish={finish} outerAt={shapes.outerAt} box={{ x, y, width: badgeSize, height: badgeSize }} />
      {shapes.shell}
      {shapes.edgeRing}
      {shapes.surface}
      <FinishOverlay fill={paint.fill} finish={surfaceFinish} surface={shapes.surfaceAt(0)} edge={shapes.edgeAt(0.5)} />
      <DepthEdges depth={depth} clipKey={["badge", ...shapes.clipKey]} shapeAt={shapes.surfaceAt} />
      {shapes.ring}
      {icon !== undefined ? (
        <Icon icon={icon} x={x + center - contentSize / 2} y={y + center - contentSize / 2} size={contentSize} color={logo ? undefined : paint.icon} />
      ) : (
        <text className="diagram-badge-label" x={roundCoordinate(x + center)} y={centeredBaseline(y, label.text.style)} textAnchor="middle" fontSize={label.text.style.size} fontWeight={FONT_WEIGHTS.bold} fill={paint.text}>{label.text.lines[0]}</text>
      )}
      {count !== undefined ? <CountOverlay count={count} center={shapes.corner} size={size} color={countColor ?? color} ringColor={surface} /> : null}
    </g>
  );
}
