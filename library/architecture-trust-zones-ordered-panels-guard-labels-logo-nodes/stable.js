import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, NODE_ICON_INSTRUCTION, STABLE_RESPONSE_PROPERTIES, edgeSchema, nodeIds, nodeSchema, optionalText, orderColumns,
  presentationInstruction, presentationText, requireList, requireObject, requiredText, validEdges, validNode,
} from "svgdiagram-ai/kit";
import { ZonesBody, layoutZones } from "./architecture-trust-zones-ordered-panels-guard-labels-logo-nodes.jsx";

export const id = "architecture-trust-zones-ordered-panels-guard-labels-logo-nodes";

const LIMITS = Object.freeze({ groups: [2, 5], perGroup: 4, nodes: [2, 14], edges: [1, 14], groupName: 24, id: 24, label: 24, description: 28, edgeLabel: 16 });

export const systemInstruction = `Show a security view of an architecture: components placed in trust zones ordered from least to most trusted, left to right, with arrows for the calls between components, and on each arrow that crosses from one zone to the next the control that guards the crossing, such as a WAF, mTLS, an API key, a VPN, or a firewall rule. Use it for security reviews, threat-model data-flow diagrams at the zone level, and network segmentation.
Give zones as groups, ${LIMITS.groups[0]} to ${LIMITS.groups[1]} of them, ordered from the least trusted to the most trusted; each has a short name (such as Internet, DMZ, Internal network, or Restricted data), and an optional description of a few words. Never invent trust levels or zone names the request does not support; use well-known names for the kind of network the request describes.
Give ${LIMITS.nodes[0]} to ${LIMITS.nodes[1]} nodes, one to ${LIMITS.perGroup} per group, in any order; each has a short unique id (such as gateway), a label naming the component (such as API gateway or Customer database), an optional description of a few words, one icon id, and group, the name of its zone exactly as given. Give ${LIMITS.edges[0]}–${LIMITS.edges[1]} edges for the calls or data flows between nodes, each from one node id to another in the same zone or a neighboring zone, never skipping a zone (order the zones so no call has to). The diagram orders the nodes inside each zone itself, so that calls between neighboring zones do not cross; it rejects calls that cannot be drawn without crossing, so link each node to a few nodes that can sit side by side. An edge inside one zone stacks its target directly below its source: a node has at most one such edge going out and one coming in, and they never loop. Keep one edge per node pair, in the direction the diagram needs to show.
An edge that crosses between two zones may have a label of 1–${LIMITS.edgeLabel} characters naming the control that guards that crossing (such as WAF, mTLS, API key, VPN, or Firewall rule). Take the controls from the request, or from well-known practice for the components it names; label a crossing only when its control is known, and leave it unlabeled otherwise. Never label an edge inside one zone. Keep zone names, node ids and node labels to 1–24 characters, and each supplied description to 1–28 characters. Optional content is omitted when absent; never supply empty text or null. Never invent addresses, counts, amounts or dates. Make every label and description specific: use the facts the request gives and your own knowledge to fill in what it leaves out. ${presentationInstruction("that names the system")}
${NODE_ICON_INSTRUCTION}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    groups: {
      type: "array", minItems: LIMITS.groups[0], maxItems: LIMITS.groups[1],
      items: {
        type: "object",
        properties: {
          name: { type: "string", minLength: 1, maxLength: LIMITS.groupName },
          description: { type: "string", minLength: 1, maxLength: LIMITS.description },
        },
        required: ["name"],
      },
    },
    nodes: { type: "array", minItems: LIMITS.nodes[0], maxItems: LIMITS.nodes[1], items: nodeSchema(LIMITS, { group: { type: "string", minLength: 1, maxLength: LIMITS.groupName } }) },
    edges: { type: "array", minItems: LIMITS.edges[0], maxItems: LIMITS.edges[1], items: edgeSchema(LIMITS, { labelled: true }) },
  },
  required: ["groups", "nodes", "edges"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validGroup(group, index) {
  const field = `groups[${index}]`;
  requireObject(group, field);
  const description = optionalText(group.description, `${field}.description`, { max: LIMITS.description });
  return { name: requiredText(group.name, `${field}.name`, { max: LIMITS.groupName }), ...(description !== undefined && { description }) };
}

function validZonedNode(node, index, groupNames) {
  const field = `nodes[${index}]`;
  const valid = validNode(node, field, LIMITS);
  const group = requiredText(node.group, `${field}.group`, { max: LIMITS.groupName });
  if (!groupNames.includes(group)) throw new TypeError(`${field}.group must be one of the group names: ${groupNames.join(", ")}`);
  return { ...valid, group };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.groups, "groups", { min: LIMITS.groups[0], max: LIMITS.groups[1], noun: "groups" });
  requireList(value.nodes, "nodes", { min: LIMITS.nodes[0], max: LIMITS.nodes[1], noun: "nodes" });
  requireList(value.edges, "edges", { min: LIMITS.edges[0], max: LIMITS.edges[1], noun: "edges" });
  const groups = value.groups.map(validGroup);
  const groupNames = groups.map((group) => group.name);
  if (new Set(groupNames).size !== groups.length) throw new TypeError("Every group name must be unique");
  const nodes = value.nodes.map((node, index) => validZonedNode(node, index, groupNames));
  const edges = validEdges(value.edges, nodeIds(nodes), LIMITS, { labelled: true });
  for (const group of groups) {
    const count = nodes.filter(node => node.group === group.name).length;
    if (count < 1 || count > LIMITS.perGroup) throw new TypeError(`Group ${group.name} must hold 1–${LIMITS.perGroup} nodes`);
  }
  const groupOf = new Map(nodes.map(node => [node.id, groupNames.indexOf(node.group)]));
  for (const edge of edges) {
    const span = Math.abs(groupOf.get(edge.to) - groupOf.get(edge.from));
    if (span > 1) throw new TypeError(`Edge ${edge.from} to ${edge.to} skips a group; link only nodes in the same or neighboring groups`);
    if (span === 0 && edge.label) throw new TypeError(`Edge ${edge.from} to ${edge.to} stays inside one group, so it cannot have a label; a label names the control guarding a crossing between groups, so remove it`);
  }
  const members = groups.map((_, at) => nodes.filter(node => groupOf.get(node.id) === at).map(node => node.id));
  const { crossings } = orderColumns(members, edges.map(({ from, to }) => [from, to]), groupNames.map(name => `group ${name}`));
  if (crossings) throw new TypeError(`Whatever the order of the nodes inside their groups, ${crossings} calls between neighboring groups cross; remove or reroute edges so each node links to nodes that can sit side by side`);
  return { ...presentationText(value), groups, nodes, edges };
}

export async function render({ title, subtext, groups, nodes, edges }, { measureText, options, theme }) {
  const layout = await layoutZones({ groups, nodes, edges }, measureText, options, theme);
  return {
    body: React.createElement(ZonesBody, { groups, nodes, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
