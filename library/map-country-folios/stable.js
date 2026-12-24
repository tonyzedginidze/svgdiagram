import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields,
  GEOGRAPHIC_FEATURES, optionalText, requireChoice, requireList,
} from "svgdiagram-ai/kit";
import { CountryFoliosBody, layoutCountryFolios } from "./map-country-folios.jsx";

export const id = "map-country-folios";
const codes = GEOGRAPHIC_FEATURES.world.map(feature => feature.id);
const DESCRIPTION_MAX = 56;
const LIMITS = { min: 2, max: 4, noun: "countries" };
const fields = {
  id: { type: "string", enum: codes },
  description: { type: "string", minLength: 1, maxLength: DESCRIPTION_MAX },
};
export const systemInstruction = `Show separate country outlines in individual atlas folios for national programs, market briefs or field sites. Give ${LIMITS.min}–${LIMITS.max} nodes in source order, each with a distinct supported three-letter atlas id and an independently optional description of up to ${DESCRIPTION_MAX} characters. Each frame fits its own feature, so outline size never compares area. Preserve supplied observations and omit descriptions when none were supplied. Never invent sites, measurements or national characteristics. ${presentationInstruction("that names the geographic subject")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, nodes: { type: "array", minItems: LIMITS.min, maxItems: LIMITS.max, items: { type: "object", additionalProperties: false, properties: fields, required: ["id"] } } },
  required: ["nodes"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const nodes = requireList(value.nodes, "nodes", LIMITS).map((node, index) => {
    const field = `nodes[${index}]`;
    requireKnownFields(node, field, fields);
    const id = requireChoice(node.id, field + ".id", codes);
    const description = optionalText(node.description, field + ".description", { max: DESCRIPTION_MAX });
    return { id, ...(description !== undefined && { description }) };
  });
  if (new Set(nodes.map(({ id }) => id)).size !== nodes.length) throw new TypeError("Country codes must be unique");
  return { ...presentationText(value), nodes };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCountryFolios(parameters, measureText, options, localize);
  return { body: React.createElement(CountryFoliosBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
