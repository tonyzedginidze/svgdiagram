import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  edgeSchema,
  nodeIds,
  nodeSchema,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requiredText,
  validEdges,
  validNode,
  sumAmounts,
} from "svgdiagram-ai/kit";
import { ArcDiagramBody, layoutArcDiagram } from "./chart-arc-diagram-baseline-total-bars-width-scaled-links.jsx";

export const id = "chart-arc-diagram-baseline-total-bars-width-scaled-links";

const LIMITS = Object.freeze({
  nodes: { min: 4, max: 8 },
  edges: { min: 3, max: 12 },
  id: 24,
  label: 22,
  valueLabel: 40,
  prefix: 3,
  suffix: 12,
});

const baseNode = nodeSchema({ id: LIMITS.id, label: LIMITS.label });
const nodeProperties = Object.fromEntries(Object.entries(baseNode.properties).filter(([key]) => key !== "description"));
const node = { ...baseNode, additionalProperties: false, properties: nodeProperties };
const baseEdge = edgeSchema({ id: LIMITS.id });
const edgeProperties = { ...baseEdge.properties, value: { type: "number", exclusiveMinimum: 0 } };
const edge = { ...baseEdge, additionalProperties: false, properties: edgeProperties, required: [...baseEdge.required, "value"] };

const properties = {
  nodes: { type: "array", minItems: LIMITS.nodes.min, maxItems: LIMITS.nodes.max, items: node },
  edges: { type: "array", minItems: LIMITS.edges.min, maxItems: LIMITS.edges.max, items: edge },
  valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
  prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
  suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
};

export const systemInstruction = `Show ${LIMITS.nodes.min} to ${LIMITS.nodes.max} participants on one baseline in the supplied order and ${LIMITS.edges.min} to ${LIMITS.edges.max} undirected links between pairs of them as arcs above the line, each arc's band width exactly proportional to its supplied amount and each participant's bar as wide as the total of its links. It suits how much pairs of teams, channels, products, regions or partners share: joint projects between teams, referrals between channels, cross-sell between products, trade between regions. Give nodes with id of 1–${LIMITS.id} characters that edges refer to (never drawn), label of 1–${LIMITS.label} characters, and an icon. Order nodes so that participants that share the most sit near each other. Give edges with from and to naming two different node ids and value, a positive amount of one shared measure; each pair appears at most once and direction carries no meaning. Give valueLabel of 1–${LIMITS.valueLabel} characters naming what the amounts measure in the request's terms. Optional prefix of 1–${LIMITS.prefix} characters is a supplied common currency symbol or code; optional suffix of 1–${LIMITS.suffix} characters is the supplied common unit or magnitude; omit unknown units. Keep the exact supplied amounts; never invent numbers, percentages, amounts or dates, and never add links the request does not give. Icons: a Tabler icon that fits (such as tabler:users, tabler:palette, tabler:code, tabler:chart-bar, tabler:speakerphone), or the thesvg-color logo (its -light variant when it has one) for a named product, company, or technology. ${presentationInstruction("that names the participants and what they share")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...properties },
  required: ["nodes", "edges", "valueLabel"],
};

export const options = {
  ...Object.fromEntries(["colors", "palette", "typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.nodes, "nodes", { ...LIMITS.nodes, noun: "nodes" });
  requireList(value.edges, "edges", { ...LIMITS.edges, noun: "edges" });
  const nodes = value.nodes.map((item, index) => {
    requireKnownFields(item, `nodes[${index}]`, nodeProperties);
    return validNode(item, `nodes[${index}]`, { id: LIMITS.id, label: LIMITS.label });
  });
  requireDistinctText(nodes.map((item) => item.label), "node labels");
  const ids = nodeIds(nodes);
  value.edges.forEach((item, index) => requireKnownFields(item, `edges[${index}]`, edgeProperties));
  const links = validEdges(value.edges, ids, LIMITS);
  const edges = links.map((link, index) => {
    const amount = value.edges[index].value;
    if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) throw new TypeError(`edges[${index}].value must be a positive finite number`);
    return { ...link, value: amount };
  });
  for (const node of nodes) {
    const total = sumAmounts(edges.filter(edge => edge.from === node.id || edge.to === node.id).map(edge => edge.value).concat(0));
    if (!Number.isFinite(total)) throw new TypeError(`The links for ${node.id} must sum to a finite total`);
  }
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return {
    ...presentationText(value),
    nodes,
    edges,
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutArcDiagram(parameters, measureText, options, localize);
  return {
    body: React.createElement(ArcDiagramBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
