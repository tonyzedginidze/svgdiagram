import { roundCoordinate } from "./coordinates.js";

// Circles along a value axis that never overlap: each keeps its exact position on the axis and steps off it, above or
// below, only as far as its neighbors force it, so the swarm's thickness shows where values crowd.
//
// - points: { id, position, radius }, position already in pixels along the axis.
// - returns { points: [{ id, position, offset, radius }] in input order, above, below }: offset is the signed distance
//   from the axis (negative above), and above and below how far the swarm reaches on each side, rims included.
export function layoutBeeswarm({ points, gap = 1 }) {
  if (!Array.isArray(points) || !points.length) throw new TypeError("A beeswarm needs at least one point");
  const ids = new Set();
  for (const point of points) {
    if (typeof point?.id !== "string" || !point.id || ids.has(point.id)) throw new TypeError("Beeswarm points need distinct text ids");
    if (!Number.isFinite(point.position) || !Number.isFinite(point.radius) || point.radius <= 0) throw new RangeError("A beeswarm point needs a finite position and a positive radius");
    ids.add(point.id);
  }
  if (!Number.isFinite(gap) || gap < 0) throw new RangeError("A beeswarm gap must be a nonnegative finite number");
  const placed = [];
  const free = (point, offset) => placed.every((other) => Math.hypot(point.position - other.position, offset - other.offset) >= point.radius + other.radius + gap - 1e-9);
  for (const point of [...points].sort((a, b) => a.position - b.position)) {
    const candidates = [0];
    for (const other of placed) {
      const reach = point.radius + other.radius + gap, along = point.position - other.position;
      if (Math.abs(along) >= reach) continue;
      const rise = Math.sqrt(reach * reach - along * along);
      candidates.push(other.offset - rise, other.offset + rise);
    }
    const offset = candidates.filter((candidate) => free(point, candidate)).reduce((nearest, candidate) => (Math.abs(candidate) < Math.abs(nearest) || (Math.abs(candidate) === Math.abs(nearest) && candidate < nearest) ? candidate : nearest));
    placed.push({ ...point, offset });
  }
  const offsets = new Map(placed.map((point) => [point.id, point.offset]));
  return {
    points: points.map(({ id, position, radius }) => ({ id, position, offset: roundCoordinate(offsets.get(id)), radius })),
    above: roundCoordinate(Math.max(...placed.map((point) => point.radius - point.offset))),
    below: roundCoordinate(Math.max(...placed.map((point) => point.radius + point.offset))),
  };
}
