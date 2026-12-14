import { ELK_LAYOUT, elk, elkSpacing, sectionPoints } from "./elk-engine.js";

const COLUMNS = Object.freeze({
  ...ELK_LAYOUT,
  // Columns are given, not derived: each node starts at its column and keeps the order it was given in.
  "elk.layered.layering.strategy": "INTERACTIVE",
  "elk.layered.crossingMinimization.strategy": "INTERACTIVE",
});

// Places the nodes of left-to-right columns and routes the links between neighboring columns as orthogonal polylines.
// columns lists each column's nodes ({ id, width, height }) top to bottom, in the order they keep; links are
// { from, to } between nodes of neighboring columns. spacing is the least gap between nodes of a column (node), between
// columns (layer), from a node to a link running beside it (edgeNode), and between parallel links (link); a column gap
// widens by itself for the links it carries. Returns each node's top-left corner by id, each link's points from its
// source to its target, and the size of everything drawn.
export async function layoutColumns({ columns, links, spacing }) {
  const layerOf = new Map(columns.flatMap((nodes, layer) => nodes.map(({ id }) => [id, layer])));
  const columnWidth = Math.max(...columns.flat().map(({ width }) => width));
  const children = columns.flatMap((nodes, layer) => {
    let y = 0;
    return nodes.map(({ id, width, height }) => {
      const node = { id, x: layer * columnWidth * 2, y, width, height, ports: [], layoutOptions: { "elk.portConstraints": "FIXED_SIDE" } };
      y += height + spacing.node;
      return node;
    });
  });
  const child = new Map(children.map((node) => [node.id, node]));
  const edges = links.map(({ from, to }, index) => {
    const [left, right] = layerOf.get(from) < layerOf.get(to) ? [from, to] : [to, from];
    if (layerOf.get(right) - layerOf.get(left) !== 1) throw new RangeError(`Link ${from} to ${to} must join neighboring columns`);
    const ports = [[left, "EAST"], [right, "WEST"]].map(([id, side]) => {
      const port = `link${index}:${side}`;
      child.get(id).ports.push({ id: port, layoutOptions: { "elk.port.side": side } });
      return port;
    });
    return { id: `link${index}`, sources: [ports[0]], targets: [ports[1]] };
  });
  const layout = await elk().layout({
    id: "columns",
    layoutOptions: { ...COLUMNS, ...elkSpacing(spacing) },
    children,
    edges,
  });
  const nodes = new Map(layout.children.map(({ id, x, y }) => [id, { x, y }]));
  const lefts = columns.map((column) => [...new Set(column.map(({ id }) => nodes.get(id).x))]);
  if (lefts.some((left, layer) => left.length !== 1 || (layer && left[0] <= lefts[layer - 1][0]))) throw new Error("The layout engine did not keep every node in its column");
  if (columns.some(column => column.some(({ id }, index) => index > 0 && nodes.get(id).y <= nodes.get(column[index - 1].id).y))) throw new Error("The layout engine did not keep the supplied node order within a column");
  return {
    nodes,
    links: layout.edges.map(({ sections: [section] }, index) => {
      const points = sectionPoints(section);
      return layerOf.get(links[index].from) < layerOf.get(links[index].to) ? points : points.reverse();
    }),
    width: layout.width,
    height: layout.height,
  };
}
