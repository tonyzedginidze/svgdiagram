import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, nodeIds, presentationInstruction, presentationText, requireChoice, requireKnownFields, requireList, requireObject, requiredExactText, requiredText } from "svgdiagram-ai/kit";
import { STRATEGY_PERSPECTIVES, StrategyMapBody, layoutStrategyMap } from "./framework-strategy-map-perspective-owned-objective-links.jsx";

export const id = "framework-strategy-map-perspective-owned-objective-links";
const DISPLAY_PATTERN = "^[^\\p{Cc}\\p{Cf}\\p{Zl}\\p{Zp}]+(?![\\s\\S])";
const text = maxLength => ({ type: "string", minLength: 1, maxLength, pattern: DISPLAY_PATTERN });
const nodeProperties = { id: text(3), kind: { type: "string", enum: STRATEGY_PERSPECTIVES.map(perspective => perspective.kind) }, title: text(28) };
const edgeProperties = { from: text(3), to: text(3) };
const records = (properties, minItems, maxItems) => ({ type: "array", minItems, maxItems, items: { type: "object", additionalProperties: false, properties, required: Object.keys(properties) } });
export const responseSchema = { type: "object", additionalProperties: false, properties: {
  ...STABLE_RESPONSE_PROPERTIES, nodes: records(nodeProperties, 3, 8), edges: records(edgeProperties, 0, 8),
}, required: ["nodes", "edges"] };
const BAND_STYLE_OPTIONS = ["cardShape", "cardFill", "colors", "palette", "borderWeight", "shadow", "typography", "spacing", "finish"];
export const options = {
  ...Object.fromEntries(BAND_STYLE_OPTIONS.map(name => [name, DESIGN_STYLE_OPTIONS[name]])),
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};
export const systemInstruction = `Show a supplied proposed strategy map of individual objectives across four standard business perspectives. Give 3 to 8 nodes, each with a distinct exact id, a short display key of 1 to 3 capital letters or digits starting with a letter drawn beside its title (such as F1, C2 or L1, never a slug like fin-growth), kind exactly learning-growth, internal-processes, customer or financial, and title of 1 to 28 naming its supplied objective. Each perspective owns at most two objectives; preserve source objective order within each perspective. Fixed perspective fields place learning and growth at the bottom, then internal processes, customers and financial objectives at the top. Empty perspectives remain visibly unspecified, never evidence that that perspective is irrelevant. Give 0 to 8 edges with from and to exactly referencing supplied objective ids. Each supplied link is an explicit proposed influence hypothesis, not a proven cause, guaranteed result, prerequisite or chronological transition. From must belong to the immediately lower perspective of to; each objective has at most two incoming and two outgoing hypotheses. Preserve every supplied link, including shared forks and joins. Edge array order has no presentation meaning. Unlinked objectives remain; missing links mean no supplied hypotheses, not zero influence, independence or a broken strategy. Never add links to complete a chain or objectives to fill an empty field. Exact ids and references retain literal case, punctuation and spaces; all owned text is single-line text excluding Unicode control, format, line-separator and paragraph-separator categories. Repeated objective wording remains valid under different exact identities. Schematic dimensions and route geometry convey perspective ownership and supplied correspondence, not weights, priority, time or likelihood. Never infer measured causality, scores, metrics, targets, owners, status, commitments or evidence of strategic success. When the request is a made-up example, say so briefly in the subtext; never label the request's own plan as fictional or illustrative. ${presentationInstruction("that names the proposed strategy map")}`;

function record(value, field, properties) {
  requireObject(value, field);
  requireKnownFields(value, field, properties);
  return Object.fromEntries(Object.entries(properties).map(([key, schema]) => {
    if (schema.enum) return [key, requireChoice(value[key], `${field}.${key}`, schema.enum)];
    if (typeof value[key] === "string" && !new RegExp(schema.pattern, "u").test(value[key])) throw new TypeError(`${field}.${key} must use supported single-line text`);
    return [key, (key === "title" ? requiredText : requiredExactText)(value[key], `${field}.${key}`, { max: schema.maxLength })];
  }));
}
export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.nodes, "nodes", { min: 3, max: 8, noun: "perspective-owned objectives" });
  requireList(value.edges, "edges", { min: 0, max: 8, noun: "proposed influence hypotheses" });
  const nodes = value.nodes.map((node, i) => record(node, `nodes[${i}]`, nodeProperties));
  nodeIds(nodes);
  const perspectiveOf = new Map(nodes.map(node => [node.id, STRATEGY_PERSPECTIVES.findIndex(perspective => perspective.kind === node.kind)]));
  for (const perspective of STRATEGY_PERSPECTIVES) if (nodes.filter(node => node.kind === perspective.kind).length > 2) throw new TypeError(`${perspective.kind} supports at most two supplied objectives`);
  const edges = value.edges.map((edge, i) => {
    const valid = record(edge, `edges[${i}]`, edgeProperties);
    if (!perspectiveOf.has(valid.from) || !perspectiveOf.has(valid.to)) throw new TypeError(`edges[${i}] must reference exact supplied objective ids`);
    if (perspectiveOf.get(valid.to) - perspectiveOf.get(valid.from) !== 1) throw new TypeError(`edges[${i}] must join immediately adjacent upward perspectives`);
    return valid;
  });
  if (new Set(edges.map(edge => JSON.stringify([edge.from, edge.to]))).size !== edges.length) throw new TypeError("Every proposed influence pair must occur once");
  for (const node of nodes) if (edges.filter(edge => edge.from === node.id).length > 2 || edges.filter(edge => edge.to === node.id).length > 2) throw new TypeError(`${node.id} supports at most two incoming and two outgoing hypotheses`);
  return { ...presentationText(value), nodes, edges };
}
export async function render({ title, subtext, ...parameters }, { measureText, options = {}, label: localize = englishLabels }) {
  const layout = await layoutStrategyMap(parameters, measureText, options, localize);
  return { body: React.createElement(StrategyMapBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, responseSchema, systemInstruction, options, validate, render };
