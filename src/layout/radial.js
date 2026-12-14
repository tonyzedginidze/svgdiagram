import { roundCoordinate } from "./coordinates.js";

// Angles are degrees clockwise from the top (12 o'clock), the way people read cycles and clock faces.
const toRadians = (angle) => ((angle - 90) * Math.PI) / 180;

// The point at angle on a circle around cx, cy, rounded for SVG output.
export function pointOnCircle({ cx, cy, radius, angle }) {
  const radians = toRadians(angle);
  return [roundCoordinate(cx + radius * Math.cos(radians)), roundCoordinate(cy + radius * Math.sin(radians))];
}

// count angles spread evenly around the circle, the first at start (the top by default).
export function evenAngles(count, { start = 0 } = {}) {
  if (!Number.isInteger(count) || count < 1) throw new RangeError("evenAngles needs a positive whole count");
  return Array.from({ length: count }, (_, index) => start + (360 * index) / count);
}

function sweepFlags(start, end) {
  const sweep = end - start;
  if (!(sweep > 0 && sweep <= 360)) throw new RangeError("An arc must sweep clockwise more than 0° and at most 360°");
  return { large: sweep > 180 ? 1 : 0 };
}

// An open arc path along a circle, clockwise from start to end; a full turn is drawn as two halves.
export function arcPath({ cx, cy, radius, start, end }) {
  const { large } = sweepFlags(start, end);
  const [x1, y1] = pointOnCircle({ cx, cy, radius, angle: start });
  const [x2, y2] = pointOnCircle({ cx, cy, radius, angle: end });
  if (large && x1 === x2 && y1 === y2) {
    const middle = start + (end - start) / 2;
    return `${arcPath({ cx, cy, radius, start, end: middle })}${arcPath({ cx, cy, radius, start: middle, end }).replace(/^M[^A]*/, "")}`;
  }
  return `M${x1} ${y1}A${radius} ${radius} 0 ${large} 1 ${x2} ${y2}`;
}

// A closed ring segment between inner and outer radii, clockwise from start to end: a donut slice, or a pie slice when
// inner is 0.
export function sectorPath({ cx, cy, inner, outer, start, end }) {
  if (!(inner >= 0 && outer > inner)) throw new RangeError("A sector needs 0 ≤ inner < outer");
  const { large } = sweepFlags(start, end);
  const [ox1, oy1] = pointOnCircle({ cx, cy, radius: outer, angle: start });
  const [ox2, oy2] = pointOnCircle({ cx, cy, radius: outer, angle: end });
  if (large && ox1 === ox2 && oy1 === oy2) {
    const outerArc = arcPath({ cx, cy, radius: outer, start, end });
    if (!inner) return `${outerArc}Z`;
    const [ix, iy] = pointOnCircle({ cx, cy, radius: inner, angle: end });
    const [mx, my] = pointOnCircle({ cx, cy, radius: inner, angle: start + (end - start) / 2 });
    return `${outerArc}Z M${ix} ${iy}A${inner} ${inner} 0 0 0 ${mx} ${my}A${inner} ${inner} 0 0 0 ${ix} ${iy}Z`;
  }
  const outerArc = `M${ox1} ${oy1}A${outer} ${outer} 0 ${large} 1 ${ox2} ${oy2}`;
  if (!inner) return `${outerArc}L${roundCoordinate(cx)} ${roundCoordinate(cy)}Z`;
  const [ix2, iy2] = pointOnCircle({ cx, cy, radius: inner, angle: end });
  const [ix1, iy1] = pointOnCircle({ cx, cy, radius: inner, angle: start });
  if (large && ix1 === ix2 && iy1 === iy2) {
    const [mx, my] = pointOnCircle({ cx, cy, radius: inner, angle: start + (end - start) / 2 });
    return `${outerArc}L${ix2} ${iy2}A${inner} ${inner} 0 0 0 ${mx} ${my}A${inner} ${inner} 0 0 0 ${ix1} ${iy1}Z`;
  }
  return `${outerArc}L${ix2} ${iy2}A${inner} ${inner} 0 ${large} 0 ${ix1} ${iy1}Z`;
}
