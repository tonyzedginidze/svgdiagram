import { sankey, sankeyCenter, sankeyJustify, sankeyLeft, sankeyRight } from "d3-sankey";
import { roundCoordinate } from "./coordinates.js";
import { ribbonPath } from "./ribbon.js";

const SANKEY = Object.freeze({ nodeWidth: 16, nodeGap: 12 });

const ALIGNMENTS = Object.freeze({ justify: sankeyJustify, left: sankeyLeft, right: sankeyRight, center: sankeyCenter });

export const SANKEY_ALIGNMENTS = Object.freeze(Object.keys(ALIGNMENTS));

function requireFlow(nodes, links) {
  if (!Array.isArray(nodes) || nodes.length < 2 || nodes.some((node) => typeof node?.id !== "string" || !node.id)) throw new TypeError("A flow layout needs at least two nodes with text ids");
  const ids = new Set(nodes.map((node) => node.id));
  if (ids.size !== nodes.length) throw new TypeError("Flow node ids must be distinct");
  if (!Array.isArray(links) || !links.length) throw new TypeError("A flow layout needs at least one link");
  const pairs = new Set();
  for (const link of links) {
    if (!ids.has(link?.source) || !ids.has(link?.target) || link.source === link.target) throw new TypeError("A flow link joins two different known nodes");
    if (!Number.isFinite(link.value) || link.value <= 0) throw new RangeError("A flow link needs a positive value");
    const pair = JSON.stringify([link.source, link.target]);
    if (pairs.has(pair)) throw new TypeError(`The flow from ${link.source} to ${link.target} is given twice`);
    pairs.add(pair);
  }
  if (nodes.some((node) => !links.some((link) => link.source === node.id || link.target === node.id))) throw new TypeError("Every flow node needs at least one link");
}

// A multi-stage flow in a width by height box: nodes in layers left to right, each as tall as the value through it,
// ordered within their layer to keep bands from crossing, and one band per link whose thickness is its value on the
// same scale. A node's value is the larger of what enters and what leaves it, so a loss shows as unfilled height.
// Flows must not loop back. Each link's path is the filled band; sourceY and targetY are the band's top at each end.
export function layoutSankey({ nodes, links, width, height, nodeWidth = SANKEY.nodeWidth, nodeGap = SANKEY.nodeGap, align = "justify" }) {
  requireFlow(nodes, links);
  if (![width, height, nodeWidth].every((value) => Number.isFinite(value) && value > 0) || !Number.isFinite(nodeGap) || nodeGap < 0 || nodeWidth * 2 >= width) throw new RangeError("A flow layout needs a positive width, height and node width, a nonnegative node gap, and room between its first and last layer");
  if (!ALIGNMENTS[align]) throw new RangeError(`No flow alignment named ${align}; use one of ${SANKEY_ALIGNMENTS.join(", ")}`);
  let graph;
  try {
    graph = sankey().nodeId((node) => node.id).nodeAlign(ALIGNMENTS[align]).nodeWidth(nodeWidth).nodePadding(nodeGap).extent([[0, 0], [width, height]])({
      nodes: nodes.map(({ id }) => ({ id })),
      links: links.map(({ source, target, value }) => ({ source, target, value })),
    });
  } catch (error) {
    if (error.message === "circular link") throw new TypeError("A flow layout cannot draw flows that loop back to an earlier node");
    throw error;
  }
  if (graph.nodes.some((node) => !(node.y1 - node.y0 > 0)) || graph.links.some((link) => !(link.width > 0))) throw new RangeError("The flow does not fit this height with this node gap");
  return {
    nodes: graph.nodes.map((node) => ({ id: node.id, layer: node.layer, value: node.value, x: roundCoordinate(node.x0), y: roundCoordinate(node.y0), width: nodeWidth, height: node.y1 - node.y0 })),
    links: graph.links.map((link) => {
      const sourceY = roundCoordinate(link.y0 - link.width / 2), targetY = roundCoordinate(link.y1 - link.width / 2);
      return {
        source: link.source.id,
        target: link.target.id,
        value: link.value,
        thickness: link.width,
        sourceY,
        targetY,
        path: ribbonPath([{ x: roundCoordinate(link.source.x1), y: sourceY, width: 0, height: link.width }, { x: roundCoordinate(link.target.x0), y: targetY, width: 0, height: link.width }]),
      };
    }),
  };
}
