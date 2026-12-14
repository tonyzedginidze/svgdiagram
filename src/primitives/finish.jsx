import React from "react";
import { HEX_COLOR, contrastRatio, minimumContrast, mixHex } from "../color/hex-color.js";
import { textOn } from "../color/palette.js";
import { INK } from "../color/ink.js";
import { roundCoordinate } from "../layout/coordinates.js";
import { themeMaterial } from "../themes/themes.js";
import { requireHexColors, requireOneOf } from "./prop-checks.js";
import { scopedId } from "./svg-ids.js";

// A finish is an element's material, derived from its own colors (styling.md, Finishes). flat paints solid colors;
// gradient lightens the top and deepens the bottom toward a darker color of the element (a white layer fades to
// INK.soft); glossy darkens a solid fill slightly toward the bottom under a soft white sheen over its upper part; glass
// paints translucent layers with a bright rim, over whatever is behind the element.
export const FINISHES = Object.freeze(["flat", "gradient", "glossy", "glass"]);
const FINISH = Object.freeze({
  gradient: Object.freeze({ lighten: 0.4, deepen: 0.07 }),
  glossy: Object.freeze({ darken: 0.06, sheen: 0.3, sheenReach: 0.45, minContrast: 1.5 }),
  glass: Object.freeze({ lighten: 0.5, top: 0.8, bottom: 0.6, shellTop: 0.6, shellBottom: 0.35, rimTop: 0.9, rimBottom: 0.2 }),
});
// Depth: inset recesses the element; raised lights its top edge, darkens its bottom edge, and casts a contact shadow.
export const DEPTHS = Object.freeze(["flat", "inset", "raised"]);
// A card's raised look is its lift, so a surface's depth is only flat or inset.
export const SURFACE_DEPTHS = Object.freeze(DEPTHS.filter((depth) => depth !== "raised"));
// The inset shade imitates CSS inset 0 2px 4px without filters: the shape minus a copy of itself shifted down, clipped
// to the shape, stacked at half-pixel steps so the top rim is darkest and it fades within a few pixels, following any
// rounding. raised uses the same crescents once each: a white one along the top and a dark one along the bottom.
const DEPTH_EDGES = Object.freeze({
  inset: Object.freeze([0.5, 1, 1.5, 2, 2.5, 3].map((drop) => Object.freeze({ drop, color: INK.shadow, opacity: 0.0125 }))),
  raised: Object.freeze([Object.freeze({ drop: 1, color: INK.white, opacity: 0.7 }), Object.freeze({ drop: -1, color: INK.strong, opacity: 0.07 })]),
});
// A lifted surface casts faint copies of itself a little lower: depth without filters. sm is one copy 2px down; md stacks
// a second copy 4px down, so the shadow reaches further and fades out; lg stacks three equal copies 1px apart, each grown
// past the sides by a third of its drop, so the overlap fades evenly down and outward like a blurred shadow instead of
// in bands. A raised element casts the sm lift as its contact shadow.
export const SURFACE_LIFT = Object.freeze({
  sm: Object.freeze([Object.freeze({ offset: 2, spread: 0, opacity: 0.05 })]),
  md: Object.freeze([Object.freeze({ offset: 2, spread: 0, opacity: 0.04 }), Object.freeze({ offset: 4, spread: 0, opacity: 0.025 })]),
  lg: Object.freeze([1, 2, 3].map((offset) => Object.freeze({ offset, spread: roundCoordinate(offset / 3), opacity: 0.015 }))),
});
export const SURFACE_LIFTS = Object.freeze(Object.keys(SURFACE_LIFT));

export function VerticalGradient({ id, stops }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      {stops.map(([offset, color, opacity = 1]) => (
        <stop key={offset} offset={offset} stopColor={color} {...(opacity !== 1 && { stopOpacity: opacity })} />
      ))}
    </linearGradient>
  );
}

const isWhite = (color) => contrastRatio(color, INK.white) === 1;

// How a layer of base color is painted in a finish, with the gradient it needs: a surface layer (the element's own
// fill) or, on a badge, the shell around it, which glossy leaves flat. toward is the darker color a gradient deepens to.
// Gradients run over the layer's own box, so layers of the same colors share one definition.
function stopsContrast(ink, stops) {
  const alphas = stops.map(([, , opacity = 1]) => opacity);
  const paints = stops.flatMap(([, color]) => alphas.flatMap((alpha) => [INK.white, INK.black].map((ground) => mixHex(ground, color, alpha))));
  return minimumContrast(ink, paints);
}

function readableStops(base, stops) {
  const ink = textOn(base);
  for (let amount = 100; amount >= 0; amount--) {
    const strength = amount / 100;
    const candidates = stops.map(([offset, color, opacity = 1]) => [offset, mixHex(base, color, strength), roundCoordinate(1 - (1 - opacity) * strength)]);
    if (stopsContrast(ink, candidates) >= 4.5) return candidates;
  }
  throw new Error("A material base must support readable text");
}

function paintStops(finish, layer, base, toward) {
  const stops = finish === "gradient"
    ? [[0, mixHex(base, INK.white, FINISH.gradient.lighten)], [1, isWhite(base) ? INK.soft : mixHex(base, toward, FINISH.gradient.deepen)]]
    : finish === "glossy" ? [[0, base], [1, mixHex(base, INK.strong, FINISH.glossy.darken)]]
      : layer === "shell" ? [[0, base, FINISH.glass.shellTop], [1, base, FINISH.glass.shellBottom]]
        : [[0, mixHex(base, INK.white, FINISH.glass.lighten), FINISH.glass.top], [1, base, FINISH.glass.bottom]];
  return layer === "surface" ? readableStops(base, stops) : stops;
}

export function surfaceContrast(ink, base, finish, toward) {
  if (finish === "flat") return contrastRatio(ink, base);
  return stopsContrast(ink, paintStops(finish, "surface", base, toward));
}

export function layerPaint(finish, layer, base, toward) {
  if (finish === "flat" || (finish === "glossy" && layer === "shell")) return { paint: { fill: base } };
  const id = scopedId(`diagram-finish-${finish}-${layer}`, finish === "gradient" ? [base, toward] : [base]);
  const stops = paintStops(finish, layer, base, toward);
  return { paint: { fill: `url(#${id})` }, gradient: <VerticalGradient key={id} id={id} stops={stops} /> };
}

const GLASS_RIM_ID = "diagram-finish-glass-rim";

// The sheen over a glossy shape (its outline is surface) and the rim just inside a glass one (edge, the outline inset by
// half a pixel); other finishes draw nothing over the shape.
export function FinishOverlay({ finish, surface, edge, fill }) {
  if (finish === "glossy") {
    const { sheenReach } = FINISH.glossy;
    const stops = paintStops(finish, "surface", fill, INK.strong);
    const ink = textOn(fill);
    let sheen = FINISH.glossy.sheen;
    while (sheen > 0 && minimumContrast(ink, stops.map(([, color]) => mixHex(color, INK.white, sheen))) < 4.5) {
      sheen = Math.max(0, Math.round((sheen - 0.01) * 100) / 100);
    }
    const sheenId = scopedId("diagram-finish-sheen", [sheen]);
    return (
      <g className="diagram-finish-sheen">
        <defs><VerticalGradient id={sheenId} stops={[[0, INK.white, sheen], [sheenReach, INK.white, 0]]} /></defs>
        <path d={surface} fill={`url(#${sheenId})`} />
      </g>
    );
  }
  if (finish !== "glass") return null;
  const { rimTop, rimBottom } = FINISH.glass;
  return (
    <g className="diagram-finish-glass-rim">
      <defs><VerticalGradient id={GLASS_RIM_ID} stops={[[0, INK.white, rimTop], [1, INK.white, rimBottom]]} /></defs>
      <path d={edge} fill="none" stroke={`url(#${GLASS_RIM_ID})`} />
    </g>
  );
}

// The edge crescents of a depth, clipped to the shape: each is the shape minus a copy shifted by its drop. shapeAt(drop)
// is the shape's outline shifted down by drop; clipKey names the shape's placement, since its geometry differs per element.
export function DepthEdges({ depth, clipKey, shapeAt }) {
  if (depth === "flat") return null;
  const shape = shapeAt(0);
  const clipId = scopedId(`diagram-depth-${depth}`, clipKey);
  return (
    <g className={`diagram-depth diagram-depth-${depth}`}>
      <defs>
        <clipPath id={clipId}><path d={shape} /></clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        {DEPTH_EDGES[depth].map(({ drop, color, opacity }) => (
          <path key={drop} fillRule="evenodd" d={`${shape}${shapeAt(drop)}`} fill={color} fillOpacity={opacity} />
        ))}
      </g>
    </g>
  );
}

// Faint copies of an element's outermost outline (outerAt(drop, spread), shifted down by each layer's offset and grown
// by its spread) drawn under it. A glass element would show them through its translucent fill and turn gray, so under
// glass the shadow is clipped to outside the outline, within the element's box ({ x, y, width, height }) widened to the
// widest copy and reaching down to the deepest.
export function CastShadow({ layers, outerAt, finish, box, className }) {
  if (!layers.length) return null;
  const shadows = layers.map(({ offset, spread, opacity }) => <path key={offset} className={className} d={outerAt(offset, spread)} fill={INK.strong} fillOpacity={opacity} />);
  if (finish !== "glass") return shadows;
  const reach = Math.max(...layers.map(({ offset, spread }) => offset + spread));
  const side = Math.max(...layers.map(({ spread }) => spread));
  const clipId = scopedId("diagram-shadow-cut", [box.x, box.y, box.width, box.height, reach, side]);
  const [left, top, right, bottom] = [box.x - 1 - side, box.y - 1, box.x + box.width + 1 + side, box.y + box.height + reach + 1].map(roundCoordinate);
  const bounds = `M${left} ${top}H${right}V${bottom}H${left}Z`;
  return (
    <g className={className}>
      <defs><clipPath id={clipId}><path d={`${bounds}${outerAt(0)}`} clipRule="evenodd" /></clipPath></defs>
      <g clipPath={`url(#${clipId})`}>{shadows}</g>
    </g>
  );
}

// Drawn under a raised element: the sm lift as its contact shadow.
export function ContactShadow({ depth, ...shadow }) {
  if (depth !== "raised") return null;
  return <CastShadow layers={SURFACE_LIFT.sm} className="diagram-contact-shadow" {...shadow} />;
}

// Whether a fill is solid enough for glossy, which brightens it: a hex color far enough from white.
function isSolidFill(fill) {
  return HEX_COLOR.test(fill) && contrastRatio(fill, INK.white) >= FINISH.glossy.minContrast;
}

// The finish and depth an element draws in: the ones given, or else the theme's for its size and fill (themeMaterial).
// glossy, glass, and raised need room to read, so an element below minSize (in sizes, its primitive's size keys from
// smallest) rejects them. Measured shapes without a size ladder have no size threshold. A non-flat finish derives its colors from colors, so they must be hex; glossy belongs on solid,
// the fill it brightens, which is undefined when the element has none to check (a logo's flat surface).
export function resolveMaterial({ theme, finish, depth, size, sizes, minSize, solid, colors, what }) {
  const large = sizes === undefined || sizes.indexOf(size) >= sizes.indexOf(minSize);
  const material = themeMaterial(theme, { large, solid: solid !== undefined && isSolidFill(solid) });
  finish ??= material.finish;
  depth ??= material.depth;
  requireOneOf(finish, FINISHES, `${what} finish`);
  requireOneOf(depth, DEPTHS, `${what} depth`);
  if ((finish === "glossy" || finish === "glass" || depth === "raised") && !large) {
    throw new RangeError(`A ${depth === "raised" ? "raised" : finish} ${what} needs size ${minSize} or larger`);
  }
  if (finish !== "flat") {
    requireHexColors(colors, `${what} ${finish} finish colors`);
    if (finish === "glossy" && solid !== undefined && !isSolidFill(solid)) {
      throw new RangeError(`A glossy ${what} needs a solid fill; use the gradient finish on a tint`);
    }
  }
  return { finish, depth };
}
