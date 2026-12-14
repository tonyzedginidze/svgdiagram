import React from "react";
import {
  STABLE_RESPONSE_PROPERTIES,
  DESIGN_STYLE_OPTIONS,
  presentationText,
  presentationInstruction,
  requireObject,
  requireKnownFields,
  requireList,
  requiredText,
  requiredExactText,
  requiredNumber,
  requireDistinctText,
} from "svgdiagram-ai/kit";
import { layoutNetwork, NetworkBody } from "./network-diagram-circular-group-arcs-weighted-chord-links.jsx";

export const id = "network-diagram-circular-group-arcs-weighted-chord-links";

const LIMITS = Object.freeze({ nodes: [6, 14], groups: [2, 4], edges: [5, 24], id: 24, name: 22, group: 22, value: [1, 6], valueLabel: 28 });

export const systemInstruction = `Show who is linked to whom, and how strongly, as a network on one circle: six to fourteen named nodes in two to four named groups, each group marked by an outer arc, with undirected links drawn as curved chords whose width is a whole-number value. It suits stakeholder maps, partner ecosystems, collaboration between teams, dependencies between systems, or trade between regions. Each node has an internal id up to ${LIMITS.id} characters that is never drawn, a distinct name up to ${LIMITS.name} characters, and group, the name of its group up to ${LIMITS.group} characters; list every group's nodes together, one group after another. Give five to twenty-four edges, each with from and to naming two different node ids and value, a whole number from ${LIMITS.value[0]} to ${LIMITS.value[1]} in one common unit (such as shared projects or contracts); give at most one edge per pair, and never an edge the request does not state. valueLabel, up to ${LIMITS.valueLabel} characters, names what the link values count. The diagram derives each node's number of links. Never invent values: every number comes from the request. ${presentationInstruction("that names the network")}`;

const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const NODE = { id: text(LIMITS.id), name: text(LIMITS.name), group: text(LIMITS.group) };
const EDGE = { from: text(LIMITS.id), to: text(LIMITS.id), value: { type: "integer", minimum: LIMITS.value[0], maximum: LIMITS.value[1] } };

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: text(LIMITS.valueLabel),
    nodes: { type: "array", minItems: LIMITS.nodes[0], maxItems: LIMITS.nodes[1], items: { type: "object", properties: NODE, required: ["id", "name", "group"], additionalProperties: false } },
    edges: { type: "array", minItems: LIMITS.edges[0], maxItems: LIMITS.edges[1], items: { type: "object", properties: EDGE, required: ["from", "to", "value"], additionalProperties: false } },
  },
  required: ["valueLabel", "nodes", "edges"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

export function validate(value) {
  requireObject(value, "parameters");
  const nodes = requireList(value.nodes, "nodes", { min: LIMITS.nodes[0], max: LIMITS.nodes[1], noun: "nodes" }).map((node, i) => {
    requireObject(node, `nodes[${i}]`);
    requireKnownFields(node, `nodes[${i}]`, NODE);
    return {
      id: requiredExactText(node.id, `nodes[${i}].id`, { max: LIMITS.id }),
      name: requiredText(node.name, `nodes[${i}].name`, { max: LIMITS.name }),
      group: requiredText(node.group, `nodes[${i}].group`, { max: LIMITS.group }),
    };
  });
  if (new Set(nodes.map((node) => node.id)).size !== nodes.length) throw new TypeError("Node ids must be distinct");
  requireDistinctText(nodes.map((node) => node.name), "node names");
  const groups = [];
  nodes.forEach((node, i) => {
    if (groups.at(-1) === node.group) return;
    if (groups.includes(node.group)) throw new TypeError(`nodes[${i}].group ${JSON.stringify(node.group)} appears again after another group; list every group's nodes together`);
    groups.push(node.group);
  });
  if (groups.length < LIMITS.groups[0] || groups.length > LIMITS.groups[1]) throw new TypeError(`Nodes must form ${LIMITS.groups[0]} to ${LIMITS.groups[1]} groups; found ${groups.length}`);
  requireDistinctText(groups, "group names");
  const pairs = new Set();
  const edges = requireList(value.edges, "edges", { min: LIMITS.edges[0], max: LIMITS.edges[1], noun: "edges" }).map((edge, i) => {
    requireObject(edge, `edges[${i}]`);
    requireKnownFields(edge, `edges[${i}]`, EDGE);
    const from = requiredExactText(edge.from, `edges[${i}].from`, { max: LIMITS.id });
    const to = requiredExactText(edge.to, `edges[${i}].to`, { max: LIMITS.id });
    for (const end of [from, to]) if (!nodes.some((node) => node.id === end)) throw new TypeError(`edges[${i}] names ${JSON.stringify(end)}, which is not a node id`);
    if (from === to) throw new TypeError(`edges[${i}] links a node to itself`);
    const pair = JSON.stringify([from, to].sort());
    if (pairs.has(pair)) throw new TypeError(`edges[${i}] repeats the pair ${from} and ${to}; give one edge per pair`);
    pairs.add(pair);
    return { from, to, value: requiredNumber(edge.value, `edges[${i}].value`, { min: LIMITS.value[0], max: LIMITS.value[1], integer: true }) };
  });
  return { ...presentationText(value), valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }), nodes, edges };
}

export function render({ title, subtext, ...parameters }, { measureText, options }) {
  const layout = layoutNetwork(parameters, measureText, options);
  return { body: React.createElement(NetworkBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
