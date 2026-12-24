import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredExactText, requiredText } from "svgdiagram-ai/kit";
import { PhaseWorkBody, layoutPhaseWork } from "./roadmap-phase-owned-work-prerequisite-map.jsx";

export const id = "roadmap-phase-owned-work-prerequisite-map";
const text = maxLength => ({ type: "string", minLength: 1, maxLength });
const KEY_PATTERN = "^[^\\p{Cc}\\p{Cf}\\p{Zl}\\p{Zp}]+(?![\\s\\S])";
const groupProperties = { id: text(12), name: text(20) };
const nodeProperties = { id: { ...text(3), pattern: KEY_PATTERN }, group: text(12), title: text(32), owner: text(24) };
const edgeProperties = { from: text(3), to: text(3) };
const records = (properties, minItems, maxItems) => ({ type: "array", minItems, maxItems, items: { type: "object", additionalProperties: false, properties, required: Object.keys(properties) } });
export const responseSchema = { type: "object", additionalProperties: false, properties: {
  ...STABLE_RESPONSE_PROPERTIES, groups: records(groupProperties, 3, 3), nodes: records(nodeProperties, 3, 6), edges: records(edgeProperties, 0, 6),
}, required: ["groups", "nodes", "edges"] };
export const systemInstruction = `Show a proposed phase-owned work plan with explicitly supplied prerequisites between individual work records. Give exactly three groups in supplied phase order, each with a distinct exact id up to 12 characters and distinct name up to 20 naming the phase. Give three to six nodes in supplied within-phase order, at most two per phase; empty phases remain empty. Each node has a distinct exact id, a short display key of 1 to 3 capital letters or digits starting with a letter drawn above its title (such as A, B or W2, never a slug like n1-pack), group matching its exact supplied phase id, title up to 32 naming its work, and owner up to 24 naming its supplied planned owner, a person or team. Visible node keys are literal single-line text; preserve case, ordinary punctuation and internal spaces, while control, format and line-separator characters are unsupported. Repeated work titles and owners may identify distinct records. Give zero to six distinct edges with exact from and to referencing supplied work ids: from must belong to the immediately preceding phase of to. Each work record has at most two incoming and two outgoing prerequisites. An incoming edge means its source work is explicitly required before that target work, never merely nearby or in the same workstream. Shared source work may feed multiple later records; multiple supplied sources may feed one target. Preserve every exact assignment, key, owner, source order and supplied dependency. Unlinked work remains visible; absence of a link means no supplied prerequisite, not proven independence or readiness. Never invent links to complete a chain, or work to fill an empty phase. Phase widths and gaps are schematic, not elapsed time or effort. Never infer critical paths, completion, favorable status, commitments, dates, durations or quantities. Identify fictional or proposed plans visibly in presentation text. ${presentationInstruction("that names the phase-owned work plan")}`;
const OMITTED_OPTIONS = new Set(["iconShape", "iconSize", "iconPaint", "iconShell", "alignment"]);
export const options = {
  ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => !OMITTED_OPTIONS.has(name))),
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.groups, "groups", { min: 3, max: 3, noun: "planning phases" });
  const groups = value.groups.map((group, index) => {
    const field = `groups[${index}]`;
    requireKnownFields(group, field, groupProperties);
    return { id: requiredExactText(group.id, `${field}.id`, { max: 12 }), name: requiredText(group.name, `${field}.name`, { max: 20 }) };
  });
  if (new Set(groups.map(group => group.id)).size !== groups.length) throw new TypeError("Phase ids must be distinct exact identifiers");
  requireDistinctText(groups.map(group => group.name), "phase names");
  requireList(value.nodes, "nodes", { min: 3, max: 6, noun: "phase-owned work records" });
  const nodes = value.nodes.map((node, index) => {
    const field = `nodes[${index}]`;
    requireKnownFields(node, field, nodeProperties);
    if (typeof node.id !== "string" || !new RegExp(KEY_PATTERN, "u").test(node.id)) throw new TypeError(`${field}.id must be literal single-line text without control, format or line-separator characters`);
    const group = requiredExactText(node.group, `${field}.group`, { max: 12 });
    if (!groups.some(phase => phase.id === group)) throw new TypeError(`${field}.group must reference an exact supplied phase id`);
    return { id: requiredExactText(node.id, `${field}.id`, { max: 3 }), group, title: requiredText(node.title, `${field}.title`, { max: 32 }), owner: requiredText(node.owner, `${field}.owner`, { max: 24 }) };
  });
  if (new Set(nodes.map(node => node.id)).size !== nodes.length) throw new TypeError("Work ids must remain distinct exact identifiers");
  for (const group of groups) if (nodes.filter(node => node.group === group.id).length > 2) throw new TypeError(`Phase ${group.id} supports at most two supplied work records`);
  requireList(value.edges, "edges", { min: 0, max: 6, noun: "explicit adjacent-phase prerequisites" });
  const phaseOf = new Map(nodes.map(node => [node.id, groups.findIndex(group => group.id === node.group)]));
  const edges = value.edges.map((edge, index) => {
    const field = `edges[${index}]`;
    requireKnownFields(edge, field, edgeProperties);
    const from = requiredExactText(edge.from, `${field}.from`, { max: 3 }), to = requiredExactText(edge.to, `${field}.to`, { max: 3 });
    if (!phaseOf.has(from) || !phaseOf.has(to) || phaseOf.get(to) - phaseOf.get(from) !== 1) throw new TypeError(`${field} must join exact work ids in immediately adjacent forward phases`);
    return { from, to };
  });
  if (new Set(edges.map(edge => JSON.stringify([edge.from, edge.to]))).size !== edges.length) throw new TypeError("Every prerequisite must appear once without duplicated endpoints");
  for (const node of nodes) if (edges.filter(edge => edge.from === node.id).length > 2 || edges.filter(edge => edge.to === node.id).length > 2) throw new TypeError(`Work ${node.id} supports at most two incoming and two outgoing prerequisites`);
  return { ...presentationText(value), groups, nodes, edges };
}

export async function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = await layoutPhaseWork(parameters, measureText, options, localize);
  return { body: React.createElement(PhaseWorkBody, { layout, options }), width: layout.width, height: layout.height, text: { title: parameters.title, subtext: parameters.subtext } };
}

export default { id, responseSchema, systemInstruction, options, validate, render };
