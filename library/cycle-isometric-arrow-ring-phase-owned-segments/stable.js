import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireKnownFields, requireList, requireObject, requiredText } from "svgdiagram-ai/kit";
import { ArrowRingBody, layoutArrowRing } from "./cycle-isometric-arrow-ring-phase-owned-segments.jsx";
export const id = "cycle-isometric-arrow-ring-phase-owned-segments";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const stageProperties = { title: text(20), description: text(36) };
export const responseSchema = { type: "object", additionalProperties: false, properties: {
  ...STABLE_RESPONSE_PROPERTIES,
  stages: { type: "array", minItems: 3, maxItems: 5, items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title"] } },
}, required: ["stages"] };
export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish, accent: { type: "color", label: "Cycle arrows", optional: true } };
export const systemInstruction = `Show three to five recurring phases as a clockwise ring of broad solid arrows, with each phase's caption on its own arrow. Suits plan-do-check-act routines, editorial cycles and customer renewal. stages preserves the supplied cyclic order, first at the back and then clockwise; each title up to 20 names the phase, with independently optional description up to 36 preserving its activity. The final phase continues to the first. Equal segments are schematic, not duration, effort or measured quantities. Preserve independently missing descriptions and never invent numbers, dates, evidence of completion or guaranteed improvement. ${presentationInstruction("that names the recurring work")}`;
export function validate(value) {
  requireObject(value, "parameters"); requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { min: 3, max: 5, noun: "recurring phases" }).map((stage, index) => {
    const field = `stages[${index}]`; requireKnownFields(stage, field, stageProperties);
    const description = optionalText(stage.description, `${field}.description`, { max: 36 });
    return { title: requiredText(stage.title, `${field}.title`, { max: 20 }), ...(description !== undefined && { description }) };
  });
  return { ...presentationText(value), stages };
}
export function render(parameters, { measureText, options, theme }) {
  const layout = layoutArrowRing(parameters, measureText, options);
  return { body: React.createElement(ArrowRingBody, { layout, accent: options.accent ?? theme.colors.accent }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
