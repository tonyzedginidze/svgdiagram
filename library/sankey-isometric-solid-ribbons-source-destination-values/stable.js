import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  equalAmountSums,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredExactText,
  requiredNumber,
  requiredText,
  sumAmounts,
} from "svgdiagram-ai/kit";
import { SolidSankeyBody, layoutSolidSankey } from "./sankey-isometric-solid-ribbons-source-destination-values.jsx";

export const id = "sankey-isometric-solid-ribbons-source-destination-values";
const nameSchema = { type: "string", minLength: 1, maxLength: 20 };
const edgeProperties = { from: nameSchema, to: nameSchema, value: { type: "number", minimum: 0 } };
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: 36 },
    sources: { type: "array", minItems: 2, maxItems: 2, items: nameSchema },
    destinations: { type: "array", minItems: 3, maxItems: 3, items: nameSchema },
    edges: { type: "array", minItems: 1, maxItems: 4, items: { type: "object", additionalProperties: false, properties: edgeProperties, required: ["from", "to", "value"] } },
  },
  required: ["valueLabel", "sources", "destinations", "edges"],
};
export const systemInstruction = `Show a compact upright Sankey allocation from two supplied sources to three supplied destinations, such as programme funding, campaign expenditure or staffing hours. Give exactly two sources and three destinations as distinct names of 1–20 characters, preserving their supplied order. Give one to four unique edges with exact from source name, exact to destination name, and finite nonnegative value. This noncrossing composition supports only source one to destination one or two, and source two to destination two or three. Reject other relationships rather than changing, moving or inventing them.
Give valueLabel of 1–36 characters naming the reported common quantity and its unit. Every transfer uses that same unit. Derive source and destination totals from supplied edges only. Preserve decimals, explicit zero transfers and unused endpoints; missing pairs remain absent and are not claimed to be observed zeros. At least one supplied transfer must be positive. Never invent balancing transfers, hidden intermediate stages or favorable outcomes. Vertical front-plane thickness encodes amount on one shared scale; horizontal span and constant shallow extrusion carry no quantity. An explicit zero has no solid thickness, with only a dashed route and exact zero label.
${presentationInstruction("that names the allocation")}`;
export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish, accent: { type: "color", label: "Ribbons", optional: true } };

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const columns = {};
  for (const [key, count] of [["sources", 2], ["destinations", 3]]) {
    requireList(value[key], key, { min: count, max: count, noun: "endpoints" });
    columns[key] = value[key].map((name, index) => requiredExactText(name, `${key}[${index}]`, { max: 20 }));
    requireDistinctText(columns[key], key);
  }
  requireList(value.edges, "edges", { min: 1, max: 4, noun: "transfers" });
  const seen = new Set();
  const edges = value.edges.map((edge, index) => {
    const field = `edges[${index}]`;
    requireKnownFields(edge, field, edgeProperties);
    const from = requiredExactText(edge.from, `${field}.from`, { max: 20 });
    const to = requiredExactText(edge.to, `${field}.to`, { max: 20 });
    const source = columns.sources.indexOf(from), destination = columns.destinations.indexOf(to);
    if (source < 0 || destination < 0) throw new TypeError(`${field} must reference exact supplied endpoint names`);
    if (destination !== source && destination !== source + 1) throw new TypeError(`${field} is outside the supported noncrossing source-to-destination pairs`);
    const pair = JSON.stringify([from, to]);
    if (seen.has(pair)) throw new TypeError(`${field} repeats a supplied transfer pair`);
    seen.add(pair);
    return { from, to, value: requiredNumber(edge.value, `${field}.value`, { min: 0 }) };
  });
  const total = sumAmounts(edges.map(edge => edge.value));
  if (!(total > 0 && Number.isFinite(total))) throw new TypeError("The supplied transfer total must be finite and positive");
  for (const [key, reference] of [["sources", "from"], ["destinations", "to"]]) {
    for (const name of columns[key]) {
      const parts = edges.filter(edge => edge[reference] === name).map(edge => edge.value);
      if (parts.length && !equalAmountSums([sumAmounts(parts)], parts)) throw new TypeError(`The exact total for ${name} cannot be represented as a finite number`);
    }
  }
  if (!equalAmountSums([total], edges.map(edge => edge.value))) throw new TypeError("The exact transfer total cannot be represented as a finite number");
  return { ...presentationText(value), valueLabel: requiredText(value.valueLabel, "valueLabel", { max: 36 }), ...columns, edges };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSolidSankey(parameters, measureText, options, localize);
  return { body: React.createElement(SolidSankeyBody, { layout, options }), width: layout.width, height: layout.height, text: { title: parameters.title, subtext: parameters.subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
