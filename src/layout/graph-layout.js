import { ELK_LAYOUT, elk, elkSpacing, sectionPoints } from "./elk-engine.js";

const GRAPH = Object.freeze({
  ...ELK_LAYOUT,
  // The nodes of every container are laid out together with the links that join them, in absolute coordinates.
  "elk.hierarchyHandling": "INCLUDE_CHILDREN",
  "elk.json.shapeCoords": "ROOT",
  "elk.json.edgeCoords": "ROOT",
  // A cycle is broken at the link the author listed last, so links keep the direction they were given and a service stays right of its caller.
  "elk.layered.cycleBreaking.strategy": "MODEL_ORDER",
});
// ELK reads options per level of the hierarchy, so what the root sets does not reach what a container holds: every container
// repeats the spacing, and breaks the cycles among its own nodes depth first (model order crashes inside a container).
const CONTAINER = Object.freeze({ "elk.layered.cycleBreaking.strategy": "DEPTH_FIRST" });
// A link's label sits on the link, centered on one of its straight runs.
const LABEL = Object.freeze({ "elk.edgeLabels.inline": "true", "elk.edgeLabels.placement": "CENTER" });

// Lays out a directed graph rightward or downward: nodes in layers by the direction of their links, links routed around them as
// orthogonal polylines, cycles allowed. Nodes may sit in containers, which may sit in containers, and every container
// is drawn around what it holds.
// nodes: { id, width, height, container? } (container names the container that holds it); containers: { id, container?,
// padding: { top, right, bottom, left } } (the room it keeps inside its own edge, for its header and margin); edges:
// { from, to, label?: { text, width, height } } between nodes in any containers (a label's size is its measured text);
// spacing as in elkSpacing.
// Returns each node's top-left corner and each container's box by id, each link's points from its source to its target
// with the top-left corner of its label, and the size of everything drawn.
export async function layoutGraph({ nodes, containers = [], edges, spacing, direction = "RIGHT", cycleBreaking = "MODEL_ORDER" }) {
  if (!["RIGHT", "DOWN"].includes(direction)) throw new TypeError("Graph direction must be RIGHT or DOWN");
  if (!["MODEL_ORDER", "GREEDY"].includes(cycleBreaking)) throw new TypeError("Graph cycleBreaking must be MODEL_ORDER or GREEDY");
  for (const node of nodes) if (node.layerConstraint !== undefined && !["FIRST", "LAST"].includes(node.layerConstraint)) throw new TypeError("Graph node layerConstraint must be FIRST or LAST");
  // Where the links first name a node, and so a container through the nodes inside it: the layout keeps the direction of
  // the links named first and reverses the one that closes a cycle, so what comes first in the flow is placed first.
  const named = new Map();
  edges.flatMap(({ from, to }) => [from, to]).forEach((id, at) => named.has(id) || named.set(id, at));
  const rank = (id) => named.get(id) ?? Math.min(Infinity, ...[...containers, ...nodes].filter(({ container }) => container === id).map(({ id: inner }) => rank(inner)));
  const held = (parent) => [
    ...containers.filter(({ container }) => container === parent).map(({ id, padding }) => (
      { id, children: held(id), layoutOptions: { ...CONTAINER, ...elkSpacing(spacing), "elk.padding": `[top=${padding.top},left=${padding.left},bottom=${padding.bottom},right=${padding.right}]` } }
    )),
    ...nodes.filter(({ container }) => container === parent).map(({ id, width, height, layerConstraint }) => ({ id, width, height, ...(layerConstraint && { layoutOptions: { "elk.layered.layering.layerConstraint": layerConstraint } }) })),
  ].sort((first, second) => rank(first.id) - rank(second.id));
  const layout = await elk().layout({
    id: "graph",
    layoutOptions: { ...GRAPH, ...elkSpacing(spacing), "elk.direction": direction, "elk.layered.cycleBreaking.strategy": cycleBreaking },
    children: held(undefined),
    edges: edges.map(({ from, to, label }, index) => ({
      id: `link${index}`,
      sources: [from],
      targets: [to],
      ...(label && { labels: [{ id: `link${index}:label`, text: label.text, width: label.width, height: label.height, layoutOptions: LABEL }] }),
    })),
  });
  const boxes = new Map();
  const collect = (parent) => parent.children?.forEach((child) => {
    boxes.set(child.id, { x: child.x, y: child.y, width: child.width, height: child.height });
    collect(child);
  });
  collect(layout);
  return {
    nodes: new Map(nodes.map(({ id }) => [id, { x: boxes.get(id).x, y: boxes.get(id).y }])),
    containers: new Map(containers.map(({ id }) => [id, boxes.get(id)])),
    edges: layout.edges.map(({ sections: [section], labels: [label] = [] }) => ({
      points: sectionPoints(section),
      ...(label && { label: { x: label.x, y: label.y } }),
    })),
    width: layout.width,
    height: layout.height,
  };
}
