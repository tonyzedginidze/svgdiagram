import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields,
  LOCATED_VALUE_PROPERTIES, locatedNodesInstruction, locatedNodesSchema, validLocatedNodes, validLocatedValueLabels,
} from "svgdiagram-ai/kit";
import { LatitudeRegisterBody, layoutLatitudeRegister } from "./map-latitude-register.jsx";

export const id = "map-latitude-register";
const limits = { nodes: [1, 6], value: 1000000000 };
export const systemInstruction = `Align a register of supplied observations with their mapped latitudes. It suits field stations, branch observations and samples shown from north to south. Keep the exact supplied coordinate precision and amounts; a register entry remains available for every site when positions are close. ${locatedNodesInstruction(limits)} ${presentationInstruction("that names the geographic subject")}`;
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
  const layout = layoutLatitudeRegister(parameters, measureText, options, localize);
  return { body: React.createElement(LatitudeRegisterBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
