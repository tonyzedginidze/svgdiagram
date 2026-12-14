import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, NODE_ICON_INSTRUCTION, STABLE_RESPONSE_PROPERTIES, edgeSchema, nodeIds, nodeSchema, optionalText, orderColumns,
  presentationInstruction, presentationText, requireList, requireObject, requiredText, validEdges, validNode,
} from "svgdiagram-ai/kit";
import { GroupsBody, layoutGroups } from "./architecture-grouped-panels-region-boundary-logo-nodes.jsx";

export const id = "architecture-grouped-panels-region-boundary-logo-nodes";

const LIMITS = Object.freeze({ groups: [2, 5], perGroup: 4, nodes: [2, 14], edges: [1, 14], boundaryName: 32, groupName: 24, id: 24, label: 24, description: 28 });

export const systemInstruction = `Show a grouped cloud architecture: components placed inside the networks, clusters, subnets, or accounts that hold them, with arrows for the calls between components, such as an AWS VPC with public and private subnets, a Kubernetes cluster with its namespaces, or a multi-cloud setup.
Give groups in the order a request travels, from left to right, ${LIMITS.groups[0]} to ${LIMITS.groups[1]} of them; each has a short name (such as Public subnet), and an optional description of a few words (such as 10.0.1.0/24 or eu-west-1a). Add a boundary with a name and an optional description only when the groups sit inside one larger place (such as AWS us-east-1 or a GCP project); then mark as outside the first or last group when it lies beyond that place (such as Users or Third-party APIs).
Give ${LIMITS.nodes[0]} to ${LIMITS.nodes[1]} nodes, one to ${LIMITS.perGroup} per group, in any order; each has a short unique id (such as alb), a label naming the component (such as Load balancer or RDS Postgres), an optional description of a few words, one icon id, and group, the name of its group exactly as given. Give ${LIMITS.edges[0]}–${LIMITS.edges[1]} edges for the calls or data flows between nodes, each from one node id to another in the same group or a neighboring group, never skipping a group (order the groups so no call has to). The diagram orders the nodes inside each group itself, so that calls between neighboring groups do not cross; it rejects calls that cannot be drawn without crossing, so link each node to a few nodes that can sit side by side. An edge inside one group stacks its target directly below its source: a node has at most one such edge going out and one coming in, and they never loop. Keep one edge per node pair, in the direction the diagram needs to show. Keep group names, node ids and node labels to 1–24 characters, the boundary name to 1–32 characters, and each supplied description to 1–28 characters. Optional content is omitted when absent; never supply empty text or null. Only show an outer boundary when the supplied grouping establishes that containment. Never invent addresses, regions, accounts, counts, amounts or dates. Make every label and description specific: use the facts the request gives and your own knowledge to fill in what it leaves out. ${presentationInstruction("that names the system")}
${NODE_ICON_INSTRUCTION}`;

const place = (withOutside) => ({
  type: "object",
  properties: {
    name: { type: "string", minLength: 1, maxLength: withOutside ? LIMITS.groupName : LIMITS.boundaryName },
    description: { type: "string", minLength: 1, maxLength: LIMITS.description },
    ...(withOutside && { outside: { type: "boolean" } }),
  },
  required: ["name"],
});

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    boundary: place(false),
    groups: { type: "array", minItems: LIMITS.groups[0], maxItems: LIMITS.groups[1], items: place(true) },
    nodes: { type: "array", minItems: LIMITS.nodes[0], maxItems: LIMITS.nodes[1], items: nodeSchema(LIMITS, { group: { type: "string", minLength: 1, maxLength: LIMITS.groupName } }) },
    edges: { type: "array", minItems: LIMITS.edges[0], maxItems: LIMITS.edges[1], items: edgeSchema(LIMITS) },
  },
  required: ["groups", "nodes", "edges"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validPlace(value, field, nameLength) {
  requireObject(value, field);
  const description = optionalText(value.description, `${field}.description`, { max: LIMITS.description });
  return { name: requiredText(value.name, `${field}.name`, { max: nameLength }), ...(description !== undefined && { description }) };
}

function validGroup(group, index) {
  const field = `groups[${index}]`;
  const valid = validPlace(group, field, LIMITS.groupName);
  if (group.outside !== undefined && typeof group.outside !== "boolean") throw new TypeError(`${field}.outside must be true or false`);
  return group.outside ? { ...valid, outside: true } : valid;
}

function validGroupedNode(node, index, groupNames) {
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
  const boundary = value.boundary === undefined ? undefined : validPlace(value.boundary, "boundary", LIMITS.boundaryName);
  const groups = value.groups.map(validGroup);
  const groupNames = groups.map((group) => group.name);
  if (new Set(groupNames).size !== groups.length) throw new TypeError("Every group name must be unique");
  const nodes = value.nodes.map((node, index) => validGroupedNode(node, index, groupNames));
  const edges = validEdges(value.edges, nodeIds(nodes), LIMITS);
  for (const group of groups) {
    const count = nodes.filter(node => node.group === group.name).length;
    if (count < 1 || count > LIMITS.perGroup) throw new TypeError(`Group ${group.name} must hold 1–${LIMITS.perGroup} nodes`);
  }
  const outside = groups.map(group => Boolean(group.outside));
  if (outside.some(Boolean) && !boundary) throw new TypeError("Outside groups require an explicit outer boundary");
  if (outside.every(Boolean)) throw new TypeError("The boundary must contain at least one group");
  if (outside.slice(1, -1).some(Boolean)) throw new TypeError("Only first and last groups can be outside the boundary");
  const groupOf = new Map(nodes.map(node => [node.id, groupNames.indexOf(node.group)]));
  for (const edge of edges) {
    if (Math.abs(groupOf.get(edge.to) - groupOf.get(edge.from)) > 1) throw new TypeError(`Edge ${edge.from} to ${edge.to} skips a group; link only nodes in the same or neighboring groups`);
  }
  const members = groups.map((_, at) => nodes.filter(node => groupOf.get(node.id) === at).map(node => node.id));
  const { crossings } = orderColumns(members, edges.map(({ from, to }) => [from, to]), groupNames.map(name => `group ${name}`));
  if (crossings) throw new TypeError(`Whatever the order of the nodes inside their groups, ${crossings} calls between neighboring groups cross; remove or reroute edges so each node links to nodes that can sit side by side`);
  return { ...presentationText(value), ...(boundary && { boundary }), groups, nodes, edges };
}

export async function render({ title, subtext, boundary, groups, nodes, edges }, { measureText, options }) {
  const layout = await layoutGroups({ boundary, groups, nodes, edges }, measureText, options);
  return {
    body: React.createElement(GroupsBody, { groups, nodes, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
