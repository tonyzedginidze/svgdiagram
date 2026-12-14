import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, NODE_ICON_INSTRUCTION, STABLE_RESPONSE_PROPERTIES, edgeSchema, graphDepth, nodeIds, nodeSchema,
  presentationInstruction, presentationText, requireAllOrNone, requireList, requireObject, validEdges, validNode,
} from "svgdiagram-ai/kit";
import { DependencyGraphBody, layoutDependencyGraph } from "./architecture-dependency-graph-labeled-links-logo-nodes.jsx";

export const id = "architecture-dependency-graph-labeled-links-logo-nodes";

const LIMITS = Object.freeze({ nodes: [3, 10], edges: [2, 14], linksPerNode: 5, layers: 5, id: 24, label: 24, description: 28, edgeLabel: 14 });

export const systemInstruction = `Show how components depend on or call each other, with no fixed tiers or groups: a microservice call map, a service dependency graph, or data lineage between systems. The diagram places the nodes in layers from left to right by the direction of their links, so give each link from the caller or source to the callee or target.
Give ${LIMITS.nodes[0]} to ${LIMITS.nodes[1]} nodes, in any order; each has a short unique id (such as gateway), a label naming the component (such as API gateway or Orders service), an optional description of a few words, and one icon id. Give ${LIMITS.edges[0]}–${LIMITS.edges[1]} edges, each from one node id to another node id; every node has at least one edge and at most ${LIMITS.linksPerNode}, counting those leaving and entering it, and no chain of edges runs through more than ${LIMITS.layers} nodes in a row (a cycle's closing edge does not count). Preserve every supplied component and dependency; never merge components, redirect links or delete them to fit the drawing. Two nodes may call each other (one edge each way) and the graph may contain cycles, but never two edges in the same direction between the same nodes and never an edge from a node to itself. Each edge may carry a label of 1–${LIMITS.edgeLabel} characters naming the protocol or what flows (such as gRPC, REST, events, SQL); supply labels on every edge or on none, and never use them for rates, counts, or latencies. Keep node ids and labels to 1–${LIMITS.label} characters and each supplied description to 1–${LIMITS.description} characters. Optional content is omitted when absent; never supply empty text or null. Never invent counts, amounts, rates or dates. Make every label and description specific: use the facts the request gives and your own knowledge to fill in what it leaves out. ${presentationInstruction("that names the system")}
${NODE_ICON_INSTRUCTION}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    nodes: { type: "array", minItems: LIMITS.nodes[0], maxItems: LIMITS.nodes[1], items: nodeSchema(LIMITS) },
    edges: { type: "array", minItems: LIMITS.edges[0], maxItems: LIMITS.edges[1], items: edgeSchema(LIMITS, { labelled: true }) },
  },
  required: ["nodes", "edges"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.nodes, "nodes", { min: LIMITS.nodes[0], max: LIMITS.nodes[1], noun: "nodes" });
  requireList(value.edges, "edges", { min: LIMITS.edges[0], max: LIMITS.edges[1], noun: "edges" });
  const nodes = value.nodes.map((node, index) => validNode(node, `nodes[${index}]`, LIMITS));
  const edges = validEdges(value.edges, nodeIds(nodes), LIMITS, { labelled: true, both: true });
  requireAllOrNone(edges, "label", "Give a label on every edge or on none");
  for (const node of nodes) {
    const links = edges.filter((edge) => edge.from === node.id || edge.to === node.id).length;
    if (!links) throw new TypeError(`Node ${node.id} has no edge; this connected graph composition requires an explicit relationship for each node`);
    if (links > LIMITS.linksPerNode) throw new TypeError(`Node ${node.id} has ${links} edges; at most ${LIMITS.linksPerNode} can be drawn clearly in this composition; preserve the supplied relationships`);
  }
  const layers = graphDepth(edges);
  if (layers > LIMITS.layers) throw new TypeError(`The links chain ${layers} nodes in a row; at most ${LIMITS.layers} can be drawn compactly in this composition; preserve the supplied relationships`);
  return { ...presentationText(value), nodes, edges };
}

export async function render({ title, subtext, nodes, edges }, { measureText, options }) {
  const layout = await layoutDependencyGraph({ nodes, edges }, measureText, options);
  return {
    body: React.createElement(DependencyGraphBody, { nodes, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
