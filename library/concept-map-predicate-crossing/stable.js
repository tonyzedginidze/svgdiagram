import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, conceptMapInstruction, conceptMapSchema,
  presentationInstruction, presentationText, requireKnownFields, validConceptMap,
} from "svgdiagram-ai/kit";
import { measure, Body } from "./concept-map-predicate-crossing.jsx";

export const id = "concept-map-predicate-crossing";
const limits = { nodes: [4, 8], edges: [3, 12], linksPerNode: 4, levels: 2 };
export const systemInstruction = `Place source concepts down the left and destination concepts across the top. Each occupied crossing carries its verb. Use for a connected bipartite map of two to four sources and two to four destinations. All links run from sources to destinations.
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
  if ([...sources].some(id => targets.has(id)) || Math.min(sources.size, targets.size) < 2 || Math.max(sources.size, targets.size) > 4) {
    throw new TypeError("edges: provide two to four distinct sources and destinations, with no concept in both roles");
  }
  return { ...presentationText(value), ...map };
}
export function render(parameters, { measureText, options }) {
  const layout = measure(parameters, measureText, options);
  return { body: React.createElement(Body, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, validate, render, systemInstruction, responseSchema, options };
