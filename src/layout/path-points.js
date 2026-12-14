import { svgPathProperties } from "svg-path-properties";
import { roundCoordinate } from "./coordinates.js";

function measuredPath(path) {
  if (typeof path !== "string" || !path.trim()) throw new TypeError("A path needs SVG path data");
  const properties = new svgPathProperties(path), length = properties.getTotalLength();
  if (!Number.isFinite(length) || length <= 0) throw new RangeError("The path has no length to measure");
  return { properties, length };
}

export function pathLength(path) {
  return measuredPath(path).length;
}

// The point a fraction of the way along a path (0 its start, 1 its end), with the direction of travel there in degrees
// clockwise from pointing right, ready for a rotate() that turns an arrowhead or a mark along the path.
export function pointAlongPath(path, fraction) {
  if (!Number.isFinite(fraction) || fraction < 0 || fraction > 1) throw new RangeError("A position along a path is a fraction from 0 to 1");
  const { properties, length } = measuredPath(path);
  const { x, y } = properties.getPointAtLength(length * fraction), tangent = properties.getTangentAtLength(length * fraction);
  return { x: roundCoordinate(x), y: roundCoordinate(y), angle: roundCoordinate((Math.atan2(tangent.y, tangent.x) * 180) / Math.PI) };
}
