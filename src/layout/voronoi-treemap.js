import { hierarchy } from "d3-hierarchy";
import { voronoiTreemap } from "d3-voronoi-treemap";
import { roundCoordinate } from "./coordinates.js";
import { interiorLabelPoint } from "./label-point.js";
import { seededRandom } from "./seeded-random.js";

const TREEMAP = Object.freeze({ convergence: 0.001, maxIterations: 400, tolerance: 0.02, maxLeaves: 60 });

function polygonArea(points) {
  return Math.abs(points.reduce((sum, point, index) => sum + point[0] * points[(index + 1) % points.length][1] - points[(index + 1) % points.length][0] * point[1], 0)) / 2;
}

function requireConvex(outline) {
  if (!Array.isArray(outline) || outline.length < 3 || outline.some((point) => !Array.isArray(point) || point.length !== 2 || !point.every(Number.isFinite))) throw new TypeError("A cell treemap outline is a list of at least three finite [x, y] points");
  const turns = outline.map((point, index) => {
    const next = outline[(index + 1) % outline.length], after = outline[(index + 2) % outline.length];
    return (next[0] - point[0]) * (after[1] - next[1]) - (next[1] - point[1]) * (after[0] - next[0]);
  });
  if (!(polygonArea(outline) > 0) || (turns.some((turn) => turn > 0) && turns.some((turn) => turn < 0))) throw new RangeError("A cell treemap outline must be convex: the cells of a shape that folds inward could not keep their areas");
}

function requireItems(items, ids, name) {
  if (!Array.isArray(items) || !items.length) throw new TypeError(`${name} needs at least one item`);
  for (const item of items) {
    if (typeof item?.id !== "string" || !item.id || ids.has(item.id)) throw new TypeError("Cell treemap items need distinct text ids");
    ids.add(item.id);
    if ((item.children === undefined) === (item.value === undefined)) throw new TypeError(`The item ${item.id} takes either a value or children`);
    if (item.children) requireItems(item.children, ids, `The group ${item.id}`);
    else if (!Number.isFinite(item.value) || item.value <= 0) throw new RangeError(`The item ${item.id} needs a positive value`);
  }
}

// An organic treemap: a convex outline divided into one many-sided cell per item, each cell's area its share of the
// total, and a group's cells together filling the group's own cell. The cells come from an iterative fit seeded for a
// repeatable render, and the layout throws when a cell misses its share by more than 2% of the outline rather than
// draw a false area.
//
// - cells: every item and group in depth-first order: id, parent (null at the top), depth (1 at the top), value,
//   polygon ([x, y] points), and labelPoint with its clearance, the roomiest spot inside the cell.
export function layoutVoronoiTreemap({ items, outline, seed = 1 }) {
  requireConvex(outline);
  requireItems(items, new Set(), "A cell treemap");
  const root = hierarchy({ children: items }).sum((item) => item.value ?? 0);
  if (root.leaves().length > TREEMAP.maxLeaves) throw new RangeError(`A cell treemap takes at most ${TREEMAP.maxLeaves} valued items`);
  voronoiTreemap().clip(outline.map(([x, y]) => [x, y])).prng(seededRandom(seed)).convergenceRatio(TREEMAP.convergence).maxIterationCount(TREEMAP.maxIterations)(root);
  const total = polygonArea(outline);
  return root.descendants().slice(1).map((node) => {
    const polygon = node.polygon?.map(([x, y]) => [roundCoordinate(x), roundCoordinate(y)]);
    if (!polygon || polygon.length < 3 || Math.abs(polygonArea(polygon) / total - node.value / root.value) > TREEMAP.tolerance) throw new RangeError(`The cell for ${node.data.id} cannot be drawn at its share of this outline`);
    const { x, y, clearance } = interiorLabelPoint([[polygon]]);
    return { id: node.data.id, parent: node.parent === root ? null : node.parent.data.id, depth: node.depth, value: node.value, polygon, labelPoint: [x, y], clearance };
  });
}
