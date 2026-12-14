import React from "react";
import { Surface } from "../primitives/surface.jsx";
import { useTheme, withTheme } from "../themes/theme-context.js";
import { CastShadow, DepthEdges, SURFACE_LIFT, surfaceContrast } from "../primitives/finish.jsx";
import { roundCoordinate } from "../layout/coordinates.js";
import { roundedPolygonPath } from "../layout/polygon.js";
import { scopedId } from "../primitives/svg-ids.js";
import { requireNonNegative, requireOneOf } from "../primitives/prop-checks.js";
import { cardShadowReach, styleGeometry } from "./design-styles.js";
import { accentTint, rampColors, textOn } from "../color/palette.js";
import { contrastRatio, mixHex } from "../color/hex-color.js";

// The card fill a treatment paints in color: the accent itself, its tint, or the theme's surface.
export function styleCardFill(color, theme, options) {
  return options.cardFill === "solid" ? color : options.cardFill === "tinted" ? accentTint(color, theme) : theme.colors.surface;
}

// How far the faintest of a neutral ramp of nested shapes is mixed from the theme's rule role toward its surface: it
// still separates from the panel, and every step stays distinct from the next.
const NEUTRAL_RAMP_FAINTEST = 0.6;

// The fills of a set of nested structural shapes (rings, layers) in their colors, innermost first: the card fill the
// treatment paints in each, except that a neutral treatment, whose shared white surface would erase the nesting and leave
// a legend keying nothing, steps from the theme's rule role (innermost) toward its surface (outermost).
export function styleShapeFills(colors, theme, options) {
  if (options.cardFill === "solid" || options.cardFill === "tinted") return colors.map((color) => styleCardFill(color, theme, options));
  if (colors.length < 2) return colors.map(() => theme.colors.rule);
  return rampColors(theme.colors.rule, colors.length, { faintest: NEUTRAL_RAMP_FAINTEST, theme }).reverse();
}

// The card border's width for each borderWeight; none draws no border.
const CARD_BORDER_WIDTHS = Object.freeze({ fine: 1, regular: 2, bold: 4 });
// The lift a lifted card casts on a light ground.
const CARD_LIFT = "lg";

// How finely a card's line is searched between its ink and its fill.
const LINE_MIX_STEPS = 20;
// WCAG's minimum for graphics that carry meaning. A saturated fill makes a pale line read weaker than the same ratio on
// a neutral card, so solid cards hold their lines to it.
const SOLID_LINE_CONTRAST = 3;

// Rules and connectors inside a card keep the contrast the theme's line has on an ordinary card, or on a solid card
// SOLID_LINE_CONTRAST. When the theme's line falls short, it is mixed from the card's ink toward the fill, as little as
// that contrast needs, measured across the finished fill like the card's text.
function cardLine(theme, fill, ink, solid) {
  const contrastOn = (base) => (line) => surfaceContrast(line, base, theme.material.finish, theme.colors.strong);
  const target = solid ? SOLID_LINE_CONTRAST : contrastOn(theme.colors.surface)(theme.colors.line);
  const contrast = contrastOn(fill);
  if (contrast(theme.colors.line) >= target) return theme.colors.line;
  for (let step = LINE_MIX_STEPS - 1; step > 0; step -= 1) {
    const line = mixHex(ink, fill, step / LINE_MIX_STEPS);
    if (contrast(line) >= target) return line;
  }
  return ink;
}

// How far empty and quiet parts inside a solid card stand apart from its fill.
const SOLID_EDGE_CONTRAST = 1.5;

// Empty and quiet structure inside a card (a progress track, an unfilled rating mark, a nested border) takes the theme's
// edge on neutral and tinted cards. On a solid card that pale edge sits as close to the card's ink as a fill drawn in
// that ink, so an empty track reads as a full one; there it is the fill shaded away from the ink (darker under light ink,
// lighter under dark ink, or toward the ink once the fill has no room left), as little as SOLID_EDGE_CONTRAST needs.
function cardEdge(theme, fill, ink, solid) {
  if (!solid) return theme.colors.edge;
  const contrast = (edge) => surfaceContrast(edge, fill, theme.material.finish, theme.colors.strong);
  const away = contrastRatio(ink, "#ffffff") < contrastRatio(fill, "#ffffff") ? "#000000" : "#ffffff";
  for (const toward of [away, ink]) {
    for (let step = 1; step < LINE_MIX_STEPS; step += 1) {
      const edge = mixHex(fill, toward, step / LINE_MIX_STEPS);
      if (contrast(edge) >= SOLID_EDGE_CONTRAST) return edge;
    }
  }
  return ink;
}

export function StyleCard({ x, y, width, height, color, treatment, children }) {
  const theme = useTheme();
  treatment ??= styleGeometry(theme.options);
  color ??= theme.colors.accent;
  const options = treatment.options;
  const fill = styleCardFill(color, theme, options);
  const ink = textOn(fill);
  const border = options.borderWeight === "none" ? false : theme.colors.edge;
  const borderWidth = CARD_BORDER_WIDTHS[options.borderWeight || "regular"];
  const shadow = cardShadowReach(options);
  const cardWidth = width - shadow;
  const cardHeight = height - shadow;
  // Lift and inset are shades of the theme's darkest ink, which a dark ground swallows, so dark cards stay flat.
  const shaded = theme.mode !== "dark";
  const radius = Math.min(theme.radius, cardWidth / 2, cardHeight / 2);
  const readable = (color) => surfaceContrast(color, fill, theme.material.finish, theme.colors.strong) >= 4.5 ? color : ink;
  const cardTheme = { ...theme, colors: { ...theme.colors, strong: readable(theme.colors.strong), body: readable(theme.colors.body), muted: readable(theme.colors.muted), line: cardLine(theme, fill, ink, options.cardFill === "solid"), edge: cardEdge(theme, fill, ink, options.cardFill === "solid"), contrast: ink, backdrop: fill } };
  return <g>
    {options.shadow === "offset" && <Surface x={x + shadow} y={y + shadow} width={cardWidth} height={cardHeight} fill={theme.colors.line} border={false} finish="flat" radius={radius} lift={false} />}
    <Surface x={x} y={y} width={cardWidth} height={cardHeight} fill={fill} border={border} borderWidth={border ? borderWidth : undefined} radius={radius} lift={shaded && options.shadow === "lift" ? CARD_LIFT : false} depth={shaded && options.shadow === "inset" ? "inset" : "flat"} />
    {withTheme(cardTheme, children)}
  </g>;
}

// A shape's corners moved down by drop and outward from the shape's center by spread along both axes, as a card's lift
// grows its rectangle.
function shiftedPoints(points, drop, spread) {
  const center = [0, 1].map((axis) => points.reduce((sum, point) => sum + point[axis], 0) / points.length);
  return points.map(([x, y]) => [roundCoordinate(x + Math.sign(x - center[0]) * spread), roundCoordinate(y + drop + Math.sign(y - center[1]) * spread)]);
}

const signedArea = (points) => points.reduce((sum, [x, y], index) => {
  const [nextX, nextY] = points[(index + 1) % points.length];
  return sum + x * nextY - nextX * y;
}, 0);

// How the shared light falls across a solid's face, as [offset, role, opacity] stops: an upright face brightens toward
// its top edge and darkens slightly at its foot; a round face is brightest on its lit +v flank and turns away to the +u
// side. Quiet enough to be noticed only on a second look.
const SOLID_LIGHT = Object.freeze({
  upright: Object.freeze({ x2: 0, y2: 1, stops: [[0, "surface", 0.16], [0.55, "surface", 0], [1, "strong", 0.06]] }),
  round: Object.freeze({ x2: 1, y2: 0, stops: [[0, "surface", 0.22], [0.4, "surface", 0], [1, "strong", 0.12]] }),
});

function FaceLight({ light, path }) {
  const theme = useTheme(), { x2, y2, stops } = SOLID_LIGHT[light], id = scopedId("solid-light", [light, theme.colors.surface, theme.colors.strong]);
  return <g>
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>
        {stops.map(([offset, role, opacity]) => <stop key={offset} offset={offset} stopColor={theme.colors[role]} stopOpacity={opacity} />)}
      </linearGradient>
    </defs>
    <path d={path} fill={`url(#${id})`} />
  </g>;
}

// A structural shape (a funnel band, pyramid level, or roof) drawn as a rounded polygon through points with a
// StyleCard's treatment: its fill, finish, neutral border, shadow, and contrast-correct text for the children. A neutral
// card fill would erase the shape against its panel, so it paints in the theme's edge role instead (styling.md). The
// caller reserves cardShadowReach(options) right of and below the shape, as for a card. `radius` replaces the theme's
// card radius where the shape must meet its neighbours edge to edge, such as the faces of a projected solid. `light`
// shades an upright or round face of a solid under the shared light (SOLID_LIGHT), beneath its children. `holes` are
// rings cut out of the shape (a letter's counters, a ring's opening); each is wound against the outline, so every fill,
// clip and shadow of the shape leaves it open under the default nonzero rule.
export function StyleShape({ points, holes = [], color, treatment, radius, light, children }) {
  const theme = useTheme();
  treatment ??= styleGeometry(theme.options);
  const options = treatment.options;
  if (radius === undefined) radius = theme.radius;
  else requireNonNegative(radius, "StyleShape radius");
  if (light !== undefined) requireOneOf(light, Object.keys(SOLID_LIGHT), "StyleShape light");
  const openings = holes.map((hole) => Math.sign(signedArea(hole)) === Math.sign(signedArea(points)) ? [...hole].reverse() : hole);
  const shape = (drop = 0, spread = 0) => [
    roundedPolygonPath(shiftedPoints(points, drop, spread), radius + spread),
    ...openings.map((hole) => roundedPolygonPath(shiftedPoints(hole, drop, -spread), Math.max(0, radius - spread))),
  ].join("");
  const path = shape();
  const [left, top] = [0, 1].map((axis) => Math.min(...points.map((point) => point[axis])));
  const [right, bottom] = [0, 1].map((axis) => Math.max(...points.map((point) => point[axis])));
  const box = { x: left, y: top, width: right - left, height: bottom - top };
  const neutral = options.cardFill !== "solid" && options.cardFill !== "tinted";
  const paint = { ...treatment, options: { ...options, shadow: "none", borderWeight: "none", ...(neutral && { cardFill: "solid" }) } };
  const borderWidth = options.borderWeight === "none" ? 0 : CARD_BORDER_WIDTHS[options.borderWeight || "regular"];
  const reach = cardShadowReach(options);
  const shaded = theme.mode !== "dark";
  const clipId = scopedId("style-shape", [path]);
  return <g>
    {options.shadow === "offset" && <path d={path} transform={`translate(${reach} ${reach})`} fill={theme.colors.line} />}
    {shaded && options.shadow === "lift" && <CastShadow layers={SURFACE_LIFT[CARD_LIFT]} finish={theme.material.finish} box={box} outerAt={shape} />}
    <defs><clipPath id={clipId}><path d={path} /></clipPath></defs>
    <g clipPath={`url(#${clipId})`}>
      {withTheme({ ...theme, radius }, <StyleCard x={left - radius} y={top - radius} width={box.width + radius * 2} height={box.height + radius * 2} color={neutral ? theme.colors.edge : color} treatment={paint}>
        {shaded && light && <FaceLight light={light} path={path} />}
        {children}
      </StyleCard>)}
      {shaded && options.shadow === "inset" && <DepthEdges depth="inset" clipKey={[path]} shapeAt={shape} />}
      {borderWidth > 0 && <path d={path} fill="none" stroke={theme.colors.edge} strokeWidth={borderWidth * 2} />}
    </g>
  </g>;
}
