import React from "react";
import { Connector } from "../primitives/connector.jsx";
import { Pill } from "../primitives/pill.jsx";
import { routeAroundLabel } from "../layout/route-around-label.js";
import { useTheme } from "../themes/theme-context.js";

// The room left between a link's label and the line on each side of it.
export const LABEL_GAP = 4;

// A link whose label, a measured pill, is centered at (x, y) on one of its straight runs: the route in the two pieces
// around the label, and where the pill goes.
export function labelledLink(points, { x, y }, pill, gap = LABEL_GAP) {
  return { routes: routeAroundLabel(points, { x, y }, pill, gap), label: { pill, x: Math.round(x - pill.width / 2), y: Math.round(y - pill.height / 2) } };
}

// Draws a link: its route (one piece, or two around its label), the arrowhead on the last, and the label when it has one.
export function StyleLink({ routes, label, treatment }) {
  const theme = useTheme();
  return <g>
    {routes.map((points, piece) => <Connector key={piece} route="orthogonal" points={points} lineWidth={treatment.lineWidth} dash={treatment.dash} head={piece === routes.length - 1} />)}
    {label && <Pill pill={label.pill} x={label.x} y={label.y} color={theme.colors.muted} />}
  </g>;
}
