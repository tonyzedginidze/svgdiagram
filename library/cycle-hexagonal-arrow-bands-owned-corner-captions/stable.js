import React from "react";
import { STABLE_RESPONSE_PROPERTIES, DESIGN_STYLE_OPTIONS, presentationInstruction, presentationText, requireKnownFields, requireList, requiredText, requireDistinctText } from "svgdiagram-ai/kit";
import { HexagonalCycleBody, layoutHexagonalCycle } from "./cycle-hexagonal-arrow-bands-owned-corner-captions.jsx";

export const id = "cycle-hexagonal-arrow-bands-owned-corner-captions";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const properties = { title: text(20), description: text(36) };
export const responseSchema = { type: "object", additionalProperties: false, properties: { ...STABLE_RESPONSE_PROPERTIES, center: text(22), stages: { type: "array", minItems: 6, maxItems: 6, items: { type: "object", additionalProperties: false, properties, required: ["title", "description"] } } }, required: ["center", "stages"] };
export const systemInstruction = "Draw six ordered phases as one closed hexagonal arrow band, with an upright caption inside each corner. Useful for campaign planning, product improvement or recurring operations. Supply center up to 22 characters and exactly six stages with distinct titles up to 20 and descriptions up to 36. Preserve supplied clockwise order, beginning at the top and returning from the upper-left phase to the top. Geometry indicates recurrence and order only, never quantities, duration or completion. Do not invent missing phases or imply recurrence for an open process. " + presentationInstruction("that names the repeating cycle");
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { min: 6, max: 6 }).map((stage, index) => { const field = `stages[${index}]`; requireKnownFields(stage, field, properties); return { title: requiredText(stage.title, `${field}.title`, { max: 20 }), description: requiredText(stage.description, `${field}.description`, { max: 36 }) }; });
  requireDistinctText(stages.map(({ title }) => title), "Cycle stages");
  return { ...presentationText(value), center: requiredText(value.center, "center", { max: 22 }), stages };
}
export const options = { typography: DESIGN_STYLE_OPTIONS.typography, finish: DESIGN_STYLE_OPTIONS.finish };
export function render(parameters, { measureText, options }) {
  const layout = layoutHexagonalCycle(parameters, measureText, options);
  return { body: React.createElement(HexagonalCycleBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
