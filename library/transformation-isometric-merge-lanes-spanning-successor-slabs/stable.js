import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireAllOrNone,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredExactText,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { MergeLanesBody, layoutMergeLanes } from "./transformation-isometric-merge-lanes-spanning-successor-slabs.jsx";

export const id = "transformation-isometric-merge-lanes-spanning-successor-slabs";

const LIMITS = Object.freeze({ groups: [1, 4], nodes: [3, 8], name: 24, label: 18, heading: 24, removed: 16 });

export const systemInstruction = `Show a consolidation or replacement as two isometric platforms: in front, every current item is a small block; at the back, every successor is a slab exactly as long as the run of current blocks it replaces, and each current block sends one straight lane into its successor. Suits tool consolidation (several apps onto a few platforms), vendor rationalization, team reorganization (squads into tribes), product line simplification or system decommissioning.
Give beforeLabel and afterLabel of 1 to ${LIMITS.heading} characters naming the current and resulting sets in the request's own terms (such as Current tools and After consolidation, or Squads today and Tribes).
Give ${LIMITS.groups[0]} to ${LIMITS.groups[1]} groups, the successors in the order they should be shown, each with a name of 1 to ${LIMITS.name} characters and an optional icon id.
Give ${LIMITS.nodes[0]} to ${LIMITS.nodes[1]} nodes, the current items, each with a label of 1 to ${LIMITS.label} characters, an optional icon id and group, the exact name of the one successor it moves into. Leave out group for an item that is retired with no successor, and then give removedLabel of 1 to ${LIMITS.removed} characters naming that outcome (such as Retired or Sunset); give removedLabel only when some item is retired. Every successor takes at least one current item. Give icons for every node or for none, and for every group or for none.
The diagram places each successor's current items together under it, keeping their supplied order, with retired items last. Block and slab heights are schematic; a slab's length shows only how many items it replaces. Preserve whether the change is proposed or completed and identify fictional examples as illustrative. Never invent counts, costs, savings, dates or percentages. ${presentationInstruction("that names the consolidation")}
Icons: a Tabler icon that fits (such as tabler:users, tabler:building, tabler:package, tabler:server), and the thesvg-color logo (its -light variant when it has one) for a named product, company, or technology.`;

const groupProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};
const nodeProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  icon: { type: "string", minLength: 1, maxLength: 64 },
  group: { type: "string", minLength: 1, maxLength: LIMITS.name },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    beforeLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    afterLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    removedLabel: { type: "string", minLength: 1, maxLength: LIMITS.removed },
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
      items: { type: "object", additionalProperties: false, properties: nodeProperties, required: ["label"] },
    },
  },
  required: ["beforeLabel", "afterLabel", "groups", "nodes"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

const withIcon = (item, field) => (item.icon === undefined ? {} : { icon: requiredIcon(item.icon, `${field}.icon`) });

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const beforeLabel = requiredText(value.beforeLabel, "beforeLabel", { max: LIMITS.heading });
  const afterLabel = requiredText(value.afterLabel, "afterLabel", { max: LIMITS.heading });
  const groups = requireList(value.groups, "groups", { min: LIMITS.groups[0], max: LIMITS.groups[1], noun: "groups" }).map((group, index) => {
    const field = `groups[${index}]`;
    requireKnownFields(group, field, groupProperties);
    return { name: requiredExactText(group.name, `${field}.name`, { max: LIMITS.name }), ...withIcon(group, field) };
  });
  const names = groups.map((group) => group.name);
  requireDistinctText(names, "group names");
  requireAllOrNone(groups, "icon", "Give an icon for every group or for none");
  const nodes = requireList(value.nodes, "nodes", { min: LIMITS.nodes[0], max: LIMITS.nodes[1], noun: "nodes" }).map((node, index) => {
    const field = `nodes[${index}]`;
    requireKnownFields(node, field, nodeProperties);
    const group = node.group === undefined ? undefined : requiredExactText(node.group, `${field}.group`, { max: LIMITS.name });
    if (group !== undefined && !names.includes(group)) throw new TypeError(`${field}.group must be one of the group names: ${names.join(", ")}`);
    return { label: requiredText(node.label, `${field}.label`, { max: LIMITS.label }), ...withIcon(node, field), ...(group !== undefined && { group }) };
  });
  requireDistinctText(nodes.map((node) => node.label), "node labels");
  requireAllOrNone(nodes, "icon", "Give an icon for every node or for none");
  const empty = names.filter((name) => !nodes.some((node) => node.group === name));
  if (empty.length) throw new TypeError(`Every group must take at least one node; no node names ${empty.join(", ")}`);
  const retired = nodes.some((node) => node.group === undefined);
  if (retired && value.removedLabel === undefined) throw new TypeError("removedLabel is required when a node has no group");
  if (!retired && value.removedLabel !== undefined) throw new TypeError("removedLabel names retired nodes, so give it only when a node has no group");
  return {
    ...presentationText(value),
    beforeLabel,
    afterLabel,
    ...(retired && { removedLabel: requiredText(value.removedLabel, "removedLabel", { max: LIMITS.removed }) }),
    groups,
    nodes,
  };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutMergeLanes(parameters, measureText, options);
  return {
    body: React.createElement(MergeLanesBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
