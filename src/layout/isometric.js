import polygonClipping from "polygon-clipping";
import { roundCoordinate } from "./coordinates.js";

// Every solid is lit from above and the +v side: tops lightest, +v faces in their base color, +u faces shaded
// (prismFaceFills), so a cast shadow falls toward -v, SHADOW_REACH of the solid's height long.
const SHADOW_REACH = 0.5;
// Round solids are sampled every 7.5°, so their silhouette points (-45° and 135°) are exact samples.
const ROUND_SEGMENTS = 48;

// Projects [u, v, z] grid points to the page: u runs right and down, v left and down, z straight up.
// unitY / unitX = 1 / sqrt(3) gives true isometric 30° edges.
export function isometricProjection({ x, y, unitX, unitY = unitX / Math.sqrt(3), unitZ }) {
  return ([u, v, z]) => [roundCoordinate(x + (u - v) * unitX), roundCoordinate(y + (u + v) * unitY - z * unitZ)];
}

// The three faces of an axis-aligned box a viewer above the +u, +v corner sees: top (z max), left (v max), right (u max).
export function boxFaces(project, [u, v, z], [du, dv, dz]) {
  const u1 = u + du, v1 = v + dv, z1 = z + dz;
  return {
    top: [[u, v, z1], [u1, v, z1], [u1, v1, z1], [u, v1, z1]].map(project),
    left: [[u, v1, z], [u1, v1, z], [u1, v1, z1], [u, v1, z1]].map(project),
    right: [[u1, v, z], [u1, v1, z], [u1, v1, z1], [u1, v, z1]].map(project),
  };
}

const separated = (a, b) =>
  a.at[0] + a.size[0] <= b.at[0] || a.at[1] + a.size[1] <= b.at[1] || a.at[2] + a.size[2] <= b.at[2];

// Preserve an exact paint order on any axis. Only consider rounding when neither direction separates
// the boxes. Shared edges can differ by a floating-point step (34.46 + 40 vs 74.46).
const touches = (a, b) => a.at.some((start, axis) => {
  const end = start + a.size[axis], next = b.at[axis];
  return end - next <= Number.EPSILON * Math.max(Math.abs(end), Math.abs(next));
});
const behind = (a, b) => separated(a, b) || (!separated(b, a) && touches(a, b));

// Orders non-intersecting boxes ({ at, size }) back to front, so painting in order lets nearer boxes cover farther ones.
export function isometricPaintOrder(boxes) {
  boxes.forEach((box, index) => boxes.slice(index + 1).forEach((other) => {
    if (!behind(box, other) && !behind(other, box)) throw new TypeError("Boxes intersect, so no back-to-front order exists");
  }));
  const remaining = [...boxes], ordered = [];
  while (remaining.length) {
    const index = remaining.findIndex((box) => remaining.every((other) => other === box || !behind(other, box) || behind(box, other)));
    if (index < 0) throw new TypeError("Boxes form a covering cycle, so no back-to-front order exists");
    ordered.push(...remaining.splice(index, 1));
  }
  return ordered;
}

// How far a side may turn from facing the viewer straight on and still count as facing it: rounding noise in derived
// coordinates must not flip a front face between shades or hide an edge-on one.
const FACING_TOLERANCE = 1e-6;

// The box face an upright side with this outward [u, v] normal shades like ("left" faces +v, "right" faces +u; a side
// facing the viewer straight on shades as "left"), or null when it turns away from the viewer.
function sideFacing(normalU, normalV) {
  if ((normalU + normalV) / Math.hypot(normalU, normalV) <= FACING_TOLERANCE) return null;
  return lightFacing(normalU, normalV);
}

// The box face an upright side with this outward [u, v] normal shades like under the shared light, wherever the viewer
// stands: "left" when it turns toward +v (or faces +u and +v equally), "right" when it turns toward +u.
function lightFacing(normalU, normalV) {
  return (normalV - normalU) / Math.hypot(normalU, normalV) >= -FACING_TOLERANCE ? "left" : "right";
}

// The visible faces of a prism standing on a [u, v] polygon from z to z + dz: its top and the sides whose outward
// normal points toward the viewer, each tagged with the box face it shades like (sideFacing).
export function prismFaces(project, polygon, z, dz) {
  const area = polygon.reduce((sum, [u, v], index) => {
    const [nextU, nextV] = polygon[(index + 1) % polygon.length];
    return sum + u * nextV - nextU * v;
  }, 0);
  const sides = polygon.flatMap(([u, v], index) => {
    const [nextU, nextV] = polygon[(index + 1) % polygon.length];
    const facing = sideFacing(Math.sign(area) * (nextV - v), -Math.sign(area) * (nextU - u));
    if (!facing) return [];
    return [{ facing, points: [[u, v, z], [nextU, nextV, z], [nextU, nextV, z + dz], [u, v, z + dz]].map(project) }];
  });
  return { top: polygon.map(([u, v]) => project([u, v, z + dz])), sides };
}

// The [u, v] direction, on the floor, toward a viewer above the floor that a parallel projection shows: the null
// direction of its linear part, turned to rise toward the viewer.
function floorViewDirection(project) {
  const reach = 100, origin = project([0, 0, 0]);
  const [du, dv, dz] = [[reach, 0, 0], [0, reach, 0], [0, 0, reach]].map((point) => project(point).map((value, axis) => value - origin[axis]));
  const view = [dv[0] * dz[1] - dz[0] * dv[1], dz[0] * du[1] - du[0] * dz[1], du[0] * dv[1] - dv[0] * du[1]];
  if (!(view[2] > 0) && !(view[2] < 0)) throw new RangeError("An extrusion needs a projection that shows the floor from above");
  const sign = Math.sign(view[2]), length = Math.hypot(view[0], view[1]);
  return length ? [(sign * view[0]) / length, (sign * view[1]) / length] : [0, 0];
}

// Consecutive edges of a ring that the viewer sees and the light shades alike, as runs of [u, v] points. normalSign
// turns each edge's left-hand normal outward from the solid: the ring's own outside for the outer ring, its inside
// for a hole.
function visibleRuns(ring, normalSign, view) {
  const facing = ring.map(([u, v], index) => {
    const [nextU, nextV] = ring[(index + 1) % ring.length];
    const normal = [normalSign * (nextV - v), -normalSign * (nextU - u)];
    const length = Math.hypot(...normal);
    if ((normal[0] * view[0] + normal[1] * view[1]) / length <= FACING_TOLERANCE) return null;
    return lightFacing(...normal);
  });
  const start = facing.findIndex((face, index) => face !== facing[(index - 1 + ring.length) % ring.length]);
  if (start < 0) return facing[0] ? [{ facing: facing[0], points: [...ring, ring[0]] }] : [];
  const runs = [];
  for (let step = 0; step < ring.length; step++) {
    const index = (start + step) % ring.length, face = facing[index];
    if (!face) continue;
    const end = ring[(index + 1) % ring.length], previous = runs.at(-1);
    if (previous && previous.facing === face && previous.last === (index - 1 + ring.length) % ring.length) {
      previous.points.push(end);
      previous.last = index;
    } else runs.push({ facing: face, last: index, points: [ring[index], end] });
  }
  return runs.map(({ facing: face, points }) => ({ facing: face, points }));
}

// Whether run a stands farther from the viewer than run b where their spans across the view overlap, or null where
// they do not overlap. Each visible run moves one way across the view, so it has one depth at each point of its span.
function fartherRun(a, b, view) {
  const across = ([u, v]) => u * -view[1] + v * view[0], depth = ([u, v]) => u * view[0] + v * view[1];
  const span = (points) => [Math.min(...points.map(across)), Math.max(...points.map(across))];
  const [aFrom, aTo] = span(a), [bFrom, bTo] = span(b);
  const from = Math.max(aFrom, bFrom), to = Math.min(aTo, bTo);
  if (to - from <= FACING_TOLERANCE) return null;
  const at = (points, position) => {
    for (let index = 1; index < points.length; index++) {
      const [s0, s1] = [across(points[index - 1]), across(points[index])];
      if ((position - s0) * (position - s1) <= 0 && s0 !== s1) {
        const t = (position - s0) / (s1 - s0);
        return depth(points[index - 1]) + t * (depth(points[index]) - depth(points[index - 1]));
      }
    }
    throw new RangeError("A visible run must span the position it is read at");
  };
  const middle = (from + to) / 2;
  return at(a, middle) < at(b, middle);
}

// The visible faces of a solid of height dz standing at z on a [u, v] floor polygon given as rings, outer first and
// then its holes (as visibleParts, unionParts and glyphContours give them), under any parallel projection that shows
// the floor from above: its top (the outer ring) with its holes, and its sides, one per run of consecutive edges the
// viewer sees that the light shades alike (lightFacing), tagged like prismFaces' sides. A hole shows the far side of
// its own wall. Sides are ordered back to front, so painting them in order and the top last draws a non-convex solid
// correctly; separate solids still paint back to front.
export function extrusionFaces(project, rings, z, dz) {
  if (!Array.isArray(rings) || !rings.length || !rings.every((ring) => Array.isArray(ring) && ring.length >= 3 && ring.every((point) => point.length === 2 && point.every(Number.isFinite)))) {
    throw new TypeError("An extrusion needs an outer ring and holes of at least three finite [u, v] points each");
  }
  if (!Number.isFinite(z) || !(dz > 0)) throw new RangeError("An extrusion needs a finite base and a positive height");
  const view = floorViewDirection(project);
  const runs = rings.flatMap((ring, index) => {
    const area = ring.reduce((sum, [u, v], at) => {
      const [nextU, nextV] = ring[(at + 1) % ring.length];
      return sum + u * nextV - nextU * v;
    }, 0);
    return visibleRuns(ring, (index === 0 ? 1 : -1) * Math.sign(area), view);
  });
  const behind = runs.map(() => new Set());
  runs.forEach((run, index) => runs.slice(index + 1).forEach((other, offset) => {
    const farther = fartherRun(run.points, other.points, view);
    if (farther === true) behind[index + offset + 1].add(index);
    if (farther === false) behind[index].add(index + offset + 1);
  }));
  const painted = new Set(), order = [];
  while (order.length < runs.length) {
    const next = runs.findIndex((_, index) => !painted.has(index) && [...behind[index]].every((farther) => painted.has(farther)));
    if (next < 0) throw new RangeError("An extrusion's walls form a covering cycle, so its rings must not cross");
    painted.add(next);
    order.push(next);
  }
  const face = (points) => distinctPoints(points.map(project));
  return {
    top: face(rings[0].map(([u, v]) => [u, v, z + dz])),
    holes: rings.slice(1).map((ring) => face(ring.map(([u, v]) => [u, v, z + dz]))),
    sides: order.map((index) => {
      const { facing, points } = runs[index];
      return { facing, points: face([...points.map(([u, v]) => [u, v, z]), ...[...points].reverse().map(([u, v]) => [u, v, z + dz])]) };
    }).filter((side) => side.points.length >= 3),
  };
}

// An SVG transform that lays face-local content into the plane of an upright face: local x runs from `point` along the
// face's horizontal `direction` ([du, dv], e.g. [1, 0] or [0, -1]) one page pixel of width at a time, local y straight down.
export function uprightFaceTransform(project, [u, v, z], [du, dv]) {
  const [x, y] = project([u, v, z]), [nextX, nextY] = project([u + du, v + dv, z]);
  if (nextX === x) throw new RangeError("An upright face's direction must move across the page");
  return `matrix(1 ${roundCoordinate((nextY - y) / (nextX - x))} 0 1 ${x} ${y})`;
}

// An SVG transform that lays local content flat on a horizontal plane at height z: local x runs along `xDirection` and
// local y along `yDirection` ([du, dv] each), one grid unit per local pixel, so text and icons lie on a roof or floor.
export function flatFaceTransform(project, [u, v, z], xDirection = [1, 0], yDirection = [0, 1]) {
  const reach = 100, [x, y] = project([u, v, z]);
  const step = ([du, dv]) => {
    const [nextX, nextY] = project([u + du * reach, v + dv * reach, z]);
    return [roundCoordinate((nextX - x) / reach), roundCoordinate((nextY - y) / reach)];
  };
  return `matrix(${[...step(xDirection), ...step(yDirection), x, y].join(" ")})`;
}

// The convex hull of [u, v] points, counter-clockwise.
function convexHull(points) {
  const sorted = [...points].sort(([au, av], [bu, bv]) => au - bu || av - bv);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const chain = (list) => list.reduce((hull, point) => {
    while (hull.length >= 2 && cross(hull[hull.length - 2], hull[hull.length - 1], point) <= 0) hull.pop();
    return [...hull, point];
  }, []);
  const lower = chain(sorted), upper = chain([...sorted].reverse());
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

// How many [u, v] grid units of floor, along v, one unit of height spans on the page, so a shadow's length follows the
// solid's drawn height whatever units the projection uses for each axis.
function heightOnFloor(project) {
  const reach = 100, [x, y] = project([0, 0, 0]);
  const [, top] = project([0, 0, reach]), [alongX, alongY] = project([0, reach, 0]);
  return (y - top) / Math.hypot(alongX - x, alongY - y);
}

// The [u, v] outline of the floor shadow a solid of height (in the projection's z units) standing on a convex footprint
// casts away from the light: what castShadow projects, for sizing a floor to hold it.
export function shadowFootprint(project, footprint, height) {
  const reach = height * heightOnFloor(project) * SHADOW_REACH;
  return convexHull([...footprint, ...footprint.map(([u, v]) => [u, v - reach])]);
}

// The floor shadow, on the floor at height z, of a solid of height standing on a convex footprint.
export function castShadow(project, footprint, z, height) {
  return shadowFootprint(project, footprint, height).map(([u, v]) => project([u, v, z]));
}

// The darker band where a solid meets the floor: its convex footprint grown by spread grid units on every side.
export function contactShadow(project, footprint, z, spread = 0) {
  if (!Number.isFinite(spread) || spread < 0) throw new RangeError("Contact shadow spread must be a non-negative number");
  const grown = footprint.flatMap(([u, v]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([su, sv]) => [u + su * spread, v + sv * spread]));
  return convexHull(grown).map(([u, v]) => project([u, v, z]));
}

// The visible faces of an upright cylinder (or a cone frustum, when topRadius differs) on a circle centered at [u, v]:
// its top and one "round" side spanning the silhouette, sampled on the same angles so the two share their front rim.
export function cylinderFaces(project, [u, v, z], radius, height, topRadius = radius) {
  const angle = (index) => (index * 2 * Math.PI) / ROUND_SEGMENTS;
  const ring = (r, level, indices) => indices.map((index) => project([u + r * Math.cos(angle(index)), v + r * Math.sin(angle(index)), level]));
  const quarter = ROUND_SEGMENTS / 8;
  const front = Array.from({ length: ROUND_SEGMENTS / 2 + 1 }, (_, step) => 3 * quarter - step);
  return {
    top: ring(topRadius, z + height, Array.from({ length: ROUND_SEGMENTS }, (_, index) => index)),
    sides: [{ facing: "round", points: [...ring(radius, z, front), ...ring(topRadius, z + height, [...front].reverse())] }],
  };
}

// The parts of a page polygon that the cover polygons leave visible, as polygons of [x, y] rings (outer ring first, then
// holes), so labels and routes keep to what a viewer can actually see.
export function visibleParts(polygon, covers) {
  return polygonClipping
    .difference([polygon], ...covers.map((cover) => [cover]))
    .map((rings) => rings.map((ring) => ring.slice(0, -1)));
}

export function intersectParts(polygon, other) {
  return polygonClipping
    .intersection([polygon], [other])
    .map((rings) => rings.map((ring) => ring.slice(0, -1)));
}

export function unionParts(polygons) {
  if (!Array.isArray(polygons) || !polygons.length) throw new TypeError("Polygon union needs at least one polygon");
  return polygonClipping
    .union(...polygons.map((polygon) => [polygon]))
    .map((rings) => rings.map((ring) => ring.slice(0, -1)));
}

// Floor coordinates for solids standing corner-on in a row across the page: along runs across it (u - v), depth down
// it (u + v).
export function diagonalFloorPoint([along, depth]) {
  return [(along + depth) / 2, (depth - along) / 2];
}

// A slab's horizontal front edge spans left to right; its depth recedes along -v.
export function frontFacingFootprint(left, right, depth) {
  if (![left, right, depth].every(Number.isFinite) || right <= left || depth <= 0) throw new RangeError("A front-facing footprint needs ordered finite edges and positive depth");
  return [[left / 2, -left / 2], [right / 2, -right / 2], [right / 2, -right / 2 - depth], [left / 2, -left / 2 - depth]];
}

// The [u, v] outline of a floor plinth under solids standing corner-on along the page's diagonal: the box that holds
// every standing and shadow point, cut by a band of depth whose back edge holds them too and whose front edge, straight
// across the page, spans every standing point, with margin ({ back, front, side }) grid units to spare. The ends turn at
// square corners. Draw it with prismFaces; its front face is the side facing the viewer straight on.
export function diagonalFloor(standing, shadows, margin) {
  const all = [...standing, ...shadows];
  const back = Math.min(...all.map(([u, v]) => u + v)) - margin.back;
  const front = Math.max(...standing.map(([u, v]) => u + v)) + margin.front;
  const uMin = Math.min(...all.map(([u]) => u)) - margin.side;
  const vMin = Math.min(...all.map(([, v]) => v)) - margin.side;
  const uMax = Math.max(...all.map(([u]) => u + margin.side), ...standing.map(([u, v]) => (front + u - v + margin.side) / 2));
  const vMax = Math.max(...all.map(([, v]) => v + margin.side), ...standing.map(([u, v]) => (front - u + v + margin.side) / 2));
  return [[uMin, back - uMin], [uMin, vMax], [front - vMax, vMax], [uMax, front - uMax], [uMax, vMin], [back - vMin, vMin]];
}

// Floor angles are degrees clockwise from the back of the floor (the page's top), as radial.js reads them on the page:
// 90 is the right of the page, 180 the front, 270 the left.
const floorRadians = (angle) => ((angle + 225) * Math.PI) / 180;

// The [u, v] point radius grid units from center at a floor angle.
export function floorCirclePoint([u, v], radius, angle) {
  return [u + radius * Math.cos(floorRadians(angle)), v + radius * Math.sin(floorRadians(angle))];
}

// Projected points with consecutive repeats dropped, first and last included, so no face has a zero-length edge.
function distinctPoints(points) {
  return points.filter((point, index) => {
    const previous = points[(index + points.length - 1) % points.length];
    return points.length === 1 || point[0] !== previous[0] || point[1] !== previous[1];
  });
}

// The visible faces of an annulus sector of height standing at z around [u, v], from startAngle clockwise to endAngle
// (floor angles, less than a full turn apart): its top and every visible side tagged as sideFacing shades it. The outer
// wall shows on the front half of the floor and the inner wall, through the hole, on the back half; each visible run of
// a curved wall shades as one face, as its middle turns, so neighbouring sectors change shade at their seams rather
// than in a crease across one wall. A radial cut shows when it faces the viewer. Walls are sampled on the same angles
// as cylinderFaces plus both ends, so each side shares its top edge with the top. A sector too thin to show on the page
// has no faces: null.
export function ringSectorFaces(project, [u, v, z], innerRadius, outerRadius, startAngle, endAngle, height) {
  if (!(innerRadius >= 0 && outerRadius > innerRadius)) throw new RangeError("A ring sector needs 0 ≤ innerRadius < outerRadius");
  if (!(endAngle > startAngle && endAngle - startAngle < 360)) throw new RangeError("A ring sector runs clockwise less than a full turn");
  const step = 360 / ROUND_SEGMENTS;
  const angles = [startAngle];
  for (let index = Math.floor(startAngle / step) + 1; index * step < endAngle; index += 1) angles.push(index * step);
  angles.push(endAngle);
  const at = (radius, angle, level) => [...floorCirclePoint([u, v], radius, angle), level];
  const face = (corners) => {
    const points = distinctPoints(corners.map(project));
    return points.length >= 3 ? points : null;
  };
  const top = face([...angles.map((angle) => at(outerRadius, angle, z + height)), ...[...angles].reverse().map((angle) => at(innerRadius, angle, z + height))]);
  if (!top) return null;
  const facingAt = (angle, outward) => sideFacing(outward * Math.cos(floorRadians(angle)), outward * Math.sin(floorRadians(angle)));
  const wall = (radius, outward) => angles.slice(1).reduce((runs, angle, index) => {
    const visible = facingAt((angles[index] + angle) / 2, outward) !== null, last = runs.at(-1);
    if (last && last.visible === visible) last.angles.push(angle);
    else runs.push({ visible, angles: [angles[index], angle] });
    return runs;
  }, []).filter((run) => run.visible).map((run) => ({
    facing: facingAt((run.angles[0] + run.angles.at(-1)) / 2, outward),
    points: face([...run.angles.map((angle) => at(radius, angle, z)), ...[...run.angles].reverse().map((angle) => at(radius, angle, z + height))]),
  }));
  const cut = (angle, turn) => {
    const radians = floorRadians(angle);
    const facing = sideFacing(-turn * Math.sin(radians), turn * Math.cos(radians));
    return { facing, points: facing && face([at(innerRadius, angle, z), at(outerRadius, angle, z), at(outerRadius, angle, z + height), at(innerRadius, angle, z + height)]) };
  };
  const sides = [...(innerRadius > 0 ? wall(innerRadius, -1) : []), cut(startAngle, -1), cut(endAngle, 1), ...wall(outerRadius, 1)];
  return { top, sides: sides.filter((side) => side.points) };
}

// How near the viewer a ring sector's nearest point stands, from -1 at the back of the floor to 1 at its front.
function sectorNearness({ startAngle, endAngle }) {
  if ((((180 - startAngle) % 360) + 360) % 360 <= endAngle - startAngle) return 1;
  return Math.max(-Math.cos((startAngle * Math.PI) / 180), -Math.cos((endAngle * Math.PI) / 180));
}

// Orders sectors ({ startAngle, endAngle }) of one ring (one center, radii, base and height) back to front: across each
// seam the sector nearer the front of the floor covers the other's cut, and the front sectors' tops cover the inner
// wall seen through the hole, so each sector paints after every sector whose nearest point lies farther back.
export function ringSectorPaintOrder(sectors) {
  return [...sectors].sort((a, b) => sectorNearness(a) - sectorNearness(b));
}
