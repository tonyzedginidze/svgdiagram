import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, conceptMapInstruction, conceptMapSchema,
  presentationInstruction, presentationText, requireKnownFields, validConceptMap,
} from "svgdiagram-ai/kit";
import { measure, Body } from "./concept-map-feedback-annulus.jsx";

export const id = "concept-map-feedback-annulus";
const limits = { nodes: [4, 4], edges: [4, 4], linksPerNode: 2, levels: 4 };
export const systemInstruction = `Each concept occupies a sector in a directed loop. The phrase at each exit connects it to the next sector. Use for a single closed chain of four concepts, with one incoming and one outgoing link per concept.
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
  if (map.nodes.some(node => map.edges.filter(edge => edge.from === node.id).length !== 1)) throw new TypeError("edges: the four concepts must form one directed cycle");
  return { ...presentationText(value), ...map };
}
export function render(parameters, { measureText, options }) {
  const layout = measure(parameters, measureText, options);
  return { body: React.createElement(Body, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, validate, render, systemInstruction, responseSchema, options };
