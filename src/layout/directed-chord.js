import { ribbonArrow } from "d3-chord";

const CHORD = Object.freeze({ headLength: 10 });

function angularSpan(value, name) {
  if (!value || ![value.start, value.end].every(Number.isFinite) || value.start < 0 || value.end > 360 || value.end <= value.start) throw new RangeError(`A chord ${name} needs an increasing interval within one clockwise turn`);
  return { startAngle: value.start * Math.PI / 180, endAngle: value.end * Math.PI / 180 };
}

// Like the other radial helpers, angles are degrees clockwise from twelve o'clock. Translate the returned origin-centered path in its SVG group.
export function directedChordPath({ radius, source, target, headLength = CHORD.headLength }) {
  if (!Number.isFinite(radius) || radius <= 0 || !Number.isFinite(headLength) || headLength <= 0 || headLength >= radius) throw new RangeError("A directed chord needs a positive radius and a shorter positive arrowhead");
  const spans = { source: angularSpan(source, "source"), target: angularSpan(target, "target") };
  if (Math.max(source.start, target.start) < Math.min(source.end, target.end)) throw new RangeError("Directed chord source and target intervals must not overlap");
  const path = ribbonArrow().radius(radius).headRadius(headLength)(spans);
  if (!path || !path.includes("A") || /NaN|Infinity/.test(path)) throw new RangeError("The directed chord cannot retain its positive source arc at these coordinates");
  return path;
}
