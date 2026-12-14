import { roundCoordinate } from "./coordinates.js";

const toward = ([x, y], [tx, ty], distance) => {
  if (distance === 0) return [roundCoordinate(x), roundCoordinate(y)];
  const length = Math.hypot(tx - x, ty - y);
  return [roundCoordinate(x + ((tx - x) * distance) / length), roundCoordinate(y + ((ty - y) * distance) / length)];
};

// A corner at point between the sides toward previous and next, rounded by up to radius but never more than half of
// either side: the rounded point and where the curve enters and leaves it, for a path to draw as a Q through the point.
export function roundedCorner(point, previous, next, radius) {
  const distance = Math.min(radius, Math.hypot(previous[0] - point[0], previous[1] - point[1]) / 2, Math.hypot(next[0] - point[0], next[1] - point[1]) / 2);
  return { point: point.map(roundCoordinate), enter: toward(point, previous, distance), leave: toward(point, next, distance) };
}

// A closed polygon path through points ([x, y]) whose corners are rounded by up to radius, never more than half of either
// side a corner joins, for trapezoids, diamonds, and other shapes a rounded rect cannot draw.
export function roundedPolygonPath(points, radius) {
  if (!Array.isArray(points) || points.length < 3 || !points.flat().every(Number.isFinite)) throw new RangeError("A polygon needs three or more finite points");
  const corners = points.map((point, index) => roundedCorner(point, points[(index + points.length - 1) % points.length], points[(index + 1) % points.length], radius));
  return `M${corners[0].enter.join(" ")}${corners.map(({ point, leave }, index) => `Q${point.join(" ")} ${leave.join(" ")}${index < corners.length - 1 ? `L${corners[index + 1].enter.join(" ")}` : "Z"}`).join("")}`;
}

// A level of a pyramid or funnel: the corners of a trapezoid centered on axis from top to bottom, clockwise from the top
// left, for roundedPolygonPath or StyleShape.
export function trapezoidPoints({ axis, top, bottom, topHalfWidth, bottomHalfWidth }) {
  return [
    [roundCoordinate(axis - topHalfWidth), top], [roundCoordinate(axis + topHalfWidth), top],
    [roundCoordinate(axis + bottomHalfWidth), bottom], [roundCoordinate(axis - bottomHalfWidth), bottom],
  ];
}

// A rectangle's outline with rounded corners: radius is one radius for every corner, or four clockwise from the top left
// ([topLeft, topRight, bottomRight, bottomLeft]), each capped at half the shorter side.
// A rounded rect ({ x, y, width, height, radius }, radius one number or four corners) shrunk by distance on every side,
// its corners shrinking with it so the outline stays concentric: the inside of a border, a rim, or a ring.
export function insetRoundedRect({ x, y, width, height, radius }, distance) {
  const shrink = (r) => Math.max(0, r - distance);
  return {
    x: roundCoordinate(x + distance),
    y: roundCoordinate(y + distance),
    width: width - distance * 2,
    height: height - distance * 2,
    radius: Array.isArray(radius) ? radius.map(shrink) : shrink(radius),
  };
}

export function roundedRectPath({ x, y, width, height, radius }) {
  const corners = Array.isArray(radius) ? radius : [radius, radius, radius, radius];
  const [topLeft, topRight, bottomRight, bottomLeft] = corners.map((r) => Math.min(r, width / 2, height / 2));
  const [left, top, right, bottom] = [x, y, x + width, y + height].map(roundCoordinate);
  return `M${roundCoordinate(x + topLeft)} ${top}H${roundCoordinate(x + width - topRight)}A${topRight} ${topRight} 0 0 1 ${right} ${roundCoordinate(y + topRight)}`
    + `V${roundCoordinate(y + height - bottomRight)}A${bottomRight} ${bottomRight} 0 0 1 ${roundCoordinate(x + width - bottomRight)} ${bottom}`
    + `H${roundCoordinate(x + bottomLeft)}A${bottomLeft} ${bottomLeft} 0 0 1 ${left} ${roundCoordinate(y + height - bottomLeft)}`
    + `V${roundCoordinate(y + topLeft)}A${topLeft} ${topLeft} 0 0 1 ${roundCoordinate(x + topLeft)} ${top}Z`;
}
