import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  NODE_ID_PROPERTIES,
  STABLE_RESPONSE_PROPERTIES,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireObject,
  requirePercentageTotal,
  requiredNumber,
  requiredText,
  sumAmounts,
  validHierarchy,
} from "svgdiagram-ai/kit";
import { SteppedIcicleBody, layoutSteppedIcicle } from "./chart-icicle-stepped-partition.jsx";

const GROUPS = Object.freeze({ min: 2, max: 6 });
const PARTS = Object.freeze({ min: 3, max: 16, perGroup: 6 });
const LIMITS = Object.freeze({ min: 1 + GROUPS.min + 1, max: 1 + GROUPS.max + PARTS.max, levels: 3, maxChildren: [GROUPS.max, PARTS.perGroup, 0] });
const TEXT = Object.freeze({ label: 24, prefix: 3, suffix: 12 });

export const id = "chart-icicle-stepped-partition";
export const systemInstruction = `Show one whole broken down two levels deep as a stepped icicle chart: three rows of projected blocks descending toward the viewer like stairs, the whole across the back, its ${GROUPS.min}–${GROUPS.max} groups in the middle row and their parts in the front row. Every block is exactly as wide as its amount, and each group's parts exactly span their group. Suits cloud spend by service and resource, revenue by region and product, a budget by department and program, headcount by function and team, or emissions by scope and source. Give nodes as a flat list starting with the root: the root node names the whole and leaves out parent; each group names the root's id as parent; each part names its group's id as parent. Give every node a unique id of at most 24 characters and a label of 1–${TEXT.label} characters, distinct across all nodes. Give ${PARTS.min}–${PARTS.max} parts, 1–${PARTS.perGroup} per group, each with value (a nonnegative amount); the root and groups take no value, since their totals are the sums of their parts. List groups and each group's parts in reading order, largest first when the request gives no order. All values share one unit: an optional prefix of 1–${TEXT.prefix} characters (such as $) and an optional suffix of 1–${TEXT.suffix} characters (such as K, M or tCO2e). When the values are percentages of the whole that total exactly 100, give the suffix % and no prefix. Omit prefix and suffix when the request gives none; never send empty text. Amounts come only from the request; never invent or round them, and never add an Other part unless the request combines amounts into one. ${presentationInstruction("that names the whole")}`;

const nodeProperties = {
  ...NODE_ID_PROPERTIES,
  label: { type: "string", minLength: 1, maxLength: TEXT.label },
  value: { type: "number", minimum: 0 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    nodes: {
      type: "array",
      minItems: LIMITS.min,
      maxItems: LIMITS.max,
      items: { type: "object", additionalProperties: false, properties: nodeProperties, required: ["id", "label"] },
    },
    prefix: { type: "string", minLength: 1, maxLength: TEXT.prefix },
    suffix: { type: "string", minLength: 1, maxLength: TEXT.suffix },
  },
  required: ["nodes"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validNode(node, field) {
  requireKnownFields(node, field, nodeProperties);
  return {
    label: requiredText(node.label, `${field}.label`, { max: TEXT.label }),
    ...(node.value !== undefined && { value: requiredNumber(node.value, `${field}.value`, { min: 0 }) }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const nodes = validHierarchy(value.nodes, { ...LIMITS, noun: "nodes", validNode });
  requireDistinctText(nodes.map((node) => node.label), "nodes[].label");
  const root = nodes.find((node) => node.parent === undefined);
  if (root.value !== undefined) throw new TypeError(`nodes: the root ${root.id} takes no value; its total is the sum of the parts`);
  const groups = nodes.filter((node) => node.parent === root.id);
  if (groups.length < GROUPS.min) throw new TypeError(`nodes: the root needs ${GROUPS.min}–${GROUPS.max} groups; found ${groups.length}`);
  const parts = [];
  for (const group of groups) {
    if (group.value !== undefined) throw new TypeError(`nodes: the group ${group.id} takes no value; its total is the sum of its parts`);
    const members = nodes.filter((node) => node.parent === group.id);
    if (!members.length) throw new TypeError(`nodes: the group ${group.id} needs at least one part`);
    for (const part of members) {
      if (part.value === undefined) throw new TypeError(`nodes: the part ${part.id} needs a value`);
      parts.push(part);
    }
    requiredNumber(sumAmounts(members.map((part) => part.value)), `Group ${group.id} total`);
  }
  if (parts.length < PARTS.min) throw new TypeError(`nodes: give ${PARTS.min}–${PARTS.max} parts; found ${parts.length}`);
  const total = requiredNumber(sumAmounts(parts.map((part) => part.value)), "parts total");
  if (total <= 0) throw new TypeError("At least one part needs a positive value");
  const prefix = optionalUnit(value.prefix, "prefix", { max: TEXT.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: TEXT.suffix });
  if (suffix === "%") {
    requirePercentageTotal(parts.map((part) => part.value), "percentage parts");
    if (prefix !== undefined) throw new TypeError("percentage parts must omit a prefix");
  }
  return {
    ...presentationText(value),
    nodes,
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSteppedIcicle(parameters, measureText, options, localize);
  return {
    body: React.createElement(SteppedIcicleBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
