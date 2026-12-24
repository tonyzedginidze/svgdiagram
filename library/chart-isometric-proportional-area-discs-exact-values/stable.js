import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredNumber, requiredText } from "svgdiagram-ai/kit";
import { ProportionalDiscsBody, layoutProportionalDiscs } from "./chart-isometric-proportional-area-discs-exact-values.jsx";

export const id = "chart-isometric-proportional-area-discs-exact-values";
const LIMITS = Object.freeze({ nodes: { min: 3, max: 7 }, label: 24, valueLabel: 24, prefix: 3, suffix: 12 });

export const systemInstruction = `Show three to seven independent peers measured by one positive amount as projected low discs of one height standing side by side in a row on a shared plinth, each disc's top area exactly proportional to its amount, so amounts spanning a wide range stay comparable: market size by segment, revenue by country, users by platform, spend by department or deal value by account. Not for nested subsets of one total. Give valueLabel of 1–${LIMITS.valueLabel} characters naming what the disc areas measure in the request's own terms and language, such as Market size or Monthly users. Give nodes in the supplied order, each with a distinct label of 1–${LIMITS.label} characters naming the peer and a value, a finite amount above zero in the one common unit of every node; never sort them without an explicit request. Optional prefix of 1–${LIMITS.prefix} characters is the supplied common currency symbol or code; optional suffix of 1–${LIMITS.suffix} characters is the supplied common unit or magnitude, such as M or users; omit units the request does not give. Never invent numbers, percentages, amounts or dates. ${presentationInstruction("that names the measure and the peers")}`;

const nodeProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", exclusiveMinimum: 0 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    nodes: {
      type: "array",
      minItems: LIMITS.nodes.min,
      maxItems: LIMITS.nodes.max,
      items: { type: "object", additionalProperties: false, properties: nodeProperties, required: ["label", "value"] },
    },
  },
  required: ["valueLabel", "nodes"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validNode(node, index) {
  const field = `nodes[${index}]`;
  requireObject(node, field);
  requireKnownFields(node, field, nodeProperties);
  const value = requiredNumber(node.value, `${field}.value`, { min: 0 });
  if (value === 0) throw new TypeError(`${field}.value must be above zero; a disc of no area cannot be compared`);
  return { label: requiredText(node.label, `${field}.label`, { max: LIMITS.label }), value };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const valueLabel = requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel });
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  const nodes = requireList(value.nodes, "nodes", { ...LIMITS.nodes, noun: "discs" }).map(validNode);
  requireDistinctText(nodes.map((node) => node.label), "node labels");
  return { ...presentationText(value), valueLabel, ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }), nodes };
}

export function render({ title, subtext, ...chart }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutProportionalDiscs(chart, measureText, options, localize);
  return { body: React.createElement(ProportionalDiscsBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
