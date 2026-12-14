import React from "react";
import { roundCoordinate } from "../layout/coordinates.js";
import { insetRoundedRect, roundedRectPath } from "../layout/polygon.js";
import { useTheme } from "../themes/theme-context.js";
import { CastShadow, DepthEdges, FinishOverlay, SURFACE_DEPTHS, SURFACE_LIFT, SURFACE_LIFTS, layerPaint } from "./finish.jsx";
import { DASHES, LINE_WIDTHS } from "./lines.js";
import { dashPattern, requireBoolean, requireColor, requireHexColors, requireOneOf, requirePosition, requirePositive, requireRadius } from "./prop-checks.js";
import { primitiveClass } from "./svg-ids.js";

// A card's material: glossy is a highlight for small solid elements, never a card's.
export const SURFACE_FINISHES = Object.freeze(["flat", "gradient", "glass"]);

export const SURFACE = Object.freeze({ borderWidth: LINE_WIDTHS.hairline, ruleLineWidth: LINE_WIDTHS.hairline });

// Props a caller chooses (position, size, border, and header excluded: border also takes false, and header
// is an object), as an option schema for generated controls. Unset, the fill and border take the theme's surface
// and edge colors, the radius, lift, and finish the theme's, and the depth flat; borderWidth needs a border.
export const SURFACE_PROPS = Object.freeze({
  radius: { type: "number", min: 0, max: 32, step: 1, literals: ["full"], label: "Radius", optional: true },
  fill: { type: "color", label: "Fill", optional: true },
  borderWidth: { type: "number", min: LINE_WIDTHS.hairline, max: LINE_WIDTHS.regular, step: 0.5, label: "Border width", optional: true },
  dash: { type: "choice", choices: Object.keys(DASHES), label: "Dash", optional: true },
  lift: { type: "choice", choices: SURFACE_LIFTS, label: "Lift", optional: true },
  depth: { type: "choice", choices: SURFACE_DEPTHS, label: "Depth", optional: true },
  finish: { type: "choice", choices: SURFACE_FINISHES, label: "Finish", optional: true },
});

// A given radius: one radius or four corners, each a number up to half the shorter side or "full" for exactly that, so a
// card can be a stadium or a circle. The theme's radius is never checked against the size: a card too small for it rounds
// as far as it can.
function cornerRadius(radius, { width, height }) {
  const full = Math.min(width, height) / 2;
  const corner = (value, what) => {
    requireRadius(value, what);
    if (value === "full") return full;
    if (value > full) throw new RangeError(`${what} must be at most half the surface's shorter side, ${full}`);
    return value;
  };
  if (!Array.isArray(radius)) return corner(radius, "Surface radius");
  if (radius.length !== 4) throw new RangeError("Surface radius must be one radius or four corners [topLeft, topRight, bottomRight, bottomLeft]");
  return radius.map((value) => corner(value, "Surface radius corner"));
}

function liftLayers(lift) {
  if (lift === false) return [];
  if (!SURFACE_LIFTS.includes(lift)) throw new RangeError(`Unsupported Surface lift: ${lift}. Expected false or one of: ${SURFACE_LIFTS.join(", ")}`);
  return SURFACE_LIFT[lift];
}

function borderDash(dash, border) {
  if (dash !== undefined && !border) throw new TypeError("Surface dash needs a border");
  return dashPattern(dash, "Surface dash");
}

function requirePart(part, name) {
  if (typeof part !== "object" || part === null) throw new TypeError(`Surface ${name} must be false or an object of its settings`);
}

// A header band takes the theme's soft fill (or its own fill) and, with rule: true, a rule in the theme's edge color.
function requireHeader(header, height, colors) {
  if (header === undefined || header === false) return undefined;
  requirePart(header, "header");
  requirePositive(header.height, "Surface header height");
  if (header.height > height) throw new RangeError(`Surface header height must be at most the surface's height, ${height}`);
  const fill = header.fill ?? colors.soft;
  requireColor(fill, "Surface header fill");
  if (header.rule !== undefined) requireBoolean(header.rule, "Surface header rule");
  return { height: header.height, fill, rule: header.rule ? colors.edge : undefined };
}

const cornersOf = (radius) => (Array.isArray(radius) ? radius : [radius, radius, radius, radius]);
const grownRadius = (radius, spread) => (Array.isArray(radius) ? radius.map((corner) => corner + spread) : radius + spread);

// The band across a surface's top: its top corners follow the surface's rounding and its bottom edge is straight.
function headerBandPath({ x, y, width, height, radius }) {
  const [topLeft, topRight] = cornersOf(radius).map((r) => Math.min(r, width / 2, height));
  const [left, top, right, bottom] = [x, y, x + width, y + height].map(roundCoordinate);
  return `M${left} ${bottom}V${roundCoordinate(y + topLeft)}A${topLeft} ${topLeft} 0 0 1 ${roundCoordinate(x + topLeft)} ${top}`
    + `H${roundCoordinate(x + width - topRight)}A${topRight} ${topRight} 0 0 1 ${right} ${roundCoordinate(y + topRight)}V${bottom}Z`;
}

// A rect when every corner shares one radius, a path when the corners differ.
function RoundedBox({ box, radius, ...paint }) {
  if (Array.isArray(radius)) return <path d={roundedRectPath({ ...box, radius })} {...paint} />;
  return <rect {...box} rx={radius} {...paint} />;
}

function requireSurfaceFinish(finish, fills) {
  requireOneOf(finish, SURFACE_FINISHES, "Surface finish");
  if (finish !== "flat") requireHexColors(fills, `Surface ${finish} finish fills`);
}

// A rounded card: a fill (the theme's surface color by default; its soft color or a tint for a quieter card), a border
// drawn just inside the edge so it stays crisp (the theme's edge color by default, false for none), optionally dashed
// (a preset or a dasharray) for an optional or planned box, an optional lift ("sm", the deeper "md", or the spreading
// "lg"; false for none), and a depth (flat, or inset to recess the card inside its border). radius is one radius or four corners [topLeft, topRight, bottomRight, bottomLeft], each up to half the shorter side or "full". finish paints the fill
// flat, as a gradient, or as glass with a bright rim inside the edge; unset, the finish, radius, and lift follow the
// theme. header ({ height, fill?, rule? }) tints a band across the top in the theme's soft color, such as a table's
// column headers or a card's title row, with a 1px rule under it when rule is true; the border is drawn over the band.
// borderWidth throws on a surface with border false, as dash does.
export function Surface({ x, y, width, height, radius, fill, border, borderWidth, dash, lift, depth = "flat", finish, header }) {
  const theme = useTheme();
  const { colors } = theme;
  if (border === false && borderWidth !== undefined) throw new TypeError("Surface borderWidth needs a border");
  borderWidth ??= SURFACE.borderWidth;
  fill ??= colors.surface;
  border ??= colors.edge;
  lift ??= theme.lift;
  finish ??= theme.material.finish;
  ({ x, y } = requirePosition({ x, y }, "Surface"));
  requirePositive(width, "Surface width");
  requirePositive(height, "Surface height");
  requirePositive(borderWidth, "Surface borderWidth");
  radius = radius === undefined ? theme.radius : cornerRadius(radius, { width, height });
  requireColor(fill, "Surface fill");
  if (border !== false) requireColor(border, "Surface border");
  const band = requireHeader(header, height, colors);
  requireSurfaceFinish(finish, [fill, ...(band ? [band.fill] : [])]);
  requireOneOf(depth, SURFACE_DEPTHS, "Surface depth");
  const layers = liftLayers(lift);
  const dashes = borderDash(dash, border);
  const inset = border ? borderWidth / 2 : 0;
  const box = { x, y, width, height };
  const { radius: innerRadius, ...inner } = insetRoundedRect({ ...box, radius }, inset);
  const stroke = border && { stroke: border, strokeWidth: borderWidth, ...(dashes && { strokeDasharray: dashes }) };
  const fillLayer = layerPaint(finish, "surface", fill, colors.strong);
  const headerLayer = band && layerPaint(finish, "surface", band.fill, colors.strong);
  const gradients = [fillLayer.gradient, headerLayer?.gradient].filter(Boolean);
  const rimInset = (border ? borderWidth : 0) + 0.5;
  const rim = (
    <FinishOverlay finish={finish} edge={roundedRectPath(insetRoundedRect({ ...box, radius }, rimInset))} />
  );
  const shadow = <CastShadow layers={layers} finish={finish} box={box} outerAt={(drop, spread) => roundedRectPath({ x: x - spread, y: y + drop - spread, width: width + spread * 2, height: height + spread * 2, radius: grownRadius(radius, spread) })} />;
  const recess = insetRoundedRect({ ...box, radius }, border ? borderWidth : 0);
  const edges = <DepthEdges depth={depth} clipKey={[x, y, width, height]} shapeAt={(drop) => roundedRectPath({ ...recess, y: recess.y + drop })} />;
  const className = primitiveClass("surface", [
    border === false && "bare", dashes && "dashed", band && "header", lift && `lift-${lift}`, depth !== "flat" && `depth-${depth}`, finish !== "flat" && `finish-${finish}`,
  ]);
  const defs = gradients.length ? <defs>{gradients}</defs> : null;
  if (!band) {
    return (
      <g className={className}>
        {defs}
        {shadow}
        <RoundedBox box={inner} radius={innerRadius} {...fillLayer.paint} {...stroke} />
        {edges}
        {rim}
      </g>
    );
  }
  const ruleY = y + band.height;
  // A dashed border has gaps, so the rule stops inside it instead of showing through them.
  const ruleInset = dashes ? borderWidth : 0;
  return (
    <g className={className}>
      {defs}
      {shadow}
      <RoundedBox box={box} radius={radius} {...fillLayer.paint} />
      <path d={headerBandPath({ x, y, width, height: band.height, radius })} {...headerLayer.paint} />
      {band.rule ? <line x1={x + ruleInset} y1={ruleY} x2={x + width - ruleInset} y2={ruleY} stroke={band.rule} strokeWidth={SURFACE.ruleLineWidth} /> : null}
      {edges}
      {rim}
      {border ? <RoundedBox box={inner} radius={innerRadius} fill="none" {...stroke} /> : null}
    </g>
  );
}
