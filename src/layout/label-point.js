import polylabel from "polylabel";
import { roundCoordinate } from "./coordinates.js";

const PRECISION = 0.5;

// How far the roomiest point inside one polygon (an outer ring then its holes) is from its outline; zero for a sliver
// too thin to draw at this scale.
export function polygonClearance(polygon) {
  return Math.max(0, polylabel(polygon, PRECISION).distance);
}

// The point inside a shape farthest from its outline, where a label or mark has the most room: of several polygons
// (each an outer ring followed by its holes), the roomiest wins. clearance is the distance from that point to the
// nearest edge, the radius of the largest circle that fits there.
export function interiorLabelPoint(polygons) {
  if (!Array.isArray(polygons) || !polygons.length || polygons.some((polygon) => !Array.isArray(polygon) || !polygon.length || polygon.some((ring) => !Array.isArray(ring) || ring.length < 3 || ring.some((point) => !Array.isArray(point) || !point.slice(0, 2).every(Number.isFinite))))) throw new TypeError("A label point needs polygons of rings of at least three finite points");
  const best = polygons.map((polygon) => polylabel(polygon, PRECISION)).reduce((roomiest, pole) => (pole.distance > roomiest.distance ? pole : roomiest));
  if (!(best.distance > 0)) throw new RangeError("The shape has no interior to place a label in");
  return { x: roundCoordinate(best[0]), y: roundCoordinate(best[1]), clearance: roundCoordinate(best.distance) };
}
