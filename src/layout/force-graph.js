import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY } from "d3-force";
import { roundCoordinate } from "./coordinates.js";
import { seededRandom } from "./seeded-random.js";

const FORCE = Object.freeze({ gap: 12, linkLength: 36, aspect: 1.5, pull: 0.06, repel: -240, ticks: 400, settleTicks: 200, maxNodes: 60 });

function requireGraph(nodes, links) {
  if (!Array.isArray(nodes) || nodes.length < 2 || nodes.length > FORCE.maxNodes) throw new TypeError(`A force layout takes 2 to ${FORCE.maxNodes} nodes`);
  const ids = new Set();
  for (const node of nodes) {
    if (typeof node?.id !== "string" || !node.id || ids.has(node.id)) throw new TypeError("Force layout nodes need distinct text ids");
    if (!Number.isFinite(node.radius) || node.radius <= 0) throw new RangeError("A force layout node needs a positive radius");
    ids.add(node.id);
  }
  if (!Array.isArray(links)) throw new TypeError("A force layout needs its list of links, even when empty");
  for (const link of links) if (!ids.has(link?.source) || !ids.has(link?.target) || link.source === link.target) throw new TypeError("A force layout link joins two different known nodes");
}

function overlapping(placed, gap) {
  return placed.some((node, index) => placed.slice(index + 1).some((other) => Math.hypot(node.x - other.x, node.y - other.y) < node.radius + other.radius + gap - 0.01));
}

// A network settled by forces: linked nodes pull together, every node pushes the others away, and no two circles end
// closer than gap, so clusters and bridges show in the picture. The same input always gives the same picture. The
// layout is measured, not fitted: it returns its own width and height, wider than tall by about aspect, with every
// circle inside.
//
// - nodes: { id, x, y, radius } in input order. linkLength is the rim-to-rim distance a link rests at.
export function layoutForceGraph({ nodes, links, gap = FORCE.gap, linkLength = FORCE.linkLength, aspect = FORCE.aspect, seed = 1 }) {
  requireGraph(nodes, links);
  if (![gap, linkLength].every((value) => Number.isFinite(value) && value >= 0) || linkLength < gap || !Number.isFinite(aspect) || aspect <= 0) throw new RangeError("A force layout needs a nonnegative gap, a link length at least as long, and a positive aspect");
  const placed = nodes.map(({ id, radius }) => ({ id, radius }));
  const collide = forceCollide((node) => node.radius + gap / 2).iterations(4);
  forceSimulation(placed)
    .randomSource(seededRandom(seed))
    .force("link", forceLink(links.map(({ source, target }) => ({ source, target }))).id((node) => node.id).distance((link) => link.source.radius + link.target.radius + linkLength))
    .force("repel", forceManyBody().strength(FORCE.repel))
    .force("x", forceX().strength(FORCE.pull / aspect))
    .force("y", forceY().strength(FORCE.pull * aspect))
    .force("collide", collide)
    .stop()
    .tick(FORCE.ticks);
  if (overlapping(placed, gap)) forceSimulation(placed).randomSource(seededRandom(seed)).force("collide", collide).stop().tick(FORCE.settleTicks);
  if (overlapping(placed, gap)) throw new RangeError("The force layout could not separate its nodes; use fewer nodes or a smaller gap");
  const left = Math.min(...placed.map((node) => node.x - node.radius)), top = Math.min(...placed.map((node) => node.y - node.radius));
  const right = Math.max(...placed.map((node) => node.x + node.radius)), bottom = Math.max(...placed.map((node) => node.y + node.radius));
  return {
    width: Math.ceil(right - left),
    height: Math.ceil(bottom - top),
    nodes: placed.map((node) => ({ id: node.id, x: roundCoordinate(node.x - left), y: roundCoordinate(node.y - top), radius: node.radius })),
  };
}
