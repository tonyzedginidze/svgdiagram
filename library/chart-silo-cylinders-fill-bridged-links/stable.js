import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { SiloBridgesBody, layoutSiloBridges } from "./chart-silo-cylinders-fill-bridged-links.jsx";

export const id = "chart-silo-cylinders-fill-bridged-links";

const LIMITS = Object.freeze({ nodes: { min: 3, max: 6 }, edges: { min: 1, max: 5 }, name: 20, description: 40, valueLabel: 32, edgeLabel: 24, prefix: 3, suffix: 12 });

export const systemInstruction = `Show ${LIMITS.nodes.min} to ${LIMITS.nodes.max} units as projected grain silos standing in one row, each with a front window filled exactly to its value on one shared scale, and railed catwalks across the roof peaks joining only the neighbouring silos the request links; unlinked silos stand apart. Suits departments' data in a shared platform, regional sales teams sharing accounts, product lines with overlapping customers and business units on shared services.
Give valueLabel of 1–${LIMITS.valueLabel} characters naming what the values measure, maximum (more than zero) as the value of a full window in the values' unit, optional prefix of 1–${LIMITS.prefix} characters (currency symbol or code) and optional suffix of 1–${LIMITS.suffix} characters (unit or magnitude, such as %, TB or accounts), and edgeLabel of 1–${LIMITS.edgeLabel} characters saying what a catwalk link means, such as Integrated or Shared accounts.
Give nodes in row order, each with a distinct name of 1–${LIMITS.name} characters, value (from zero to maximum) and description of 1–${LIMITS.description} characters, a short specific note on that unit. Give edges (${LIMITS.edges.min}–${LIMITS.edges.max}), each with from and to as the exact names of two nodes that stand next to each other in that order; order the nodes so that every linked pair are neighbours, and give each pair once. Never invent values, maximums, units or links.
${presentationInstruction("that names the units and what is shared")}`;

const nodeProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  value: { type: "number", minimum: 0 },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};
const edgeProperties = {
  from: { type: "string", minLength: 1, maxLength: LIMITS.name },
  to: { type: "string", minLength: 1, maxLength: LIMITS.name },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    maximum: { type: "number", exclusiveMinimum: 0 },
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    edgeLabel: { type: "string", minLength: 1, maxLength: LIMITS.edgeLabel },
    nodes: { type: "array", minItems: LIMITS.nodes.min, maxItems: LIMITS.nodes.max, items: { type: "object", additionalProperties: false, properties: nodeProperties, required: ["name", "value", "description"] } },
    edges: { type: "array", minItems: LIMITS.edges.min, maxItems: LIMITS.edges.max, items: { type: "object", additionalProperties: false, properties: edgeProperties, required: ["from", "to"] } },
  },
  required: ["valueLabel", "maximum", "edgeLabel", "nodes", "edges"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validNode(node, index, maximum) {
  const path = `nodes[${index}]`;
  requireObject(node, path);
  requireKnownFields(node, path, nodeProperties);
  return {
    name: requiredExactText(node.name, `${path}.name`, { max: LIMITS.name }),
    value: requiredNumber(node.value, `${path}.value`, { min: 0, max: maximum }),
    description: requiredText(node.description, `${path}.description`, { max: LIMITS.description }),
  };
}

function validEdges(value, names) {
  const edges = requireList(value, "edges", { ...LIMITS.edges, noun: "edges" }).map((edge, index) => {
    const path = `edges[${index}]`;
    requireObject(edge, path);
    requireKnownFields(edge, path, edgeProperties);
    const from = requiredExactText(edge.from, `${path}.from`, { max: LIMITS.name }), to = requiredExactText(edge.to, `${path}.to`, { max: LIMITS.name });
    const [fromIndex, toIndex] = [from, to].map((name, end) => {
      const at = names.indexOf(name);
      if (at < 0) throw new TypeError(`${path}.${end ? "to" : "from"} "${name}" names no node; use one of: ${names.join(", ")}`);
      return at;
    });
    if (Math.abs(fromIndex - toIndex) !== 1) throw new TypeError(`${path} joins "${from}" and "${to}", which are not neighbours; only neighbouring nodes can be linked, so reorder the nodes to put linked ones next to each other`);
    return { from, to, gap: Math.min(fromIndex, toIndex) };
  });
  const gaps = edges.map((edge) => edge.gap);
  gaps.forEach((gap, index) => {
    if (gaps.indexOf(gap) !== index) throw new TypeError(`edges[${index}] repeats the link between "${names[gap]}" and "${names[gap + 1]}"; give each pair once`);
  });
  return edges.map(({ from, to }) => ({ from, to }));
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const maximum = requiredNumber(value.maximum, "maximum", { min: 0 });
  if (maximum === 0) throw new TypeError("maximum must be more than zero, the value of a full window");
  const nodes = requireList(value.nodes, "nodes", { ...LIMITS.nodes, noun: "nodes" }).map((node, index) => validNode(node, index, maximum));
  requireDistinctText(nodes.map((node) => node.name), "node names");
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return {
    ...presentationText(value),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    maximum,
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
    edgeLabel: requiredText(value.edgeLabel, "edgeLabel", { max: LIMITS.edgeLabel }),
    nodes,
    edges: validEdges(value.edges, nodes.map((node) => node.name)),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSiloBridges(parameters, measureText, options, localize);
  return { body: React.createElement(SiloBridgesBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
