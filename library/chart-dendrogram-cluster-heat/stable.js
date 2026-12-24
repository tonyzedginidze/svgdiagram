import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredExactText,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { DendrogramBody, layoutDendrogram } from "./chart-dendrogram-cluster-heat.jsx";

export const id = "chart-dendrogram-cluster-heat";

const LIMITS = Object.freeze({
  nodes: { min: 4, max: 12 }, groups: { min: 2, max: 6 }, columns: { min: 1, max: 4 }, name: 24, groupName: 24, column: 18, mergeId: 12, valueLabel: 32, value: 1e12,
});

export const systemInstruction = `Show the result of a hierarchical cluster analysis as a dendrogram: leaves joined pair by pair at the distance where they merge, with a cut through the tree that splits the leaves into named groups. Use for customer or market segments grouped by behavior, products grouped by co-purchase similarity, survey respondents or features grouped by response profile, or stores and regions grouped by performance.
Give valueLabel (1 to ${LIMITS.valueLabel} characters) naming what the join distance measures, such as Basket dissimilarity or Euclidean distance.
Give nodes, the ${LIMITS.nodes.min} to ${LIMITS.nodes.max} leaves, each with a distinct name of 1 to ${LIMITS.name} characters.
Give merges, exactly one fewer than the nodes, in the order the joins happen. Each merge has an id (1 to ${LIMITS.mergeId} characters, such as M1, different from every node name and other id), members: the two things it joins, each the exact name of a node or the id of an earlier merge, and value: the distance at which they join, 0 or more. Every node and every merge except the last is joined exactly once, so the last merge joins everything. A merge's value is never below the value of a merge it joins.
Give groups, ${LIMITS.groups.min} to ${LIMITS.groups.max} and fewer than the nodes: the clusters one cut through the tree gives, each with a name of 1 to ${LIMITS.groupName} characters and members listing the exact names of every node in it. Every node is in exactly one group, each group is everything under one merge (or a single node), and every join inside a group happens at a smaller distance than every join between groups.
Optional columns (${LIMITS.columns.min} to ${LIMITS.columns.max}, each 1 to ${LIMITS.column} characters, units in the name, such as Margin (%)) name measures shown as a small shaded value cell beside each leaf; when given, every node has values, one finite number per column in column order, and when omitted no node has values.
The leaves are drawn in the order the tree gives, following each merge's members in order. Take every name, distance and value from the request; never invent, round or estimate numbers, and never change the joins to fit the groups.
${presentationInstruction("that names what was clustered")}`;

const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const nodeProperties = { name: text(LIMITS.name), values: { type: "array", minItems: LIMITS.columns.min, maxItems: LIMITS.columns.max, items: { type: "number" } } };
const mergeProperties = {
  id: text(LIMITS.mergeId),
  members: { type: "array", minItems: 2, maxItems: 2, items: text(Math.max(LIMITS.name, LIMITS.mergeId)) },
  value: { type: "number", minimum: 0, maximum: LIMITS.value },
};
const groupProperties = { name: text(LIMITS.groupName), members: { type: "array", minItems: 1, maxItems: LIMITS.nodes.max - 1, items: text(LIMITS.name) } };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: text(LIMITS.valueLabel),
    columns: { type: "array", minItems: LIMITS.columns.min, maxItems: LIMITS.columns.max, items: text(LIMITS.column) },
    nodes: {
      type: "array", minItems: LIMITS.nodes.min, maxItems: LIMITS.nodes.max,
      items: { type: "object", additionalProperties: false, properties: nodeProperties, required: ["name"] },
    },
    merges: {
      type: "array", minItems: LIMITS.nodes.min - 1, maxItems: LIMITS.nodes.max - 1, description: "Joins in the order they happen; members name nodes or earlier merges.",
      items: { type: "object", additionalProperties: false, properties: mergeProperties, required: ["id", "members", "value"] },
    },
    groups: {
      type: "array", minItems: LIMITS.groups.min, maxItems: LIMITS.groups.max, description: "The clusters one cut through the tree gives, each listing its node names.",
      items: { type: "object", additionalProperties: false, properties: groupProperties, required: ["name", "members"] },
    },
  },
  required: ["valueLabel", "nodes", "merges", "groups"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validNode(node, index, columnCount) {
  const path = `nodes[${index}]`;
  requireKnownFields(node, path, nodeProperties);
  const name = requiredExactText(node.name, `${path}.name`, { max: LIMITS.name });
  if (columnCount === 0) {
    if (node.values !== undefined) throw new TypeError(`${path}.values needs columns naming what each value measures`);
    return { name };
  }
  requireList(node.values, `${path}.values`, { min: columnCount, max: columnCount, noun: "values, one per column" });
  return { name, values: node.values.map((value, position) => requiredNumber(value, `${path}.values[${position}]`, { min: -LIMITS.value, max: LIMITS.value })) };
}

// Joins replay in order: each consumes two unjoined nodes or earlier merges and stands for their union from then on.
function validMerges(value, names) {
  requireList(value, "merges", { min: names.length - 1, max: names.length - 1, noun: "merges, one fewer than the nodes" });
  const open = new Map(names.map((name) => [name, 0]));
  const known = new Set(names);
  const merges = value.map((merge, index) => {
    const path = `merges[${index}]`;
    requireKnownFields(merge, path, mergeProperties);
    const mergeId = requiredExactText(merge.id, `${path}.id`, { max: LIMITS.mergeId });
    if (known.has(mergeId)) throw new TypeError(`${path}.id "${mergeId}" is already a node name or an earlier merge id`);
    requireList(merge.members, `${path}.members`, { min: 2, max: 2, noun: "members" });
    const members = merge.members.map((member, position) => {
      const reference = requiredExactText(member, `${path}.members[${position}]`, { max: Math.max(LIMITS.name, LIMITS.mergeId) });
      if (!known.has(reference)) throw new TypeError(`${path}.members[${position}] "${reference}" names no node or earlier merge`);
      if (!open.has(reference)) throw new TypeError(`${path}.members[${position}] "${reference}" is already joined by an earlier merge`);
      return reference;
    });
    if (members[0] === members[1]) throw new TypeError(`${path}.members must name two different things`);
    const distance = requiredNumber(merge.value, `${path}.value`, { min: 0, max: LIMITS.value });
    members.forEach((member) => {
      if (open.get(member) > distance) throw new TypeError(`${path}.value ${distance} is below the ${open.get(member)} at which "${member}" joined; a dendrogram's joins never decrease toward the root`);
      open.delete(member);
    });
    open.set(mergeId, distance);
    known.add(mergeId);
    return { id: mergeId, members, value: distance };
  });
  return merges;
}

function validGroups(value, names) {
  requireList(value, "groups", { min: LIMITS.groups.min, max: Math.min(LIMITS.groups.max, names.length - 1), noun: `groups, fewer than the ${names.length} nodes` });
  const owner = new Map();
  const groups = value.map((group, index) => {
    const path = `groups[${index}]`;
    requireKnownFields(group, path, groupProperties);
    const name = requiredText(group.name, `${path}.name`, { max: LIMITS.groupName });
    requireList(group.members, `${path}.members`, { min: 1, max: names.length - 1, noun: "node names" });
    const members = group.members.map((member, position) => {
      const reference = requiredExactText(member, `${path}.members[${position}]`, { max: LIMITS.name });
      if (!names.includes(reference)) throw new TypeError(`${path}.members[${position}] "${reference}" names no node`);
      if (owner.has(reference)) throw new TypeError(`"${reference}" is listed in more than one group; each node belongs to exactly one`);
      owner.set(reference, index);
      return reference;
    });
    return { name, members };
  });
  requireDistinctText(groups.map((group) => group.name), "group names");
  const missing = names.find((name) => !owner.has(name));
  if (missing) throw new TypeError(`"${missing}" is in no group; every node belongs to exactly one`);
  return { groups, owner };
}

// The groups must be what one cut gives: each is the whole subtree of one join (or a lone node), and every join inside a
// group happens below every join that links two groups.
function requireSingleCut(merges, names, owner) {
  const groupOf = new Map(names.map((name) => [name, owner.get(name)]));
  let highestInside = 0, lowestBetween = Infinity;
  merges.forEach((merge) => {
    const [first, second] = merge.members.map((member) => groupOf.get(member));
    const joined = first !== null && first === second ? first : null;
    groupOf.set(merge.id, joined);
    if (joined === null) lowestBetween = Math.min(lowestBetween, merge.value);
    else highestInside = Math.max(highestInside, merge.value);
  });
  const subtrees = new Map();
  merges.filter((merge) => groupOf.get(merge.id) === null).forEach((merge) => merge.members.forEach((member) => {
    const group = groupOf.get(member);
    if (group !== null) subtrees.set(group, (subtrees.get(group) ?? 0) + 1);
  }));
  subtrees.forEach((count, group) => {
    if (count > 1) throw new TypeError(`groups[${group}] spans ${count} separate branches; each group must be everything under one merge, or a single node`);
  });
  if (!(highestInside < lowestBetween)) {
    throw new TypeError(`no single cut gives these groups: a join inside a group happens at ${highestInside}, not below the lowest join between groups at ${lowestBetween}`);
  }
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const columns = value.columns === undefined ? [] : requireList(value.columns, "columns", { ...LIMITS.columns, noun: "columns" })
    .map((column, index) => requiredText(column, `columns[${index}]`, { max: LIMITS.column }));
  requireDistinctText(columns, "columns");
  const nodes = requireList(value.nodes, "nodes", { ...LIMITS.nodes, noun: "nodes" }).map((node, index) => {
    requireObject(node, `nodes[${index}]`);
    return validNode(node, index, columns.length);
  });
  const names = nodes.map((node) => node.name);
  requireDistinctText(names, "node names");
  const merges = validMerges(value.merges, names);
  const { groups, owner } = validGroups(value.groups, names);
  requireSingleCut(merges, names, owner);
  return {
    ...presentationText(value),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    ...(value.columns !== undefined && { columns }),
    nodes,
    merges,
    groups,
  };
}

export function render(parameters, { measureText, options, theme, label: localize = englishLabels }) {
  const layout = layoutDendrogram(parameters, measureText, options, localize);
  return { body: React.createElement(DendrogramBody, { layout, options, palette: options.palette || theme.colors.palette }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
