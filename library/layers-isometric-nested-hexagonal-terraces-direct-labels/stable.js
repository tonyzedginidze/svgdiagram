import React from "react";
import { STABLE_RESPONSE_PROPERTIES, DESIGN_STYLE_OPTIONS, presentationInstruction, presentationText, requireKnownFields, requireList, requiredText, requireDistinctText } from "svgdiagram-ai/kit";
import { HexTerracesBody, layoutHexTerraces } from "./layers-isometric-nested-hexagonal-terraces-direct-labels.jsx";

export const id = "layers-isometric-nested-hexagonal-terraces-direct-labels";
const properties = { title: { type: "string", minLength: 1, maxLength: 24 }, description: { type: "string", minLength: 1, maxLength: 48 } };
export const responseSchema = { type: "object", additionalProperties: false, properties: { ...STABLE_RESPONSE_PROPERTIES, layers: { type: "array", minItems: 3, maxItems: 4, items: { type: "object", additionalProperties: false, properties, required: ["title", "description"] } } }, required: ["layers"] };
export const systemInstruction = "Show a nested model as three to four solid hexagonal terraces surrounding one central core. Useful for layers of protection, a product's core and surrounding platform or organizational spheres of involvement. Supply layers from the central core outward. Each layer has a title up to 24 characters and a description up to 48 saying what belongs to it. Preserve the supplied nesting and order. Every outer layer surrounds the layers inside, while its direct caption sits on its exposed front terrace. Height, footprint and area are schematic; they do not imply quantities, hierarchy of importance, completed security or dependency direction. Never invent metrics, certification or performance. " + presentationInstruction("that names the nested model");
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const layers = requireList(value.layers, "layers", { min: 3, max: 4 }).map((layer, index) => { const field = `layers[${index}]`; requireKnownFields(layer, field, properties); return { title: requiredText(layer.title, `${field}.title`, { max: 24 }), description: requiredText(layer.description, `${field}.description`, { max: 48 }) }; });
  requireDistinctText(layers.map(({ title }) => title), "Layer titles");
  return { ...presentationText(value), layers };
}
export const options = { typography: DESIGN_STYLE_OPTIONS.typography, finish: DESIGN_STYLE_OPTIONS.finish };
export function render(parameters, { measureText, options }) {
  const layout = layoutHexTerraces(parameters, measureText, options);
  return { body: React.createElement(HexTerracesBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
