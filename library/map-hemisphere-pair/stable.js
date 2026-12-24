import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields,
  LOCATED_VALUE_PROPERTIES, locatedNodesInstruction, locatedNodesSchema, validLocatedNodes, validLocatedValueLabels,
} from "svgdiagram-ai/kit";
import { HemispherePairBody, layoutHemispherePair } from "./map-hemisphere-pair.jsx";

export const id = "map-hemisphere-pair";
const limits = { nodes: [1, 6], value: 1000000000 };
export const systemInstruction = `Show opposing globes and a numbered register of supplied observations. Locate each site at its exact coordinates and place a leader to its number when nearby marks need room. This suits observations, service sites or counts dispersed across continents. ${locatedNodesInstruction(limits)} Preserve any supplied coordinate precision. ${presentationInstruction("that names the geographic subject")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...LOCATED_VALUE_PROPERTIES, nodes: locatedNodesSchema(limits) },
  required: ["valueLabel", "unit", "nodes"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  return { ...presentationText(value), ...validLocatedValueLabels(value), nodes: validLocatedNodes(value.nodes, limits) };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutHemispherePair(parameters, measureText, options, localize);
  return { body: React.createElement(HemispherePairBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
