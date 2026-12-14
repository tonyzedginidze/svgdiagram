import { roundCoordinate } from "../layout/coordinates.js";
import { layoutGraph } from "../layout/graph-layout.js";
import { measurePill } from "../primitives/pill.jsx";
import { labelledLink } from "./style-link.jsx";

// nodeGap: between nodes of one layer; layerGap: the least between layers; pitch: between parallel links; margin: from a node to a link running beside it;
// clearance: between a link's end and its node, unless a layout draws its own end marks there.
export const GRAPH_LINK = Object.freeze({ nodeGap: 36, layerGap: 40, pitch: 14, margin: 28, clearance: 8 });

// A jog this short or shorter, where a link steps sideways between two runs of the same direction, is routing noise.
const JOG = 10;

const step = (from, to) => [Math.sign(to[0] - from[0]), Math.sign(to[1] - from[1])];

function flattenEndJogs(points) {
  let flat = points;
  const isJog = ([a, b, c, d]) => a[1] === b[1] && b[0] === c[0] && c[1] === d[1] && Math.abs(c[1] - b[1]) <= JOG;
  if (flat.length >= 4 && isJog(flat.slice(0, 4))) flat = [[flat[0][0], flat[3][1]], ...flat.slice(3)];
  if (flat.length >= 4 && isJog(flat.slice(-4))) flat = [...flat.slice(0, -3), [flat.at(-1)[0], flat.at(-4)[1]]];
  return flat;
}

function runCenter(points, { x, y }) {
  const centers = points.slice(1).flatMap((end, at) => {
    const start = points[at];
    if (start[1] === end[1] && Math.min(start[0], end[0]) <= x && x <= Math.max(start[0], end[0])) return [{ x, y: start[1] }];
    if (start[0] === end[0] && Math.min(start[1], end[1]) <= y && y <= Math.max(start[1], end[1])) return [{ x: start[0], y }];
    return [];
  });
  if (!centers.length) throw new RangeError("A graph label must align with a straight run of its link");
  const distance = (center) => Math.hypot(center.x - x, center.y - y);
  return centers.reduce((nearest, center) => distance(center) < distance(nearest) ? center : nearest);
}

function standClear(points, clearance) {
  const rounded = points.map(([x, y]) => [Math.round(roundCoordinate(x)), Math.round(roundCoordinate(y))]);
  const distinct = rounded.filter(([x, y], at) => !at || x !== rounded[at - 1][0] || y !== rounded[at - 1][1]);
  const moved = flattenEndJogs(distinct);
  const [dx, dy] = step(moved[0], moved[1]);
  moved[0] = [moved[0][0] + dx * clearance, moved[0][1] + dy * clearance];
  const last = moved.length - 1;
  const [ex, ey] = step(moved[last - 1], moved[last]);
  moved[last] = [moved[last][0] - ex * clearance, moved[last][1] - ey * clearance];
  return moved;
}

// Depth-first chain depth in edge order, setting aside links that close the active cycle. This is a content limit, not ELK's layer count.
export function graphDepth(edges) {
  const depth = new Map(), active = new Set();
  const depthOf = (id) => {
    if (depth.has(id)) return depth.get(id);
    active.add(id);
    const deepest = Math.max(0, ...edges.filter((edge) => edge.from === id && !active.has(edge.to)).map((edge) => depthOf(edge.to)));
    active.delete(id);
    depth.set(id, deepest + 1);
    return deepest + 1;
  };
  return Math.max(...new Set(edges.flatMap(({ from, to }) => [from, to])).values().map(depthOf));
}

// Lays out boxes joined by directed links, rightward or downward with cycles allowed, and routes every link clear of the boxes
// and of its label. nodes: { id, width, height }, the box without the shadow it casts right of and below itself, whose
// room is `shadow`; edges: { from, to, label? } with the label's text. `clearance` is the gap between a link's end and its
// box, and `endReach` the straight run a layout keeps free at each end for marks it draws there. `padding` reserves a supporting panel's inset. Returns the size of everything painted, each
// box's top-left corner by id in that frame, and each link as its routes (two pieces around a label) and label.
export async function layoutLinkedGraph({ nodes, edges, measureText, shadow = 0, clearance = GRAPH_LINK.clearance, endReach = 0, direction = "RIGHT", cycleBreaking = "MODEL_ORDER", padding = 0 }) {
  if (!Number.isFinite(padding) || padding < 0) throw new RangeError("Graph padding must be finite and nonnegative");
  const pills = edges.map((edge) => edge.label && measurePill(edge.label, { measureText }));
  const layerGap = Math.max(GRAPH_LINK.layerGap, endReach * (pills.every(Boolean) ? 1 : 2));
  const placed = await layoutGraph({
    nodes, direction, cycleBreaking,
    edges: edges.map(({ from, to }, at) => ({ from, to, ...(pills[at] && { label: { text: edges[at].label, width: pills[at].width, height: pills[at].height } }) })),
    spacing: { node: GRAPH_LINK.nodeGap, layer: layerGap, edgeNode: GRAPH_LINK.margin + shadow, link: GRAPH_LINK.pitch },
  });
  const links = edges.map((_, at) => {
    const points = standClear(placed.edges[at].points, clearance);
    const pill = pills[at];
    if (!pill) return { routes: [points] };
    const { x, y } = placed.edges[at].label;
    const center = { x: Math.round(x + pill.width / 2), y: Math.round(y + pill.height / 2) };
    return labelledLink(points, runCenter(points, center), pill);
  });
  const boxes = nodes.map(({ id, width, height }) => ({ id, x: Math.round(placed.nodes.get(id).x), y: Math.round(placed.nodes.get(id).y), width: width + shadow, height: height + shadow }));
  const painted = [
    ...boxes.map(({ x, y, width, height }) => [x, y, x + width, y + height]),
    ...links.flatMap(({ routes }) => routes.flat().map(([x, y]) => [x, y, x, y])),
    ...links.filter(({ label }) => label).map(({ label }) => [label.x, label.y, label.x + label.pill.width, label.y + label.pill.height]),
  ];
  const left = Math.min(...painted.map(([x]) => x)) - padding, top = Math.min(...painted.map(([, y]) => y)) - padding;
  const right = Math.max(...painted.map(([, , x]) => x)) + padding, bottom = Math.max(...painted.map(([, , , y]) => y)) + padding;
  const shiftPoint = ([x, y]) => [x - left, y - top];
  return {
    width: right - left, height: bottom - top,
    place: new Map(boxes.map(({ id, x, y }) => [id, { x: x - left, y: y - top }])),
    links: links.map(({ routes, label }) => ({ routes: routes.map((route) => route.map(shiftPoint)), ...(label && { label: { ...label, x: label.x - left, y: label.y - top } }) })),
  };
}
