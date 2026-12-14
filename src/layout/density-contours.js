import { contourDensity } from "d3-contour";
import { geoPath } from "d3-geo";

const DENSITY = Object.freeze({ bandwidth: 20, levels: 6, cellSize: 4 });

// Nested contour bands of where weighted points crowd, inside a width by height field: each level is one path (holes
// included, so fill with the even-odd rule) from the widest, lowest band to the innermost peak. share is the level's
// density as a fraction of the highest contour, for a ramp or a key.
export function densityContours({ points, width, height, bandwidth = DENSITY.bandwidth, levels = DENSITY.levels }) {
  if (![width, height, bandwidth].every((value) => Number.isFinite(value) && value > 0)) throw new RangeError("Density contours need a positive width, height and bandwidth");
  if (!Number.isInteger(levels) || levels < 1 || levels > 12) throw new RangeError("Density contours take 1 to 12 levels");
  if (!Array.isArray(points) || !points.length) throw new TypeError("Density contours need at least one point");
  for (const point of points) {
    if (!point || ![point.x, point.y, point.weight ?? 1].every(Number.isFinite) || (point.weight ?? 1) <= 0) throw new TypeError("Density points need a finite x and y and a positive weight");
    if (point.x < 0 || point.x > width || point.y < 0 || point.y > height) throw new RangeError("Density points must lie inside the field");
  }
  const contours = contourDensity().x((point) => point.x).y((point) => point.y).weight((point) => point.weight ?? 1).size([width, height]).cellSize(DENSITY.cellSize).bandwidth(bandwidth).thresholds(levels)(points);
  const drawn = contours.filter((contour) => contour.coordinates.length);
  if (!drawn.length) throw new RangeError("The points are too sparse for a contour at this bandwidth");
  const path = geoPath().digits(2), peak = drawn.at(-1).value;
  return drawn.map((contour) => ({ share: contour.value / peak, path: path(contour) }));
}
