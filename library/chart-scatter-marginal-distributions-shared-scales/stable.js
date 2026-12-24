import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  NUMERIC_AXIS_SCHEMA,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requiredExactText,
  requiredNumber,
  validNumericAxis,
} from "svgdiagram-ai/kit";
import { MarginalScatterBody, layoutMarginalScatter } from "./chart-scatter-marginal-distributions-shared-scales.jsx";

export const id = "chart-scatter-marginal-distributions-shared-scales";

const LIMITS = Object.freeze({ nodes: { min: 6, max: 60 }, groups: { min: 2, max: 4 }, group: 20 });

export const systemInstruction = `Plot many raw observations of two numeric measures as equal dots, with a histogram of the x values fused above the plot on the same x scale and a histogram of the y values fused to its right on the same y scale, so the reader sees how the two measures relate and how each one is distributed, such as deal size against days to close by segment, delivery time against distance by region, customer tenure against monthly spend by plan, or response time against satisfaction score by channel.
Give xAxis and yAxis, each with label (1–24 characters) and optional unit (1–12). Give nodes, ${LIMITS.nodes.min} to ${LIMITS.nodes.max} observations, each with finite numeric x and y. Optional groups lists two to four distinct names (1–${LIMITS.group} characters) that split the observations, such as segments, regions or plans; when groups are given, every node names exactly one of them in group, and when they are not, no node has a group. The drawing bins the values itself on the plot's gridlines, so never supply counts or bins. Preserve every supplied value and observation, including repeated identical ones; never invent, round, move or summarize observations, and never fit a trend line.
${presentationInstruction("that names the two measures")}`;

const nodeProperties = {
  x: { type: "number", description: "The supplied horizontal coordinate in xAxis units; preserve its exact association with y." },
  y: { type: "number", description: "The supplied vertical coordinate in yAxis units; preserve its exact association with x." },
  group: { type: "string", minLength: 1, maxLength: LIMITS.group },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    xAxis: { ...NUMERIC_AXIS_SCHEMA, description: "The supplied horizontal measure. Translating its label must preserve the x coordinate role." },
    yAxis: { ...NUMERIC_AXIS_SCHEMA, description: "The supplied vertical measure. Translating its label must preserve the y coordinate role." },
    groups: { type: "array", minItems: LIMITS.groups.min, maxItems: LIMITS.groups.max, items: { type: "string", minLength: 1, maxLength: LIMITS.group } },
    nodes: {
      type: "array",
      minItems: LIMITS.nodes.min,
      maxItems: LIMITS.nodes.max,
      items: { type: "object", additionalProperties: false, properties: nodeProperties, required: ["x", "y"] },
    },
  },
  required: ["xAxis", "yAxis", "nodes"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validGroups(value) {
  if (value === undefined) return undefined;
  const groups = requireList(value, "groups", { ...LIMITS.groups, noun: "groups" }).map((name, index) => requiredExactText(name, `groups[${index}]`, { max: LIMITS.group }));
  requireDistinctText(groups, "groups");
  return groups;
}

function validNode(node, index, groups) {
  const field = `nodes[${index}]`;
  requireKnownFields(node, field, nodeProperties);
  const valid = { x: requiredNumber(node.x, `${field}.x`), y: requiredNumber(node.y, `${field}.y`) };
  if (!groups) {
    if (node.group !== undefined) throw new TypeError(`${field}.group needs the groups list; give groups for every node or for none`);
    return valid;
  }
  const group = requiredExactText(node.group, `${field}.group`, { max: LIMITS.group });
  if (!groups.includes(group)) throw new TypeError(`${field}.group must be one of groups: ${groups.join(", ")}`);
  return { ...valid, group };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const groups = validGroups(value.groups);
  const nodes = requireList(value.nodes, "nodes", { ...LIMITS.nodes, noun: "observations" }).map((node, index) => validNode(node, index, groups));
  return {
    ...presentationText(value),
    xAxis: validNumericAxis(value.xAxis, "xAxis"),
    yAxis: validNumericAxis(value.yAxis, "yAxis"),
    ...(groups && { groups }),
    nodes,
  };
}

export function render({ title, subtext, ...chart }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutMarginalScatter(chart, measureText, options, localize);
  return { body: React.createElement(MarginalScatterBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
