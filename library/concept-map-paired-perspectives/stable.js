import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, conceptMapInstruction, conceptMapSchema,
  presentationInstruction, presentationText, requireKnownFields, validConceptMap,
} from "svgdiagram-ai/kit";
import { measure, Body } from "./concept-map-paired-perspectives.jsx";

export const id = "concept-map-paired-perspectives";
const limits = { nodes: [4, 6], edges: [4, 8], linksPerNode: 4, levels: 2 };
export const systemInstruction = `Two subjects face one another across a shared set of concepts. Read each side inward. Use when two source concepts each relate to all of the same two to four targets. Use one linking phrase per edge.
${conceptMapInstruction(limits)} ${presentationInstruction("that names the subject")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...conceptMapSchema(limits) },
  required: ["nodes", "edges"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const map = validConceptMap(value, limits);
  const sources = new Set(map.edges.map(edge => edge.from));
  const targets = new Set(map.edges.map(edge => edge.to));
  if (sources.size !== 2 || [...sources].some(id => targets.has(id)) || map.edges.length !== 2 * targets.size) {
    throw new TypeError("edges: both sources need one proposition to every shared target");
  }
  return { ...presentationText(value), ...map };
}
export function render(parameters, { measureText, options }) {
  const layout = measure(parameters, measureText, options);
  return { body: React.createElement(Body, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, validate, render, systemInstruction, responseSchema, options };
