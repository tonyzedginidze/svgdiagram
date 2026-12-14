import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  NODE_ICON_INSTRUCTION,
  STABLE_RESPONSE_PROPERTIES,
  edgeSchema,
  nodeIds,
  nodeSchema,
  orderColumns,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireChoice,
  requireObject,
  requiredExactText,
  requiredText,
  validEdges,
  validNode,
} from "svgdiagram-ai/kit";
import { NODE_KINDS, ZonePlatformsBody, layoutZonePlatforms } from "./architecture-isometric-zone-platforms-service-blocks.jsx";

export const id = "architecture-isometric-zone-platforms-service-blocks";

const LIMITS = Object.freeze({ groups: [2, 4], perGroup: 3, nodes: [2, 10], edges: [1, 12], groupName: 18, id: 24, label: 18, description: 22 });

export const systemInstruction = `Show an architecture as an isometric floor: each zone (a tier, environment or network zone) is a platform, and each service is a solid block standing on its zone's platform, with directed links along the floor.
Give ${LIMITS.groups[0]} to ${LIMITS.groups[1]} groups in the order a request or data flow crosses them, such as Edge, Application, Data, or Devices, Gateway, Cloud; each has a short name of up to ${LIMITS.groupName} characters.
Give ${LIMITS.nodes[0]} to ${LIMITS.nodes[1]} nodes, one to ${LIMITS.perGroup} per group; each has a short unique id, a label naming the service (up to ${LIMITS.label} characters), an optional description of what it runs or does (up to ${LIMITS.description} characters, such as Postgres primary or Auth, rate limits), one icon id, group, the name of its group exactly as given, and an optional kind: store for a service that keeps data (a database, cache, search index or object store), drawn as a cylinder, or service, the default, drawn as a block.
Give ${LIMITS.edges[0]} to ${LIMITS.edges[1]} edges for the calls or data flows, each from a node in one group to a node in the next group, never inside one group, back to an earlier group or skipping a group; keep one edge per node pair. The diagram orders the nodes inside each group itself so links do not cross, and rejects links that cannot be drawn without crossing, so link each node to a few nodes that can sit side by side.
Block and platform sizes are schematic. Never invent addresses, regions, counts, amounts or dates. ${presentationInstruction("that names the system")}
${NODE_ICON_INSTRUCTION}`;

const groupProperties = { name: { type: "string", minLength: 1, maxLength: LIMITS.groupName } };
const nodeItem = nodeSchema(LIMITS, { group: { type: "string", minLength: 1, maxLength: LIMITS.groupName } });

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    groups: {
      type: "array",
      minItems: LIMITS.groups[0],
      maxItems: LIMITS.groups[1],
      items: { type: "object", additionalProperties: false, properties: groupProperties, required: ["name"] },
    },
    nodes: {
      type: "array",
      minItems: LIMITS.nodes[0],
      maxItems: LIMITS.nodes[1],
      items: { ...nodeItem, additionalProperties: false, properties: { ...nodeItem.properties, kind: { type: "string", enum: NODE_KINDS } } },
    },
    edges: { type: "array", minItems: LIMITS.edges[0], maxItems: LIMITS.edges[1], items: { ...edgeSchema(LIMITS), additionalProperties: false } },
  },
  required: ["groups", "nodes", "edges"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validGroupedNode(node, index, groupNames) {
  const field = `nodes[${index}]`;
  requireKnownFields(node, field, responseSchema.properties.nodes.items.properties);
  const group = requiredExactText(node.group, `${field}.group`, { max: LIMITS.groupName });
  if (!groupNames.includes(group)) throw new TypeError(`${field}.group must be one of the group names: ${groupNames.join(", ")}`);
  return { ...validNode(node, field, LIMITS), group, ...(node.kind !== undefined && { kind: requireChoice(node.kind, `${field}.kind`, NODE_KINDS) }) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const groups = requireList(value.groups, "groups", { min: LIMITS.groups[0], max: LIMITS.groups[1], noun: "groups" }).map((group, index) => {
    requireKnownFields(group, `groups[${index}]`, groupProperties);
    return { name: requiredText(group.name, `groups[${index}].name`, { max: LIMITS.groupName }) };
  });
  const groupNames = groups.map((group) => group.name);
  requireDistinctText(groupNames, "group names");
  const nodes = requireList(value.nodes, "nodes", { min: LIMITS.nodes[0], max: LIMITS.nodes[1], noun: "nodes" }).map((node, index) =>
    validGroupedNode(node, index, groupNames),
  );
  requireList(value.edges, "edges", { min: LIMITS.edges[0], max: LIMITS.edges[1], noun: "edges" });
  value.edges.forEach((edge, index) => requireKnownFields(edge, `edges[${index}]`, responseSchema.properties.edges.items.properties));
  const edges = validEdges(value.edges, nodeIds(nodes), LIMITS);
  for (const name of groupNames) {
    const count = nodes.filter((node) => node.group === name).length;
    if (count < 1 || count > LIMITS.perGroup) throw new TypeError(`Group ${name} must hold 1–${LIMITS.perGroup} nodes`);
  }
  const groupOf = new Map(nodes.map((node) => [node.id, groupNames.indexOf(node.group)]));
  edges.forEach((edge, index) => {
    if (groupOf.get(edge.to) !== groupOf.get(edge.from) + 1) {
      throw new TypeError(`edges[${index}] runs from ${edge.from} to ${edge.to}; every edge must run from a node in one group to a node in the next group`);
    }
  });
  const members = groupNames.map((name) => nodes.filter((node) => node.group === name).map((node) => node.id));
  const { crossings } = orderColumns(members, edges.map(({ from, to }) => [from, to]), groupNames.map((name) => `group ${name}`));
  if (crossings) {
      throw new TypeError(`Whatever the order of the nodes inside their groups, ${crossings} supplied links between neighboring groups cross; this composition cannot represent those exact connections without crossings`);
  }
  return { ...presentationText(value), groups, nodes, edges };
}

export async function render(parameters, { measureText, options }) {
  const layout = await layoutZonePlatforms(parameters, measureText, options);
  return {
    body: React.createElement(ZonePlatformsBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
