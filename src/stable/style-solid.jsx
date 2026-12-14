import React from "react";
import { useTheme } from "../themes/theme-context.js";
import { prismFaceFills } from "../color/palette.js";
import { requireOneOf } from "../primitives/prop-checks.js";
import { StyleShape } from "./style-card.jsx";

// Faces of a solid meet edge to edge, so they round only this much: a card radius would notch every shared edge.
export const SOLID_FACE_RADIUS = 2;
// The lit rim where a solid's top meets its sides, and how strongly a floor shadow darkens what lies under it.
const SOLID_RIM = Object.freeze({ width: 1, opacity: 0.75 });
const SOLID_SHADOWS = Object.freeze({ cast: 0.06, contact: 0.1 });

const pointKey = ([x, y]) => `${x},${y}`;
const area = (points) => Math.abs(points.reduce((sum, [x, y], index) => {
  const [nextX, nextY] = points[(index + 1) % points.length];
  return sum + x * nextY - nextX * y;
}, 0)) / 2;

// The runs of a side's outline that lie on the top's outline: the edges the light catches.
function sharedRims(side, topRings) {
  const onTop = new Set(topRings.flat().map(pointKey)), runs = [];
  let run = [];
  for (const point of [...side, side[0]]) {
    if (onTop.has(pointKey(point))) run.push(point);
    else {
      if (run.length >= 2) runs.push(run);
      run = [];
    }
  }
  if (run.length >= 2) runs.push(run);
  return runs;
}

// One projected solid in one color under the shared light: its top lit, upright and round sides shaded (prismFaceFills,
// SOLID_LIGHT), and a bright rim where the top meets them. `faces` is what boxFaces ({ top, left, right }), prismFaces,
// cylinderFaces ({ top, sides }) or extrusionFaces ({ top, holes, sides }) return; `labels` ({ top, left, right, round }) are drawn on the largest face of that kind,
// in its contrast-correct text colors.
export function StyleSolid({ faces, color, treatment, labels = {} }) {
  const theme = useTheme(), fills = prismFaceFills(color, theme);
  const sides = faces.sides ?? ["left", "right"].filter((facing) => faces[facing]).map((facing) => ({ facing, points: faces[facing] }));
  const labelled = Object.fromEntries(Object.keys(labels).map((facing) => {
    const candidates = sides.filter((side) => side.facing === facing);
    if (facing !== "top" && !candidates.length) throw new RangeError(`StyleSolid has no ${facing} face for its label`);
    return [facing, candidates.reduce((largest, side) => (area(side.points) > area(largest.points) ? side : largest), candidates[0])];
  }));
  return <g>
    {sides.map((side, index) => (
      <StyleShape key={index} points={side.points} color={side.facing === "right" ? fills.right : fills.left} treatment={treatment} radius={SOLID_FACE_RADIUS} light={side.facing === "round" ? "round" : "upright"}>
        {labelled[side.facing] === side && labels[side.facing]}
      </StyleShape>
    ))}
    <StyleShape points={faces.top} holes={faces.holes} color={fills.top} treatment={treatment} radius={SOLID_FACE_RADIUS}>
      {labels.top}
    </StyleShape>
    {theme.mode !== "dark" && sides.flatMap((side) => sharedRims(side.points, [faces.top, ...(faces.holes ?? [])])).map((run, index) => (
      <polyline key={index} points={run.map((point) => point.join(",")).join(" ")} fill="none" stroke={theme.colors.surface} strokeOpacity={SOLID_RIM.opacity} strokeWidth={SOLID_RIM.width} strokeLinecap="round" strokeLinejoin="round" />
    ))}
  </g>;
}

// A floor shadow from castShadow or contactShadow, painted before the solids that stand in it. Dark grounds swallow the
// theme's ink, so on Dark it is left out, as a card's lift is.
export function SolidShadow({ points, kind }) {
  const theme = useTheme();
  requireOneOf(kind, Object.keys(SOLID_SHADOWS), "SolidShadow kind");
  if (theme.mode === "dark") return null;
  return <polygon points={points.map((point) => point.join(",")).join(" ")} fill={theme.colors.strong} fillOpacity={SOLID_SHADOWS[kind]} />;
}
