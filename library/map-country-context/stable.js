import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields,
  GEOGRAPHIC_FEATURES, optionalText, requireChoice, requireList,
} from "svgdiagram-ai/kit";
import { CountryContextBody, layoutCountryContext } from "./map-country-context.jsx";

export const id = "map-country-context";
const codes = GEOGRAPHIC_FEATURES.world.map(feature => feature.id);
const DESCRIPTION_MAX = 56;
const fields = {
  id: { type: "string", enum: codes },
  description: { type: "string", minLength: 1, maxLength: DESCRIPTION_MAX },
};
export const systemInstruction = `Show one country in a detailed regional map and a world locator with the same country highlighted. It suits national field sites, service coverage briefs and market introductions. Give exactly one node with its supported three-letter atlas id and, when supplied, a description of up to ${DESCRIPTION_MAX} characters. The regional frame fits the atlas feature’s main landmass and nearby islands. The world locator uses the complete atlas feature. Preserve the source annotation. Do not invent geographic claims, locations or observations. ${presentationInstruction("that names the geographic subject")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, nodes: { type: "array", minItems: 1, maxItems: 1, items: { type: "object", additionalProperties: false, properties: fields, required: ["id"] } } },
  required: ["nodes"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const nodes = requireList(value.nodes, "nodes", { min: 1, max: 1, noun: "countries" }).map((node, index) => {
    const field = `nodes[${index}]`;
    requireKnownFields(node, field, fields);
    const id = requireChoice(node.id, field + ".id", codes);
    const description = optionalText(node.description, field + ".description", { max: DESCRIPTION_MAX });
    return { id, ...(description !== undefined && { description }) };
  });
  return { ...presentationText(value), nodes };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCountryContext(parameters, measureText, options, localize);
  return { body: React.createElement(CountryContextBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
