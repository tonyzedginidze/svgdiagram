import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, conceptMapInstruction, conceptMapSchema,
  presentationInstruction, presentationText, requireKnownFields, validConceptMap,
} from "svgdiagram-ai/kit";
import { measure, Body } from "./concept-map-parallel-passages.jsx";

export const id = "concept-map-parallel-passages";
const limits = { nodes: [4, 4], edges: [4, 4], linksPerNode: 2, levels: 3 };
export const systemInstruction = `Two parallel paths leave one source and converge at one outcome. Each passage has its own intermediate concept and two directed linking phrases. Use for a four-concept diamond with exactly two routes from source to outcome.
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
  const sources = map.nodes.filter(node => !map.edges.some(edge => edge.to === node.id));
  const sinks = map.nodes.filter(node => !map.edges.some(edge => edge.from === node.id));
  if (sources.length !== 1 || sinks.length !== 1 || map.edges.some(edge => edge.from === sources[0].id && edge.to === sinks[0].id)) {
    throw new TypeError("edges: draw two two-link paths with the same source and destination");
  }
  return { ...presentationText(value), ...map };
}
export function render(parameters, { measureText, options }) {
  const layout = measure(parameters, measureText, options);
  return { body: React.createElement(Body, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, validate, render, systemInstruction, responseSchema, options };
