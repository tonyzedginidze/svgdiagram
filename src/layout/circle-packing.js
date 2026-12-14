import { packEnclose, packSiblings } from "d3-hierarchy";

// Front-chain circle packing (Wang et al., through d3-hierarchy): circles of these radii placed in the given order, each
// touching its neighbors with gap between rims, centered on the origin's smallest enclosing circle. Radii stay exact;
// returns { x, y, r } per radius in input order.
export function packCircles(radii, { gap = 0 } = {}) {
  if (!Array.isArray(radii) || !radii.length || radii.some((r) => !Number.isFinite(r) || r <= 0)) throw new RangeError("packCircles needs positive finite radii");
  if (!Number.isFinite(gap) || gap < 0) throw new RangeError("packCircles gap must be a nonnegative finite number");
  const circles = radii.map((r) => ({ r: r + gap / 2 }));
  packSiblings(circles);
  return circles.map(({ x, y }, index) => ({ x, y, r: radii[index] }));
}

// The smallest circle enclosing these circles ({ x, y, r }).
export function encloseCircles(circles) {
  if (!Array.isArray(circles) || !circles.length) throw new RangeError("encloseCircles needs at least one circle");
  const { x, y, r } = packEnclose(circles.map(({ x, y, r }) => ({ x, y, r })));
  return { x, y, r };
}
