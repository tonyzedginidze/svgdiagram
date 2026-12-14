import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, NODE_ID_PROPERTIES, STABLE_RESPONSE_PROPERTIES, STATUS_TONE_IDS,
  optionalText, presentationInstruction, presentationText, requireAllOrNone, requireChoice, requireKnownFields,
  requireObject, requiredText, validHierarchy,
} from "svgdiagram-ai/kit";
import { DriverTreeBody, OPERATORS, layoutDriverTree } from "./tree-driver-metric-operators-values.jsx";

export const id = "tree-driver-metric-operators-values";

const LIMITS = Object.freeze({ min: 5, max: 20, levels: 4, maxChildren: [4, 4, 4, 0], label: 28, value: 16, change: 12 });

export const systemInstruction = `Show a driver tree that reads left to right: one headline metric on the left, broken into the drivers that combine to make it, over two to four levels. Suits profit and revenue trees, unit economics, funnel and productivity metrics, cost breakdowns and any metric that decomposes into factors or parts.
List five to twenty nodes, the headline metric first, each followed by its drivers. Give every node a short unique id (such as profit, revenue, traffic) and, except the headline metric, the id of the node it drives as parent. A node that is broken down has two to four drivers and an operator that combines them in the listed order: times, plus, minus (the first driver minus the others) or divide (the first driver divided by the others). Every node requires operator: use none exactly for a node without drivers, and the supplied combining operation for every node with drivers, including the headline metric. The tree has at most four levels.
Each node has a label of up to ${LIMITS.label} characters, the metric's name. Give value, the metric's displayed value of up to ${LIMITS.value} characters with its unit (such as $38.0M, 24.5% or 6.1M), for every node or for none. Give change, a displayed change of up to ${LIMITS.change} characters (such as +5% or -0.4 pts), only where supplied, with tone positive, negative or neutral only when the request says whether that change is favorable; never infer favorability from the sign or the metric's name. Values and changes are shown as written and are not recomputed, so take them only from the request and never invent numbers.
${presentationInstruction("that names the metric being broken down")}`;

const NODE_PROPERTIES = Object.freeze({
  ...NODE_ID_PROPERTIES,
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "string", minLength: 1, maxLength: LIMITS.value },
  change: { type: "string", minLength: 1, maxLength: LIMITS.change },
  tone: { type: "string", enum: STATUS_TONE_IDS.filter(tone => tone !== "warning") },
  operator: { type: "string", enum: OPERATORS },
});

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    nodes: {
      type: "array",
      minItems: LIMITS.min,
      maxItems: LIMITS.max,
      items: { type: "object", properties: NODE_PROPERTIES, required: ["id", "label", "operator"], additionalProperties: false },
    },
  },
  required: ["nodes"],
};

export const options = {
  ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => !["iconShape", "iconSize", "iconShell", "alignment"].includes(name))),
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validDriver(node, field) {
  requireKnownFields(node, field, NODE_PROPERTIES);
  const result = { label: requiredText(node.label, `${field}.label`, { max: LIMITS.label }) };
  const value = optionalText(node.value, `${field}.value`, { max: LIMITS.value });
  if (value !== undefined) result.value = value;
  const change = optionalText(node.change, `${field}.change`, { max: LIMITS.change });
  if (change !== undefined) result.change = change;
  if (node.tone !== undefined) {
    if (change === undefined) throw new TypeError(`${field}.tone requires a supplied change`);
    result.tone = requireChoice(node.tone, `${field}.tone`, NODE_PROPERTIES.tone.enum);
  }
  result.operator = requireChoice(node.operator, `${field}.operator`, OPERATORS);
  return result;
}

export function validate(value) {
  requireObject(value, "parameters");
  const nodes = validHierarchy(value.nodes, { ...LIMITS, noun: "metrics", validNode: validDriver });
  requireAllOrNone(nodes, "value", "nodes: give value for every node or for none");
  nodes.forEach((node, index) => {
    const drivers = nodes.filter(child => child.parent === node.id).length;
    if (drivers === 1) throw new TypeError(`nodes[${index}]: ${node.id} has one driver; a broken-down metric combines two to four drivers`);
    if (drivers && node.operator === "none") throw new TypeError(`nodes[${index}].operator must name the operation combining ${node.id}'s drivers`);
    if (!drivers && node.operator !== "none") throw new TypeError(`nodes[${index}].operator must be none: ${node.id} has no drivers`);
  });
  return { ...presentationText(value), nodes };
}

export function render({ title, subtext, nodes }, { measureText, options }) {
  const layout = layoutDriverTree(nodes, measureText, options);
  return {
    body: React.createElement(DriverTreeBody, { layout }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
