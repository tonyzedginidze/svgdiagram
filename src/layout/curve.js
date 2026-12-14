import { curveBasis, curveBasisClosed, curveCatmullRom, curveCatmullRomClosed, curveLinear, curveLinearClosed, curveNatural, line } from "d3-shape";

const CURVES = Object.freeze({
  linear: { open: curveLinear, closed: curveLinearClosed },
  catmullRom: { open: curveCatmullRom, closed: curveCatmullRomClosed },
  basis: { open: curveBasis, closed: curveBasisClosed },
  natural: { open: curveNatural },
});

export const SMOOTH_CURVES = Object.freeze(Object.keys(CURVES));

// A path through [x, y] points. catmullRom and natural pass through every point, basis only approaches the inner
// ones, and closed joins the last point back to the first. A function of x that must not overshoot its values takes
// monotoneTangents instead.
export function smoothPath(points, { curve = "catmullRom", closed = false } = {}) {
  if (!Array.isArray(points) || points.length < (closed ? 3 : 2) || points.some((point) => !Array.isArray(point) || point.length !== 2 || !point.every(Number.isFinite))) throw new TypeError("A smooth path needs finite [x, y] points: two when open, three when closed");
  const factory = CURVES[curve]?.[closed ? "closed" : "open"];
  if (!factory) throw new RangeError(`No ${closed ? "closed" : "open"} curve named ${curve}; use one of ${SMOOTH_CURVES.join(", ")}`);
  return line().curve(factory).digits(2)(points);
}

// The slope at each point of a curve through increasing xs that never overshoots its ys (Fritsch-Carlson): a flat
// tangent at every local extreme, and the weighted harmonic mean of the neighboring rises elsewhere.
export function monotoneTangents(xs, ys) {
  if (!Array.isArray(xs) || !Array.isArray(ys) || xs.length < 2 || xs.length !== ys.length || ![...xs, ...ys].every(Number.isFinite)) throw new TypeError("Monotone tangents need at least two finite xs and as many ys");
  if (xs.some((x, i) => i && x <= xs[i - 1])) throw new RangeError("Monotone tangents need strictly increasing xs");
  const rises = xs.slice(1).map((x, i) => (ys[i + 1] - ys[i]) / (x - xs[i]));
  return xs.map((_, i) => {
    if (i === 0) return rises[0];
    if (i === xs.length - 1) return rises.at(-1);
    const before = rises[i - 1], after = rises[i];
    if (before * after <= 0) return 0;
    const spanBefore = xs[i] - xs[i - 1], spanAfter = xs[i + 1] - xs[i];
    const weightBefore = 2 * spanAfter + spanBefore, weightAfter = spanAfter + 2 * spanBefore;
    return (weightBefore + weightAfter) / (weightBefore / before + weightAfter / after);
  });
}
