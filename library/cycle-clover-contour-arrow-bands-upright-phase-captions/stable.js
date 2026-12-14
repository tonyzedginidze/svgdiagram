import React from "react";
import { STABLE_RESPONSE_PROPERTIES, DESIGN_STYLE_OPTIONS, presentationInstruction, presentationText, requireKnownFields, requireList, requiredText, requireDistinctText } from "svgdiagram-ai/kit";
import { CloverCycleBody, layoutCloverCycle } from "./cycle-clover-contour-arrow-bands-upright-phase-captions.jsx";

export const id = "cycle-clover-contour-arrow-bands-upright-phase-captions";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const properties = { title: text(20), description: text(36) };
export const responseSchema = { type: "object", additionalProperties: false, properties: { ...STABLE_RESPONSE_PROPERTIES, center: text(22), stages: { type: "array", minItems: 3, maxItems: 3, items: { type: "object", additionalProperties: false, properties, required: ["title", "description"] } } }, required: ["center", "stages"] };
export const systemInstruction = "Draw a familiar repeating three-stage cycle as three substantial clover-contour arrow bands surrounding a shared opening. Suits plan-deliver-learn rhythms, research-design-evaluate loops and source-make-reuse cycles. Supply center up to 22 characters naming the recurring activity and exactly three ordered stages, each title up to 20 characters and description up to 36 describing its activity or output. Reading order is top, lower right, lower left, then back to top. Preserve supplied order. Area and edge length are schematic, not durations, proportions or measured effects. Never invent quantities or completion. " + presentationInstruction("that names the cycle");
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { min: 3, max: 3 }).map((stage, index) => { const field = `stages[${index}]`; requireKnownFields(stage, field, properties); return { title: requiredText(stage.title, `${field}.title`, { max: 20 }), description: requiredText(stage.description, `${field}.description`, { max: 36 }) }; });
  requireDistinctText(stages.map(({ title }) => title), "Cycle stages");
  return { ...presentationText(value), center: requiredText(value.center, "center", { max: 22 }), stages };
}
export const options = { typography: DESIGN_STYLE_OPTIONS.typography, finish: DESIGN_STYLE_OPTIONS.finish };
export function render(parameters, { measureText, options }) {
  const layout = layoutCloverCycle(parameters, measureText, options);
  return { body: React.createElement(CloverCycleBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
