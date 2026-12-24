import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireKnownFields, requireList, requiredExactText, requiredText } from "svgdiagram-ai/kit";
import { StateChainBody, layoutStateChain } from "./framework-state-chain-link-owned-assumption-bays.jsx";

export const id = "framework-state-chain-link-owned-assumption-bays";
const text = maxLength => ({ type: "string", minLength: 1, maxLength });
const nodeProperties = { id: text(20), title: text(36), description: text(72) };
const edgeProperties = { from: text(20), to: text(20), label: text(76) };
export const responseSchema = { type: "object", additionalProperties: false, properties: {
  ...STABLE_RESPONSE_PROPERTIES,
  nodes: { type: "array", minItems: 2, maxItems: 4, items: { type: "object", additionalProperties: false, properties: nodeProperties, required: ["id", "title"] } },
  edges: { type: "array", minItems: 1, maxItems: 3, items: { type: "object", additionalProperties: false, properties: edgeProperties, required: Object.keys(edgeProperties) } },
}, required: ["nodes", "edges"] };
export const systemInstruction = `Show proposed logic as one ordered chain of states, with the assumption each transition depends on explicitly owned by its link. Suits theories of change, product or growth hypotheses, onboarding plans, programme logic and process improvement proposals. Give two to four nodes in supplied left-to-right order: each has a distinct exact id up to 20 characters, title up to 36 naming that state or step, and independently optional description up to 72 clarifying it. Give exactly one edge for each adjacent node pair, in any order. Each edge has from and to naming those exact adjacent node ids in forward chain order, and label up to 76 stating the specific supplied assumption that must hold for that transition. An assumption belongs to the link between two states, not to an arbitrary node or the chain as a whole. Preserve every assumption, exact endpoint, source state order and omitted descriptions; repeated state titles remain distinct records. Do not invent missing assumptions or infer them from the node wording. The chain is a proposal: arrows do not prove causality, observed success, guaranteed outcomes, formal validity or elapsed time. Use supplied facts and specific informative wording; never invent quantities, dates, probabilities, evidence, commitments or achieved results. Identify proposed or illustrative logic visibly in presentation text. ${presentationInstruction("that names the proposed chain")}`;
const STYLE_KEYS = ["cardShape", "cardFill", "borderWeight", "shadow", "finish", "typography", "spacing"];
// Tinted fine-bordered bays keep each assumption attached to its link, as approved.
export const options = {
  ...Object.fromEntries(STYLE_KEYS.map(key => [key, DESIGN_STYLE_OPTIONS[key]])),
  cardFill: { ...DESIGN_STYLE_OPTIONS.cardFill, label: "Assumption fill", default: "tinted" },
  borderWeight: { ...DESIGN_STYLE_OPTIONS.borderWeight, default: "fine" },
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.nodes, "nodes", { min: 2, max: 4, noun: "ordered proposed states" });
  const nodes = value.nodes.map((node, index) => {
    const field = `nodes[${index}]`;
    requireKnownFields(node, field, nodeProperties);
    const description = optionalText(node.description, `${field}.description`, { max: 72 });
    return { id: requiredExactText(node.id, `${field}.id`, { max: 20 }), title: requiredText(node.title, `${field}.title`, { max: 36 }), ...(description !== undefined && { description }) };
  });
  if (new Set(nodes.map(node => node.id)).size !== nodes.length) throw new TypeError("Node ids must be distinct exact identifiers");
  requireList(value.edges, "edges", { min: nodes.length - 1, max: nodes.length - 1, noun: "explicit adjacent transition assumptions" });
  const next = new Map(nodes.slice(0, -1).map((node, index) => [node.id, nodes[index + 1].id]));
  const edges = value.edges.map((edge, index) => {
    const field = `edges[${index}]`;
    requireKnownFields(edge, field, edgeProperties);
    const from = requiredExactText(edge.from, `${field}.from`, { max: 20 });
    const to = requiredExactText(edge.to, `${field}.to`, { max: 20 });
    if (!next.has(from) || next.get(from) !== to) throw new TypeError(`${field} must join an exact adjacent pair in forward source order`);
    return { from, to, label: requiredText(edge.label, `${field}.label`, { max: 76 }) };
  });
  if (new Set(edges.map(edge => edge.from)).size !== edges.length) throw new TypeError("Every adjacent transition needs exactly one supplied assumption");
  return { ...presentationText(value), nodes, edges };
}

export async function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = await layoutStateChain(parameters, measureText, options, localize);
  return { body: React.createElement(StateChainBody, { layout, options }), width: layout.width, height: layout.height, text: { title: parameters.title, subtext: parameters.subtext } };
}

export default { id, responseSchema, systemInstruction, options, validate, render };
