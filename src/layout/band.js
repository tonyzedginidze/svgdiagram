import { roundCoordinate } from "./coordinates.js";

const finitePoint = (point) => Array.isArray(point) && point.length === 2 && point.every(Number.isFinite);

// A band of the given half width either side of a sampled centerline: a number, or one half width per sample for a
// tapered band. The left side is on the traveller's left (above a rightward run on the page), the right side below it.
// Tangents come from the neighboring samples, so a sharp corner in the centerline pinches the band rather than mitring.
export function offsetBand(centerline, halfWidth) {
  if (!Array.isArray(centerline) || centerline.length < 2 || !centerline.every(finitePoint)) {
    throw new TypeError("A band needs at least two finite centerline points");
  }
  const halfWidths = Array.isArray(halfWidth) ? halfWidth : centerline.map(() => halfWidth);
  if (halfWidths.length !== centerline.length || !halfWidths.every((value) => Number.isFinite(value) && value >= 0)) {
    throw new TypeError("A band needs one nonnegative finite half width, or one per centerline point");
  }
  const left = [], right = [];
  centerline.forEach(([x, y], index) => {
    const [px, py] = centerline[Math.max(0, index - 1)], [nx, ny] = centerline[Math.min(centerline.length - 1, index + 1)];
    const length = Math.hypot(nx - px, ny - py);
    if (!length) throw new TypeError("A band's centerline needs distinct neighboring points");
    const [ux, uy] = [(nx - px) / length, (ny - py) / length], h = halfWidths[index];
    left.push([roundCoordinate(x + uy * h), roundCoordinate(y - ux * h)]);
    right.push([roundCoordinate(x - uy * h), roundCoordinate(y + ux * h)]);
  });
  return { left, right, points: [...left, ...[...right].reverse()] };
}

// The side walls a flat face shows when it has thickness receding along offset (a page vector, up and right for the
// shared light): one strip per run of consecutive edges that face the offset, each marked top when it faces up more
// than right. cuts lists the indices of edges (from point i to i + 1) where the face continues into another piece, so
// they grow no wall.
export function extrudedWalls(points, offset, { cuts = [] } = {}) {
  if (!Array.isArray(points) || points.length < 3 || !points.every(finitePoint)) throw new TypeError("Walls need a polygon of at least three finite points");
  if (!finitePoint(offset) || !(offset[0] || offset[1])) throw new TypeError("Walls need a nonzero finite offset");
  const area = points.reduce((sum, [x, y], index) => {
    const [nx, ny] = points[(index + 1) % points.length];
    return sum + x * ny - nx * y;
  }, 0);
  if (!area) throw new TypeError("Walls need a polygon with area");
  const orientation = Math.sign(area), skipped = new Set(cuts);
  const facing = points.map(([x, y], index) => {
    if (skipped.has(index)) return undefined;
    const [nx, ny] = points[(index + 1) % points.length];
    const normal = [(ny - y) * orientation, -(nx - x) * orientation];
    if (normal[0] * offset[0] + normal[1] * offset[1] <= 0) return undefined;
    return -normal[1] >= normal[0] ? "top" : "side";
  });
  const start = facing.findIndex((face, index) => face !== facing[(index - 1 + points.length) % points.length]);
  if (start < 0) return [];
  const shifted = ([x, y]) => [roundCoordinate(x + offset[0]), roundCoordinate(y + offset[1])];
  const walls = [];
  for (let step = 0; step < points.length; step++) {
    const index = (start + step) % points.length, face = facing[index];
    if (!face) continue;
    const previous = walls.at(-1), end = points[(index + 1) % points.length];
    if (previous && previous.facing === face && previous.lastIndex === (index - 1 + points.length) % points.length) {
      previous.front.push(end);
      previous.lastIndex = index;
    } else walls.push({ facing: face, lastIndex: index, front: [points[index], end] });
  }
  return walls.map(({ facing: face, front }) => ({ facing: face, points: [...front, ...[...front].reverse().map(shifted)] }));
}

// A half twist of a straight band, turning through depth that the page shows obliquely: lean is the page offset, along
// and across the band, of a unit of depth, so the strip turns as a real one does rather than pinching to a point. The face
// before the twist narrows until it is seen edge-on, a short segment along the band, and the other face widens after it.
// The band runs along x from start (along y when vertical), centered on center; each half returns its two edges in
// travel order, low on the side of smaller x (or y across a vertical band) and high on the other, ending or starting
// at the two ends of the edge-on segment.
export function twistLobes({ start, length, center, halfWidth, vertical = false, lean = [0, 0], samples = 16 }) {
  if (![start, length, center, halfWidth, ...lean].every(Number.isFinite) || length <= 0 || halfWidth <= 0 || lean.length !== 2 || lean[1] < 0) {
    throw new TypeError("A twist needs a finite start and center, a positive length and half width, and a lean with nonnegative cross part");
  }
  const [alongLean, acrossLean] = lean;
  const page = ([along, across]) => vertical ? [roundCoordinate(across), roundCoordinate(along)] : [roundCoordinate(along), roundCoordinate(across)];
  const flip = Math.PI - Math.atan2(1, acrossLean);
  const edge = (sign, angle) => page([start + length * angle / Math.PI + sign * halfWidth * alongLean * Math.sin(angle),
    center + sign * halfWidth * (Math.cos(angle) + acrossLean * Math.sin(angle))]);
  const half = (from, to) => {
    const angles = Array.from({ length: samples + 1 }, (_, index) => from + (to - from) * index / samples);
    const plus = angles.map(angle => edge(1, angle)), minus = angles.map(angle => edge(-1, angle));
    return from === 0 ? { low: minus, high: plus } : { low: plus, high: minus };
  };
  return { before: half(0, flip), after: half(flip, Math.PI) };
}
