import { computeTextCentres, greedyLayout, intersectionArea, intersectionAreaPath, normalizeSolution, scaleSolution, venn } from "@upsetjs/venn.js";
import { roundCoordinate } from "./coordinates.js";

const VENN = Object.freeze({ maxSets: 5, tolerance: 0.05 });

const regionKey = (sets) => [...sets].sort().join("\u0000");

function requireAreas(sets, overlaps) {
  if (!Array.isArray(sets) || sets.length < 2 || sets.length > VENN.maxSets) throw new TypeError(`A Venn layout takes 2 to ${VENN.maxSets} sets`);
  const sizes = new Map();
  for (const set of sets) {
    if (typeof set?.id !== "string" || !set.id || sizes.has(set.id)) throw new TypeError("Venn sets need distinct text ids");
    if (!Number.isFinite(set.size) || set.size <= 0) throw new RangeError("A Venn set needs a positive size");
    sizes.set(set.id, set.size);
  }
  if (!Array.isArray(overlaps)) throw new TypeError("A Venn layout needs its list of overlaps, even when empty");
  const seen = new Set();
  for (const overlap of overlaps) {
    if (!Array.isArray(overlap?.sets) || overlap.sets.length < 2 || new Set(overlap.sets).size !== overlap.sets.length || overlap.sets.some((id) => !sizes.has(id))) throw new TypeError("A Venn overlap names two or more different known sets");
    if (seen.has(regionKey(overlap.sets))) throw new TypeError(`The overlap of ${overlap.sets.join(" and ")} is given twice`);
    seen.add(regionKey(overlap.sets));
    if (!Number.isFinite(overlap.size) || overlap.size < 0 || overlap.size > Math.min(...overlap.sets.map((id) => sizes.get(id)))) throw new RangeError("A Venn overlap is at least zero and no larger than its smallest set");
  }
}

// Circles whose areas are the sets' sizes and whose overlaps are drawn to the same scale, fitted in a width by height
// box. An overlap's size is everything its sets share, including what a third set also shares; a pair not listed
// shares nothing. Circles cannot draw every combination of sizes, so the layout throws when any overlap would be off
// by more than tolerance, a share of its smallest set, instead of drawing a false area.
//
// - circles: { id, x, y, r } per set.
// - regions: one per set and listed overlap: sets, size, path (the whole shared area), exclusivePath (the part no
//   further listed set shares; fill it with the even-odd rule) and label, the [x, y] center of that exclusive part,
//   null when other sets cover the region completely.
export function layoutVenn({ sets, overlaps, width, height, padding = 0, tolerance = VENN.tolerance }) {
  requireAreas(sets, overlaps);
  if (![width, height].every((value) => Number.isFinite(value) && value > 0) || !Number.isFinite(padding) || padding < 0 || padding * 2 >= Math.min(width, height)) throw new RangeError("A Venn layout needs a positive width and height and padding that leaves room inside them");
  if (!Number.isFinite(tolerance) || tolerance <= 0 || tolerance > 1) throw new RangeError("A Venn tolerance is a share above 0, up to 1");
  const areas = [...sets.map((set) => ({ sets: [set.id], size: set.size })), ...overlaps.map((overlap) => ({ sets: [...overlap.sets], size: overlap.size }))];
  const solution = venn(areas, { initialLayout: greedyLayout });
  const placed = scaleSolution(normalizeSolution(solution, Math.PI / 2), width, height, padding, false);
  const unit = sets[0].size / (Math.PI * placed[sets[0].id].radius ** 2);
  const pairs = sets.flatMap((first, index) => sets.slice(index + 1).map((second) => [first.id, second.id]));
  const listed = new Map(overlaps.map((overlap) => [regionKey(overlap.sets), overlap.size]));
  for (const ids of [...overlaps.map((overlap) => overlap.sets), ...pairs.filter((pair) => !listed.has(regionKey(pair)))]) {
    const drawn = intersectionArea(ids.map((id) => placed[id])) * unit, size = listed.get(regionKey(ids)) ?? 0;
    const smallest = Math.min(...ids.map((id) => sets.find((set) => set.id === id).size));
    if (Math.abs(drawn - size) > tolerance * smallest) throw new RangeError(`Circles cannot draw the overlap of ${ids.join(" and ")} to scale: ${size} would show as ${roundCoordinate(drawn)}`);
  }
  const drawable = areas.filter((area) => area.size > 0);
  const centres = computeTextCentres(placed, drawable);
  const shared = (ids) => intersectionAreaPath(ids.map((id) => placed[id]), 2).replace(/\s+/g, " ").trim();
  return {
    circles: sets.map(({ id }) => ({ id, x: roundCoordinate(placed[id].x), y: roundCoordinate(placed[id].y), r: roundCoordinate(placed[id].radius) })),
    regions: drawable.map((area) => {
      const path = shared(area.sets), within = drawable.filter((other) => other.sets.length > area.sets.length && area.sets.every((id) => other.sets.includes(id)));
      const centre = centres[area.sets];
      return {
        sets: area.sets,
        size: area.size,
        path,
        exclusivePath: [path, ...within.map((other) => shared(other.sets))].join(" "),
        label: centre && centre.disjoint !== true && Number.isFinite(centre.x) ? [roundCoordinate(centre.x), roundCoordinate(centre.y)] : null,
      };
    }),
  };
}
