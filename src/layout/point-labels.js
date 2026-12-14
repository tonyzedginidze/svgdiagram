import { boxesOverlap } from "./radial-labels.js";
import { TextFitError } from "../text/text-fit-error.js";
import { segmentBoxRange } from "./segment-box.js";

function boundsOf({ x, y, width, height }) {
  return { left: x, top: y, right: x + width, bottom: y + height };
}

const DIAGONAL = Math.SQRT1_2;
const MAX_CONSTRAINED_STATES = 10000;

function discTouchesBox(x, y, radius, box) {
  const nearestX = Math.max(box.x, Math.min(x, box.x + box.width)),
    nearestY = Math.max(box.y, Math.min(y, box.y + box.height));
  return (nearestX - x) ** 2 + (nearestY - y) ** 2 < radius ** 2;
}

// Eight positions around a point at the given distance: right, left, above, below, then the diagonals. Round marks put a
// diagonal label's near corner on the circle through that distance; square marks keep it outside the reach square.
function candidateBoxes(point, distance, { width, height }, round) {
  const d = round ? distance * DIAGONAL : distance;
  return [
    [point.x + distance, point.y - height / 2],
    [point.x - distance - width, point.y - height / 2],
    [point.x - width / 2, point.y - distance - height],
    [point.x - width / 2, point.y + distance],
    [point.x + d, point.y - d - height],
    [point.x - d - width, point.y - d - height],
    [point.x + d, point.y + d],
    [point.x - d - width, point.y + d],
  ].map(([x, y]) => ({ x, y, width, height }));
}

function leaderTo(point, reach, box) {
  const toX = Math.max(box.x, Math.min(point.x, box.x + box.width)),
    toY = Math.max(box.y, Math.min(point.y, box.y + box.height)),
    length = Math.hypot(toX - point.x, toY - point.y);
  return {
    first: [point.x + ((toX - point.x) * reach) / length, point.y + ((toY - point.y) * reach) / length],
    last: [toX, toY],
  };
}

// A point may carry its own reach (a sized mark); a point without text keeps its mark clear without taking a label.
// `round` clears labels against the marks' discs rather than their squares. With `leader`, a label with no clear spot
// beside its mark may sit that much further out, and the result carries the leader segment from the mark's edge.
// `obstacles` are segments a label never crosses; `avoid` are segments a label crosses only when no position clears them.
// `acceptLayout` requests a bounded search of complete layouts for additional relationship-specific constraints.
export function placePointLabels(points, { bounds, reach: sharedReach, gap, obstacles = [], avoid = [], round = false, leader, acceptLayout }) {
  for (const [segments, what] of [[obstacles, "obstacles"], [avoid, "avoid"]]) {
    if (!Array.isArray(segments)) throw new TypeError(`Point-label ${what} must be an array of segments`);
    for (const segment of segments) segmentBoxRange(segment.first, segment.last, bounds);
  }
  const reachOf = (point) => point.reach ?? sharedReach;
  const clearOfMarks = (box) =>
    !points.some((other) =>
      round
        ? discTouchesBox(other.x, other.y, reachOf(other), box)
        : boxesOverlap(
            boundsOf(box),
            boundsOf({ x: other.x - reachOf(other), y: other.y - reachOf(other), width: reachOf(other) * 2, height: reachOf(other) * 2 }),
          ),
    );
  const clearOf = (segments, box) =>
    !segments.some(({ first, last }) => segmentBoxRange(first, last, {
      x: box.x - gap / 2,
      y: box.y - gap / 2,
      width: box.width + gap,
      height: box.height + gap,
    }) !== null);
  if (acceptLayout !== undefined && typeof acceptLayout !== 'function') throw new TypeError('Point-label acceptLayout must be a function');
  const candidatesFor = (point, placed) => {
    const reach = reachOf(point);
    const fits = (box) =>
      box.x >= bounds.x &&
      box.y >= bounds.y &&
      box.x + box.width <= bounds.x + bounds.width &&
      box.y + box.height <= bounds.y + bounds.height &&
      clearOf(obstacles, box) &&
      !placed.some((other) => boxesOverlap(boundsOf(box), boundsOf(other.label), gap / 2)) &&
      clearOfMarks(box);
    return [
      ...candidateBoxes(point, reach + gap, point.text, round),
      ...(leader === undefined ? [] : candidateBoxes(point, reach + gap + leader, point.text, round).map((box) => ({ ...box, far: true }))),
    ].filter(fits);
  };
  const attach = (point, chosen) => {
    const { far, ...label } = chosen;
    return far ? { ...point, label, leader: leaderTo(point, reachOf(point), label) } : { ...point, label };
  };
  const labeled = points.filter(point => point.text);
  if (acceptLayout) {
    const stack = [{ index: 0, placed: [] }];
    let visited = 0;
    while (stack.length) {
      if (++visited > MAX_CONSTRAINED_STATES) throw new TextFitError('Point-label layout search reached its limit before resolving the supplied points');
      const { index, placed } = stack.pop();
      if (index === labeled.length) {
        if (acceptLayout(placed)) return placed;
        continue;
      }
      const point = labeled[index], candidates = candidatesFor(point, placed);
      const preferred = candidates.filter(box => clearOf(avoid, box));
      const remainder = candidates.filter(box => !clearOf(avoid, box));
      for (const chosen of [...preferred, ...remainder].reverse()) stack.push({ index: index + 1, placed: [...placed, attach(point, chosen)] });
    }
    throw new TextFitError('Point labels and leaders have no clear layout within the supplied bounds; use fewer named points, without moving their coordinates');
  }
  const placed = [];
  for (const point of labeled) {
    const candidates = candidatesFor(point, placed);
    const chosen = candidates.find((box) => clearOf(avoid, box)) ?? candidates[0];
    if (!chosen) throw new TextFitError(`Point ${point.key} has no clear label space at its supplied position; use fewer named points, without moving their coordinates`);
    placed.push(attach(point, chosen));
  }
  return placed;
}
