import React from "react";
import { STABLE_RESPONSE_PROPERTIES, DESIGN_STYLE_OPTIONS, presentationInstruction, presentationText, requireKnownFields, requireList, requiredText } from "svgdiagram-ai/kit";
import { FunnelBody, layoutFunnel } from "./funnel-isometric-slotted-taper-stage-faces.jsx";
export const id = "funnel-isometric-slotted-taper-stage-faces";
const stageFields = { title: { type: "string", minLength: 1, maxLength: 24 }, description: { type: "string", minLength: 1, maxLength: 48 } };
export const responseSchema = { type: "object", additionalProperties: false, properties: { ...STABLE_RESPONSE_PROPERTIES, stages: { type: "array", minItems: 3, maxItems: 5, items: { type: "object", additionalProperties: false, properties: stageFields, required: ["title", "description"] } } }, required: ["stages"] };
export const systemInstruction = "A shallow rectangular inlet feeds touching tapered solid stages. The upright front face of each tier owns its complete caption. Depth and taper are schematic, not measured conversion. Give three to five ordered qualitative narrowing stages, each with title up to 24 characters and description up to 48. Do not imply that geometry measures counts or conversion. " + presentationInstruction("that names the funnel");
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { min: 3, max: 5 }).map((stage, i) => {
    requireKnownFields(stage, `stages[${i}]`, stageFields);
    return { title: requiredText(stage.title, `stages[${i}].title`, { max: 24 }), description: requiredText(stage.description, `stages[${i}].description`, { max: 48 }) };
  });
  return { ...presentationText(value), stages };
}
export const options = { typography: DESIGN_STYLE_OPTIONS.typography, finish: DESIGN_STYLE_OPTIONS.finish };
export function render(parameters, { measureText, options }) {
  const layout = layoutFunnel(parameters, measureText, options);
  return { body: React.createElement(FunnelBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, responseSchema, systemInstruction, options, validate, render };
